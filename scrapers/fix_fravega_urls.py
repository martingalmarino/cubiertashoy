#!/usr/bin/env python3
"""
Reescribe URLs de productos Frávega al formato canónico del storefront Next.js:

  https://www.fravega.com/p/{slug}-{itemId}/

Por defecto es --dry-run (no escribe). Con --apply actualiza `products.url`.

No lo corras contra producción desde el agente: el humano lo dispara a mano.

Ejemplo dry-run (solo lectura):
  cd scrapers && python fix_fravega_urls.py --limit 20

Aplicar:
  cd scrapers && python fix_fravega_urls.py --apply

Verificación por muestreo (HTTP 200 + GraphQL título), sin browser:
  cd scrapers && python fix_fravega_urls.py --dry-run --sample 5
"""

from __future__ import annotations

import argparse
import logging
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

sys.path.insert(0, str(Path(__file__).resolve().parent))

import psycopg

from base import database_url, load_env
from fravega_urls import (
    FRAVEGA_ORIGIN,
    fravega_pdp_url,
    item_id_from_vtex_product,
    parse_fravega_url,
    resolve_slugs_by_sku_codes,
    vtex_product_by_id,
)

log = logging.getLogger("scrapers.fix_fravega_urls")


@dataclass
class Row:
    product_id: int
    external_id: str
    url: str
    titulo: str


@dataclass
class Plan:
    row: Row
    new_url: Optional[str]
    item_id: Optional[str]
    slug: Optional[str]
    gql_title: Optional[str]
    reason: str = ""


def _load_rows(cur, *, limit: Optional[int]) -> list[Row]:
    sql = """
        SELECT p.id, p.external_id, p.url, COALESCE(p.titulo_original, '')
        FROM products p
        JOIN stores s ON s.id = p.store_id
        WHERE s.slug = 'fravega'
          AND p.activo = TRUE
        ORDER BY p.id
    """
    if limit:
        sql += f" LIMIT {int(limit)}"
    cur.execute(sql)
    return [
        Row(product_id=r[0], external_id=str(r[1]), url=str(r[2] or ""), titulo=str(r[3]))
        for r in cur.fetchall()
    ]


def build_plans(rows: list[Row], *, sleep_s: float = 0.35) -> list[Plan]:
    plans: list[Plan] = []
    # 1) productId (external_id) → itemId vía VTEX
    item_by_ext: dict[str, str] = {}
    for row in rows:
        try:
            product = vtex_product_by_id(row.external_id)
        except Exception as exc:  # noqa: BLE001
            plans.append(
                Plan(row, None, None, None, None, reason=f"vtex_lookup_fail:{exc}")
            )
            time.sleep(sleep_s)
            continue
        if not product:
            plans.append(Plan(row, None, None, None, None, reason="vtex_not_found"))
            time.sleep(sleep_s)
            continue
        item_id = item_id_from_vtex_product(product)
        if not item_id:
            plans.append(Plan(row, None, None, None, None, reason="no_item_id"))
            time.sleep(sleep_s)
            continue
        item_by_ext[row.external_id] = item_id
        time.sleep(sleep_s)

    # 2) batch GraphQL slugs
    try:
        resolved = resolve_slugs_by_sku_codes(list(item_by_ext.values()))
    except Exception as exc:  # noqa: BLE001
        log.error("GraphQL resolve falló: %s", exc)
        for row in rows:
            if row.external_id in item_by_ext and not any(
                p.row.product_id == row.product_id for p in plans
            ):
                plans.append(
                    Plan(
                        row,
                        None,
                        item_by_ext.get(row.external_id),
                        None,
                        None,
                        reason=f"graphql_fail:{exc}",
                    )
                )
        return plans

    for row in rows:
        if any(p.row.product_id == row.product_id for p in plans):
            continue
        item_id = item_by_ext.get(row.external_id)
        info = resolved.get(item_id or "")
        if not item_id or not info:
            plans.append(
                Plan(row, None, item_id, None, None, reason="slug_missing")
            )
            continue
        new_url = fravega_pdp_url(info["slug"], item_id)
        reason = "unchanged" if new_url.rstrip("/") == row.url.rstrip("/") else "rewrite"
        plans.append(
            Plan(
                row,
                new_url,
                item_id,
                info["slug"],
                info.get("title"),
                reason=reason,
            )
        )
    return plans


