#!/usr/bin/env python3
"""
IndexNow: avisa a Bing/Yandex (y otros) URLs con precios actualizados.

  python indexnow.py --dry-run
  python indexnow.py --mode changed --apply
  python indexnow.py --mode full --dry-run

- mode=changed: /medida/*, /marca/*, /auto/* cuyo min de hoy en
  size_daily_stats difiere del día anterior (tras refresh del scrape).
- mode=full: todas las URLs indexables de esos tres tipos (como sitemap).
- Lotes ≤ 10.000. 200/202 = OK. Un reintento con backoff ante 429/5xx.
- En modo apply siempre sale 0 (no rompe el scrape).
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Callable, Iterable, Optional, Sequence

sys.path.insert(0, str(Path(__file__).resolve().parent))

import psycopg

from base import database_url, load_env
from marcas import marca_to_slug

log = logging.getLogger("scrapers.indexnow")

HOST = "www.precioneumaticos.com.ar"
BASE = f"https://{HOST}"
# Clave IndexNow (32 hex). Override: INDEXNOW_KEY.
DEFAULT_INDEXNOW_KEY = "272cac0c2ec2945d7dc51e58c1da76b2"
INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"
BATCH_SIZE = 10_000
MIN_MARCA_OFFERS = 3  # isMarcaIndexable
SNAPSHOT_MAX_AGE_HOURS = 72  # alineado a data.ts / ofertas recientes
RETRY_BACKOFF_S = 5.0

# SQL: medidas indexables (≥1 oferta reciente, activo, no oculto).
# Misma idea que isMedidaIndexable + offersForAggregate (stock + reciente).
INDEXABLE_SIZES_SQL = """
SELECT DISTINCT sz.slug
FROM sizes sz
JOIN products p ON p.size_id = sz.id
JOIN price_snapshots ps ON ps.product_id = p.id
WHERE p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND COALESCE(ps.en_stock, TRUE) = TRUE
  AND ps.captured_at > NOW() - (%s * INTERVAL '1 hour')
"""

# Marcas con ≥ MIN_MARCA_OFFERS productos distintos con oferta reciente.
INDEXABLE_MARCAS_SQL = """
SELECT p.marca, COUNT(DISTINCT p.id) AS n
FROM products p
JOIN price_snapshots ps ON ps.product_id = p.id
WHERE p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND COALESCE(ps.en_stock, TRUE) = TRUE
  AND ps.captured_at > NOW() - (%s * INTERVAL '1 hour')
