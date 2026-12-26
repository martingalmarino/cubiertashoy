#!/usr/bin/env python3
"""CLI: python run.py --store all|… [--dry-run] [--stats] [--medida SLUG]."""

from __future__ import annotations

import argparse
import logging
import sys
from collections import Counter
from pathlib import Path
from typing import Type

# Permitir imports locales al correr desde /scrapers o raíz del repo
sys.path.insert(0, str(Path(__file__).resolve().parent))

from base import Scraper, load_env, load_sizes  # noqa: E402
from mercadolibre import MercadoLibreScraper  # noqa: E402
from neumaflores import NeumafloresScraper  # noqa: E402
from parser import size_slug  # noqa: E402
from stores import ACTIVE_STORE_SLUGS  # noqa: E402
from vtex import FravegaScraper, NaldoScraper, NorautoScraper  # noqa: E402
from woo import CalzettaScraper, NeumaterScraper, Woo360Scraper  # noqa: E402

STORES: dict[str, Type[Scraper]] = {
    "norauto": NorautoScraper,
    "naldo": NaldoScraper,
    "neumaflores": NeumafloresScraper,
    "360-neumaticos": Woo360Scraper,
    "fravega": FravegaScraper,
    "neumater": NeumaterScraper,
    "calzetta": CalzettaScraper,
    "mercadolibre": MercadoLibreScraper,
}

# Subconjunto del cron (compartido con health.py vía ACTIVE_STORE_SLUGS).
ACTIVE_STORES: dict[str, Type[Scraper]] = {
    slug: STORES[slug] for slug in ACTIVE_STORE_SLUGS if slug in STORES
}


def _print_stats(slug: str, offers: list) -> None:
    sizes = {
        size_slug(o.parsed.ancho, o.parsed.perfil, o.parsed.rodado) for o in offers
    }
    brands = Counter(o.marca for o in offers)
    top = ", ".join(f"{b} ({n})" for b, n in brands.most_common(12))
    all_brands = ", ".join(sorted(brands.keys()))
    print(
        f"STATS[{slug}] products={len(offers)} sizes={len(sizes)} "
        f"brands={len(brands)}"
        + (f" top=[{top}]" if top else "")
    )
    if all_brands:
        print(f"STATS[{slug}] marcas=[{all_brands}]")


def main() -> int:
    parser = argparse.ArgumentParser(description="Scrapers CubiertasHoy")
    parser.add_argument(
        "--store",
        required=True,
        help=(
            "all | norauto | naldo | neumaflores | 360-neumaticos | "
            "fravega | neumater | calzetta | mercadolibre"
        ),
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Imprime ofertas sin guardar en Neon",
    )
    parser.add_argument(
        "--stats",
        action="store_true",
        help=(
            "Dry-run de todas las medidas del seed; imprime conteos "
            "(productos, medidas, marcas) sin escribir a la DB"
        ),
    )
    parser.add_argument(
        "--medida",
        default=None,
        help="Slug de medida (ej. 175-65-r14). Sin valor = todas del seed.",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
    )
    args = parser.parse_args()

    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    load_env()

    store_arg = args.store.lower().strip()
    if store_arg == "all":
        selected = list(ACTIVE_STORES.items())
    elif store_arg in ("ml", "meli"):
        selected = [("mercadolibre", MercadoLibreScraper)]
    elif store_arg in STORES:
        selected = [(store_arg, STORES[store_arg])]
    elif store_arg in ("360", "360neumaticos"):
        selected = [("360-neumaticos", Woo360Scraper)]
    else:
        print(f"store desconocida: {args.store}", file=sys.stderr)
        return 2

    dry_run = bool(args.dry_run or args.stats)

    # Calzetta: adapter listo para stats/dry-run, nunca escribe a Neon.
    if any(slug == "calzetta" for slug, _ in selected) and not dry_run:
        logging.error(
            "calzetta no puede escribir a la DB (fuera del cron / Cloudflare). "
            "Usá --dry-run o --stats."
        )
        return 2

    # Dry-run sin medida → una sola (checklist). --stats usa todo el seed.
    medida = args.medida
    if dry_run and not medida and not args.stats:
        medida = "175-65-r14"

    sizes = load_sizes(medida)
    logging.info(
        "scraping %s size(s) → %s (dry_run=%s stats=%s)",
        len(sizes),
        ", ".join(s for s, _ in selected),
        dry_run,
        args.stats,
    )

    exit_code = 0
    for slug, cls in selected:
        # calzetta nunca persiste (aunque se fuerce dry_run=False).
        store_dry = True if slug == "calzetta" else dry_run
        scraper = cls(dry_run=store_dry)
        run_id = None
        try:
            run_id = scraper.start_run()
            result = scraper.scrape(sizes)
            if args.stats:
                _print_stats(slug, result.offers)
                saved = 0
                productos = len(result.offers)
            else:
                saved = scraper.save(result.offers)
                productos = saved
            # Bug previo: estado era siempre "ok". 0 guardados o errores → error
            # (los precios anteriores en DB se conservan; save([]) no borra).
            estado = (
                "ok"
                if (result.errores == 0 and (args.stats or saved > 0))
                else "error"
            )
            scraper.finish_run(
                run_id,
                productos=productos,
                errores=result.errores,
                estado=estado,
            )
            logging.info(
                "[%s] offers=%s saved=%s errores=%s estado=%s",
                slug,
                len(result.offers),
                saved,
                result.errores,
                estado,
            )
            if not store_dry and saved == 0:
                logging.warning(
                    "[%s] 0 productos guardados — se conservan snapshots previos",
                    slug,
                )
        except Exception as exc:  # noqa: BLE001
            logging.exception("[%s] falló: %s", slug, exc)
            scraper.finish_run(
                run_id, productos=0, errores=1, estado="error"
            )
            exit_code = 1
            if args.stats:
                print(f"STATS[{slug}] error={exc}")

    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