def verify_sample(plans: list[Plan], sample: int) -> None:
    """HTTP 200 al PDP + título GraphQL (sin browser; SSR no trae el nombre)."""
    ok_plans = [p for p in plans if p.new_url and p.reason in {"rewrite", "unchanged"}]
    take = ok_plans[: max(0, sample)]
    if not take:
        log.warning("sin URLs para muestrear")
        return
    log.info("Muestreo de %s URLs (GET sin seguir redirects)", len(take))
    for p in take:
        assert p.new_url
        req = urllib.request.Request(
            p.new_url,
            headers={
                "User-Agent": "Mozilla/5.0 CubiertasHoy-fix-fravega/0.1",
                "Accept": "text/html",
            },
            method="GET",
        )
        # no seguir redirects
        class _NoRedir(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *a, **k):
                return None

        opener = urllib.request.build_opener(_NoRedir)
        try:
            with opener.open(req, timeout=20) as resp:
                code = getattr(resp, "status", 200) or 200
        except urllib.error.HTTPError as exc:
            code = exc.code
        title_ok = bool(
            p.gql_title
            and p.row.titulo
            and (
                p.gql_title.lower() in p.row.titulo.lower()
                or p.row.titulo.lower() in p.gql_title.lower()
            )
        )
        log.info(
            "sample id=%s http=%s title_match=%s\n  old=%s\n  new=%s\n  gql=%s",
            p.row.product_id,
            code,
            title_ok,
            p.row.url,
            p.new_url,
            (p.gql_title or "")[:80],
        )
        if code != 200:
            log.warning("HTTP %s en %s", code, p.new_url)


def apply_plans(cur, plans: list[Plan]) -> int:
    n = 0
    for p in plans:
        if not p.new_url or p.reason != "rewrite":
            continue
        cur.execute(
            "UPDATE products SET url = %s WHERE id = %s",
            (p.new_url, p.row.product_id),
        )
        n += 1
    return n


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Escribe en la DB (sin esto es dry-run)",
    )
    parser.add_argument("--limit", type=int, default=None, help="Máx. productos")
    parser.add_argument(
        "--sample",
        type=int,
        default=5,
        help="Muestreo de verificación HTTP/GraphQL (0=skip)",
    )
    parser.add_argument(
        "--sleep",
        type=float,
        default=0.35,
        help="Pausa entre lookups VTEX (segundos)",
    )
    args = parser.parse_args(argv)

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    load_env()

    with psycopg.connect(database_url()) as conn:
        with conn.cursor() as cur:
            rows = _load_rows(cur, limit=args.limit)
            log.info("Frávega productos activos: %s", len(rows))
            if not rows:
                return 0
            plans = build_plans(rows, sleep_s=args.sleep)
            rewrite = [p for p in plans if p.reason == "rewrite"]
            fail = [p for p in plans if p.new_url is None]
            same = [p for p in plans if p.reason == "unchanged"]
            log.info(
                "plan: rewrite=%s unchanged=%s fail=%s",
                len(rewrite),
                len(same),
                len(fail),
            )
            for p in rewrite[:10]:
                log.info(
                    "rewrite id=%s\n  %s\n  → %s",
                    p.row.product_id,
                    p.row.url,
                    p.new_url,
                )
            if fail[:5]:
                for p in fail[:5]:
                    log.warning(
                        "fail id=%s ext=%s reason=%s url=%s",
                        p.row.product_id,
                        p.row.external_id,
                        p.reason,
                        p.row.url,
                    )

            if args.sample > 0:
                verify_sample(plans, args.sample)

            if not args.apply:
                log.info(
                    "dry-run OK — para escribir: python fix_fravega_urls.py --apply"
                )
                return 0 if not fail or rewrite or same else 1

            updated = apply_plans(cur, plans)
            conn.commit()
            log.info("UPDATE products.url: %s filas (origen %s)", updated, FRAVEGA_ORIGIN)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