GROUP BY p.marca
HAVING COUNT(DISTINCT p.id) >= %s
"""

# Medidas cuyo min de hoy ≠ min del día previo en size_daily_stats.
CHANGED_SIZE_SLUGS_SQL = """
WITH hoy AS (
  SELECT (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS d
),
today AS (
  SELECT s.size_id, s.min
  FROM size_daily_stats s
  CROSS JOIN hoy
  WHERE s.dia = hoy.d
),
prev AS (
  SELECT DISTINCT ON (s.size_id) s.size_id, s.min
  FROM size_daily_stats s
  CROSS JOIN hoy
  WHERE s.dia < hoy.d
  ORDER BY s.size_id, s.dia DESC
)
SELECT sz.slug
FROM today t
JOIN sizes sz ON sz.id = t.size_id
LEFT JOIN prev p ON p.size_id = t.size_id
WHERE p.size_id IS NULL OR p.min IS DISTINCT FROM t.min
"""

# Marcas tocadas por medidas cambiadas (oferta reciente en esas sizes).
CHANGED_MARCAS_SQL = """
WITH hoy AS (
  SELECT (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS d
),
today AS (
  SELECT s.size_id, s.min
  FROM size_daily_stats s
  CROSS JOIN hoy
  WHERE s.dia = hoy.d
),
prev AS (
  SELECT DISTINCT ON (s.size_id) s.size_id, s.min
  FROM size_daily_stats s
  CROSS JOIN hoy
  WHERE s.dia < hoy.d
  ORDER BY s.size_id, s.dia DESC
),
changed AS (
  SELECT t.size_id
  FROM today t
  LEFT JOIN prev p ON p.size_id = t.size_id
  WHERE p.size_id IS NULL OR p.min IS DISTINCT FROM t.min
)
SELECT DISTINCT p.marca
FROM products p
JOIN changed c ON c.size_id = p.size_id
JOIN price_snapshots ps ON ps.product_id = p.id
WHERE p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND COALESCE(ps.en_stock, TRUE) = TRUE
  AND ps.captured_at > NOW() - (%s * INTERVAL '1 hour')
"""


def indexnow_key() -> str:
    load_env()
    raw = (os.environ.get("INDEXNOW_KEY") or "").strip()
    return raw or DEFAULT_INDEXNOW_KEY


def key_location(key: str) -> str:
    return f"{BASE}/{key}.txt"


def medida_url(slug: str) -> str:
    return f"{BASE}/medida/{slug}"


def marca_url(slug: str) -> str:
    return f"{BASE}/marca/{slug}"


def auto_url(slug: str) -> str:
    return f"{BASE}/auto/{slug}"


def load_indexable_auto_slugs(repo_root: Optional[Path] = None) -> set[str]:
    """Autos con copy editorial (isAutoIndexable) → entran al sitemap."""
    root = repo_root or Path(__file__).resolve().parents[1]
    autos_ts = root / "web" / "content" / "autos.ts"
    if not autos_ts.is_file():
        log.warning("no encontré %s — sin /auto/*", autos_ts)
        return set()
    text = autos_ts.read_text(encoding="utf-8")
    m = re.search(
        r"export const AUTOS_COPY[^=]*=\s*\{(.*?)\n\};",
        text,
        re.S,
    )
    body = m.group(1) if m else text
    return set(re.findall(r'^  "([a-z0-9-]+)": \{', body, re.M))


def load_vehicle_size_map(repo_root: Optional[Path] = None) -> dict[str, set[str]]:
    """vehicle_slug → set(medidaSlug) desde vehicles.json."""
    root = repo_root or Path(__file__).resolve().parents[1]
    path = root / "web" / "data" / "vehicles.json"
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    out: dict[str, set[str]] = {}
    for v in data.get("vehicles") or []:
        slug = str(v.get("slug") or "").strip()
        if not slug:
            continue
        sizes = {
            str(s.get("medidaSlug") or "").strip()
            for s in (v.get("sizes") or [])
            if s.get("medidaSlug")
        }
        out[slug] = {x for x in sizes if x}
    return out


def chunked(items: Sequence[str], size: int) -> Iterable[list[str]]:
    for i in range(0, len(items), size):
        yield list(items[i : i + size])


def build_payload(key: str, url_list: Sequence[str]) -> dict:
    return {
        "host": HOST,
        "key": key,
        "keyLocation": key_location(key),
        "urlList": list(url_list),
    }


def post_indexnow(
    payload: dict,
    *,
    opener: Optional[Callable[..., Any]] = None,
    timeout: float = 30.0,
) -> tuple[int, str]:
    """POST JSON. Devuelve (status_code, body). opener inyectable en tests."""
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        INDEXNOW_ENDPOINT,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "CubiertasHoy-IndexNow/1.0 (+https://www.precioneumaticos.com.ar)",
        },
    )
    do_open = opener or urllib.request.urlopen
    try:
        with do_open(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return int(getattr(resp, "status", 200) or 200), raw
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace") if exc.fp else ""
        return int(exc.code), raw
    except Exception as exc:  # noqa: BLE001 — red/timeout → tratar como 599
        log.warning("IndexNow red/timeout: %s", exc)
        return 599, str(exc)


def submit_batches(
    key: str,
    urls: Sequence[str],
    *,
    dry_run: bool,
    post_fn=None,
) -> dict[str, int]:
    """Envía en lotes. Contadores: ok, client_err, retry_ok, failed, skipped."""
    stats = {
        "batches": 0,
        "ok": 0,
        "client_err": 0,
        "retry_ok": 0,
        "failed": 0,
        "urls": len(urls),
    }
    if not urls:
        log.info("sin URLs para IndexNow")
        return stats

    post = post_fn or post_indexnow
    for batch in chunked(list(urls), BATCH_SIZE):
        stats["batches"] += 1
        payload = build_payload(key, batch)
        if dry_run:
            log.info(
                "dry-run lote %s (%s URLs) — no envío",
                stats["batches"],
                len(batch),
            )
            for u in batch:
                print(u)
            stats["ok"] += 1
            continue

        code, body = post(payload)
        if code in (200, 202):
            log.info("IndexNow OK HTTP %s (%s URLs)", code, len(batch))
            stats["ok"] += 1
            continue

        if code in (400, 403, 422):
            log.error(
                "IndexNow HTTP %s (sin reintento): %s",
                code,
                (body or "")[:300],
            )
            stats["client_err"] += 1
            continue

        if code == 429 or code >= 500:
            log.warning(
                "IndexNow HTTP %s — un reintento en %.0fs",
                code,
                RETRY_BACKOFF_S,
            )
            time.sleep(RETRY_BACKOFF_S)
            code2, body2 = post(payload)
            if code2 in (200, 202):
                log.info("IndexNow OK tras reintento HTTP %s", code2)
                stats["retry_ok"] += 1
            else:
                log.error(
                    "IndexNow falló tras reintento HTTP %s: %s",
                    code2,
                    (body2 or "")[:300],
                )
                stats["failed"] += 1
            continue

        log.error("IndexNow HTTP %s inesperado: %s", code, (body or "")[:300])
        stats["failed"] += 1

    return stats


def fetch_indexable_medida_slugs(conn) -> set[str]:
    with conn.cursor() as cur:
        cur.execute(INDEXABLE_SIZES_SQL, (SNAPSHOT_MAX_AGE_HOURS,))
        return {r[0] for r in cur.fetchall()}


def fetch_indexable_marca_slugs(conn) -> set[str]:
    with conn.cursor() as cur:
        cur.execute(
            INDEXABLE_MARCAS_SQL,
            (SNAPSHOT_MAX_AGE_HOURS, MIN_MARCA_OFFERS),
        )
        slugs: set[str] = set()
        for marca, _n in cur.fetchall():
            slug = marca_to_slug(str(marca or ""))
            if slug:
                slugs.add(slug)
        return slugs


def fetch_changed_size_slugs(conn) -> set[str]:
    with conn.cursor() as cur:
        cur.execute(CHANGED_SIZE_SLUGS_SQL)
        return {r[0] for r in cur.fetchall()}


def fetch_changed_marca_names(conn) -> set[str]:
    with conn.cursor() as cur:
        cur.execute(CHANGED_MARCAS_SQL, (SNAPSHOT_MAX_AGE_HOURS,))
        return {str(r[0]) for r in cur.fetchall() if r[0]}


def select_urls_changed(conn, repo_root: Optional[Path] = None) -> list[str]:
    """URLs de sitemap (/medida|/marca|/auto) con precio cambiado hoy."""
    indexable_medidas = fetch_indexable_medida_slugs(conn)
    indexable_marcas = fetch_indexable_marca_slugs(conn)
    changed_sizes = fetch_changed_size_slugs(conn)
    changed_marca_names = fetch_changed_marca_names(conn)

    medida_slugs = sorted(changed_sizes & indexable_medidas)
    marca_slugs = sorted(
        {
            s
            for name in changed_marca_names
            if (s := marca_to_slug(name)) and s in indexable_marcas
        }
    )

    auto_copy = load_indexable_auto_slugs(repo_root)
    vehicle_sizes = load_vehicle_size_map(repo_root)
    auto_slugs = sorted(
        slug
        for slug, sizes in vehicle_sizes.items()
        if slug in auto_copy and sizes & changed_sizes
    )

    urls = (
        [medida_url(s) for s in medida_slugs]
        + [marca_url(s) for s in marca_slugs]
        + [auto_url(s) for s in auto_slugs]
    )
    # Sin params; orden estable; dedupe.
    return sorted(set(urls))


def select_urls_full(conn, repo_root: Optional[Path] = None) -> list[str]:
    """Todas las /medida|/marca|/auto indexables (como en el sitemap)."""
    medida_slugs = sorted(fetch_indexable_medida_slugs(conn))
    marca_slugs = sorted(fetch_indexable_marca_slugs(conn))
    auto_slugs = sorted(load_indexable_auto_slugs(repo_root))
    urls = (
        [medida_url(s) for s in medida_slugs]
        + [marca_url(s) for s in marca_slugs]
        + [auto_url(s) for s in auto_slugs]
    )
    return sorted(set(urls))


def select_urls(
    mode: str,
    conn,
    repo_root: Optional[Path] = None,
) -> list[str]:
    if mode == "full":
        return select_urls_full(conn, repo_root)
    return select_urls_changed(conn, repo_root)


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="IndexNow para Precio Neumáticos")
    parser.add_argument(
        "--mode",
        choices=("changed", "full"),
        default="changed",
        help="changed=precios del día; full=sitemap medida/marca/auto",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Imprime URLs sin POST (default si no pasás --apply)",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Envía a IndexNow (sin esto → dry-run)",
    )
    args = parser.parse_args(list(argv) if argv is not None else None)

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    dry_run = not args.apply or args.dry_run
    if args.apply and args.dry_run:
        log.warning("--dry-run gana sobre --apply")
        dry_run = True

    key = indexnow_key()
    if len(key) != 32 or any(c not in "0123456789abcdef" for c in key.lower()):
        log.error("INDEXNOW_KEY inválida (esperaba 32 hex): %r", key)
        return 0 if args.apply else 1

    load_env()
    try:
        with psycopg.connect(database_url()) as conn:
            urls = select_urls(args.mode, conn)
    except Exception as exc:  # noqa: BLE001
        log.error("no pude armar urlList: %s", exc)
        return 0 if args.apply else 1

    log.info(
        "IndexNow mode=%s dry_run=%s keyLocation=%s urls=%s",
        args.mode,
        dry_run,
        key_location(key),
        len(urls),
    )
    stats = submit_batches(key, urls, dry_run=dry_run)
    log.info("resumen %s", stats)
    # apply: nunca tumba el scrape; dry-run sin apply puede fallar si no hay DB.
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
