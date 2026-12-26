#!/usr/bin/env python3
"""
Chequeo de links de ofertas (job aparte del scrape).

- Rate limit ~1 req/s por host, concurrencia 1.
- Prioriza URLs nunca chequeadas o con link_checked_at > N horas.
- 404/410 o soft-404 confirmado → incrementa link_fail_streak;
  al llegar a 2 → hidden_reason='dead_link'.
- 403/429/5xx/timeout/anti-bot → link_status='unknown' (NO oculta).
- Frávega: GraphQL sku(code), no HTML.
- Si ocultó algo y hay REVALIDATE_SECRET → POST a www /api/revalidate.

Uso:
  python link_check.py --dry-run --limit 50
  python link_check.py --apply --limit 200
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))

import psycopg

from base import database_url, load_env, scraper_proxy
from fravega_urls import resolve_slugs_by_sku_codes
from link_detectors import (
    STATUS_BROKEN,
    STATUS_OK,
    STATUS_UNKNOWN,
    LinkVerdict,
    extract_fravega_sku_from_url,
    verdict_fravega_graphql,
    verdict_from_http,
)
from stores import ACTIVE_STORE_SLUGS

log = logging.getLogger("scrapers.link_check")

DEFAULT_STALE_HOURS = 24
FAIL_STREAK_HIDE = 2
REQUEST_GAP_S = 1.0
TIMEOUT_S = 20
MAX_REDIRS = 4
BODY_SAMPLE = 80_000


@dataclass
class ProductRow:
    id: int
    store_slug: str
    url: str
    fail_streak: int
    hidden_reason: Optional[str]


class _TitleParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._in_title = False
        self.title = ""

    def handle_starttag(self, tag, attrs):  # noqa: ANN001
        if tag.lower() == "title":
            self._in_title = True

    def handle_endtag(self, tag):  # noqa: ANN001
        if tag.lower() == "title":
            self._in_title = False

    def handle_data(self, data):  # noqa: ANN001
        if self._in_title:
            self.title += data


def _extract_title(html: str) -> str:
    p = _TitleParser()
    try:
        p.feed(html[:BODY_SAMPLE])
    except Exception:  # noqa: BLE001
        return ""
    return p.title.strip()


def _load_candidates(
    cur,
    *,
    limit: int,
    stale_hours: int,
    store: Optional[str],
) -> list[ProductRow]:
    stores = (store,) if store else ACTIVE_STORE_SLUGS
    cur.execute(
        """
        SELECT p.id, s.slug, p.url,
               COALESCE(p.link_fail_streak, 0),
               p.hidden_reason
        FROM products p
        JOIN stores s ON s.id = p.store_id
        WHERE p.activo = TRUE
          AND s.slug = ANY(%s)
          AND (
            p.link_checked_at IS NULL
            OR p.link_checked_at < NOW() - (%s * INTERVAL '1 hour')
            OR (p.hidden_reason IS NULL AND COALESCE(p.link_fail_streak, 0) > 0)
          )
        ORDER BY
          (p.link_checked_at IS NULL) DESC,
          p.link_checked_at ASC NULLS FIRST,
          p.id ASC
        LIMIT %s
        """,
        (list(stores), stale_hours, limit),
    )
    return [
        ProductRow(
            id=r[0],
            store_slug=r[1],
            url=r[2] or "",
            fail_streak=int(r[3] or 0),
            hidden_reason=r[4],
        )
        for r in cur.fetchall()
    ]


def _fetch_html(url: str) -> tuple[Optional[int], str, str, int, bool]:
    """Devuelve (code, final_url, body, redirect_count, network_error)."""
    class Counter(urllib.request.HTTPRedirectHandler):
        def __init__(self):
            super().__init__()
            self.count = 0

        def redirect_request(self, req, fp, code, msg, headers, newurl):
            self.count += 1
            if self.count > MAX_REDIRS:
                return None
            return super().redirect_request(req, fp, code, msg, headers, newurl)

    counter = Counter()
    opener = urllib.request.build_opener(counter)
    proxy = scraper_proxy()
    if proxy:
        opener.add_handler(urllib.request.ProxyHandler({"http": proxy, "https": proxy}))
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (compatible; CubiertasHoy-linkcheck/0.1; "
            "+https://www.precioneumaticos.com.ar)"
        ),
        "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "es-AR,es;q=0.9",
    }
    req = urllib.request.Request(url, headers=headers, method="GET")
    try:
        with opener.open(req, timeout=TIMEOUT_S) as resp:
            raw = resp.read(BODY_SAMPLE)
            body = raw.decode(resp.headers.get_content_charset() or "utf-8", errors="replace")
            code = getattr(resp, "status", None) or resp.getcode() or 200
            final = resp.geturl() or url
            return int(code), final, body, counter.count, False
    except urllib.error.HTTPError as exc:
        try:
            raw = exc.read(BODY_SAMPLE)
            body = raw.decode("utf-8", errors="replace")
        except Exception:  # noqa: BLE001
            body = ""
        return int(exc.code), exc.geturl() or url, body, counter.count, False
    except Exception as exc:  # noqa: BLE001
        log.debug("network error %s: %s", url, exc)
        return None, url, "", 0, True


def check_product(row: ProductRow) -> LinkVerdict:
    if row.store_slug == "fravega":
        sku = extract_fravega_sku_from_url(row.url)
        if not sku:
            # URL sin formato /p/...-{id}/ → broken inmediato
            if not row.url.startswith("https://www.fravega.com/p/"):
                return LinkVerdict(STATUS_BROKEN, "bad_url_fravega", row.url)
            return verdict_fravega_graphql(
                request_url=row.url, sku_code=None, sku_found=None
            )
        try:
            resolved = resolve_slugs_by_sku_codes([sku])
            found = sku in resolved
            return verdict_fravega_graphql(
                request_url=row.url, sku_code=sku, sku_found=found
            )
        except Exception as exc:  # noqa: BLE001
            log.warning("Frávega GraphQL fail id=%s: %s", row.id, exc)
            return verdict_fravega_graphql(
                request_url=row.url,
                sku_code=sku,
                sku_found=None,
                api_error=True,
            )

    code, final, body, redirs, net_err = _fetch_html(row.url)
    title = _extract_title(body) if body else ""
    return verdict_from_http(
        store_slug=row.store_slug,
        request_url=row.url,
        http_code=code,
        final_url=final,
        title=title,
        body_sample=body,
        redirect_count=redirs,
        network_error=net_err,
    )


def apply_verdict(cur, row: ProductRow, verdict: LinkVerdict) -> bool:
    """Actualiza DB. Devuelve True si acaba de ocultar."""
    if verdict.status == STATUS_OK:
        # Link vivo → limpia hide por dead_link/soft_404/bad_url_*
        cur.execute(
            """
            UPDATE products SET
              link_status = 'ok',
              link_checked_at = NOW(),
              link_fail_streak = 0,
              hidden_reason = CASE
                WHEN hidden_reason IN (
                  'dead_link', 'soft_404', 'bad_url_fravega'
                ) THEN NULL
                ELSE hidden_reason
              END
            WHERE id = %s
            """,
            (row.id,),
        )
        return False

    if verdict.status == STATUS_UNKNOWN:
        cur.execute(
            """
            UPDATE products SET
              link_status = 'unknown',
              link_checked_at = NOW()
            WHERE id = %s
            """,
            (row.id,),
        )
        return False

    # broken
    streak = row.fail_streak + 1
    if verdict.reason.startswith("bad_url"):
        reason = verdict.reason
        # URL malformada (p. ej. Frávega sin /p/) → ocultar ya
        streak = max(streak, FAIL_STREAK_HIDE)
    elif verdict.reason.startswith("soft_404"):
        reason = "soft_404"
    else:
        reason = "dead_link"
    hide = streak >= FAIL_STREAK_HIDE
    cur.execute(
        """
        UPDATE products SET
          link_status = 'broken',
          link_checked_at = NOW(),
          link_fail_streak = %s,
          hidden_reason = CASE
            WHEN %s THEN COALESCE(hidden_reason, %s)
            ELSE hidden_reason
          END
        WHERE id = %s
        """,
        (streak, hide, reason, row.id),
    )
    if hide and not row.hidden_reason:
        log.info(
            "HIDE id=%s store=%s reason=%s streak=%s url=%s",
            row.id,
            row.store_slug,
            reason,
            streak,
            row.url[:120],
        )
        return True
    return False


def revalidate_www() -> None:
    secret = (os.environ.get("REVALIDATE_SECRET") or "").strip()
    if not secret:
        log.warning("REVALIDATE_SECRET vacío — skip revalidate")
        return
    site = "https://www.precioneumaticos.com.ar"
    url = f"{site}/api/revalidate"
    req = urllib.request.Request(
        url,
        data=b"{}",
        headers={
            "Content-Type": "application/json",
            "x-revalidate-secret": secret,
            "User-Agent": "cubiertashoy-linkcheck/0.1",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            log.info("revalidate HTTP %s", getattr(resp, "status", "?"))
    except Exception as exc:  # noqa: BLE001
        log.warning("revalidate falló: %s", exc)


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Escribe en DB")
    parser.add_argument("--dry-run", action="store_true", help="Alias de no --apply")
    parser.add_argument("--limit", type=int, default=100)
    parser.add_argument("--stale-hours", type=int, default=DEFAULT_STALE_HOURS)
    parser.add_argument("--store", type=str, default=None)
    parser.add_argument("--gap", type=float, default=REQUEST_GAP_S)
    args = parser.parse_args(argv)
    do_apply = args.apply and not args.dry_run

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    load_env()

    hidden = 0
    counts: dict[str, int] = defaultdict(int)
    last_host_at: dict[str, float] = {}

    with psycopg.connect(database_url()) as conn:
        with conn.cursor() as cur:
            rows = _load_candidates(
                cur,
                limit=args.limit,
                stale_hours=args.stale_hours,
                store=args.store,
            )
            log.info("candidatos=%s apply=%s", len(rows), do_apply)
            for row in rows:
                host = urlparse(row.url).netloc.lower() or "unknown"
                now = time.monotonic()
                wait = args.gap - (now - last_host_at.get(host, 0.0))
                if wait > 0:
                    time.sleep(wait)
                verdict = check_product(row)
                last_host_at[host] = time.monotonic()
                counts[verdict.status] += 1
                log.info(
                    "id=%s store=%s → %s (%s)",
                    row.id,
                    row.store_slug,
                    verdict.status,
                    verdict.reason,
                )
                if do_apply:
                    if apply_verdict(cur, row, verdict):
                        hidden += 1
            if do_apply:
                conn.commit()
            else:
                conn.rollback()

    log.info(
        "resumen ok=%s broken=%s unknown=%s hidden_now=%s",
        counts[STATUS_OK],
        counts[STATUS_BROKEN],
        counts[STATUS_UNKNOWN],
        hidden,
    )
    if do_apply and hidden > 0:
        revalidate_www()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
