#!/usr/bin/env python3
"""
Oculta Frávega activos cuya URL no empieza con https://www.fravega.com/p/.

--dry-run por defecto. Equivalente a scrapers/sql/hide_broken_fravega.sql.

  python hide_broken_fravega.py
  python hide_broken_fravega.py --apply
"""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import psycopg

from base import database_url, load_env

log = logging.getLogger("scrapers.hide_broken_fravega")

COUNT_SQL = """
SELECT COUNT(*)
FROM products p
JOIN stores s ON s.id = p.store_id
WHERE s.slug = 'fravega'
  AND p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND p.url NOT LIKE 'https://www.fravega.com/p/%'
"""

UPDATE_SQL = """
UPDATE products p
SET
  hidden_reason = 'bad_url_fravega',
  link_status = 'broken',
  link_checked_at = NOW(),
  link_fail_streak = GREATEST(COALESCE(p.link_fail_streak, 0), 2)
FROM stores s
WHERE s.id = p.store_id
  AND s.slug = 'fravega'
  AND p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND p.url NOT LIKE 'https://www.fravega.com/p/%'
"""


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    load_env()

    with psycopg.connect(database_url()) as conn:
        with conn.cursor() as cur:
            cur.execute(COUNT_SQL)
            n = cur.fetchone()[0]
            log.info("SELECT COUNT → %s (esperado ~27)", n)
            if not args.apply:
                log.info("dry-run — para escribir: python hide_broken_fravega.py --apply")
                return 0
            cur.execute(UPDATE_SQL)
            log.info("UPDATE rowcount=%s", cur.rowcount)
            conn.commit()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
