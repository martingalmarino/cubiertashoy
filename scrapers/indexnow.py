#!/usr/bin/env python3
"""
IndexNow: avisa a Bing/Yandex URLs del sitemap con precios actualizados.

  python indexnow.py --dry-run
  python indexnow.py --mode changed --apply
  python indexnow.py --mode full --dry-run

- mode=full: EXACTAMENTE las <loc> de https://www.precioneumaticos.com.ar/sitemap.xml
  (soporta sitemap index). Una sola fuente de verdad.
- mode=changed: medidas cuyo min cambió vs indexnow_state (o día previo si
  la tabla no existe); arma candidatos /medida|/marca|/auto|/medida/marca y
  filtra SIEMPRE contra el set del sitemap. Sin sitemap → no envía.
- Lotes ≤ 10.000. 200/202 = OK (+ actualiza indexnow_state). Un reintento
  con backoff ante 429/5xx. En --apply siempre sale 0.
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
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Iterable, Optional, Sequence
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))

import psycopg

from base import database_url, load_env
from marcas import marca_to_slug

log = logging.getLogger("scrapers.indexnow")

HOST = "www.precioneumaticos.com.ar"
BASE = f"https://{HOST}"
SITEMAP_URL = f"{BASE}/sitemap.xml"
# Debe coincidir con web/public/{key}.txt
INDEXNOW_KEY = "272cac0c2ec2945d7dc51e58c1da76b2"
DEFAULT_INDEXNOW_KEY = INDEXNOW_KEY  # alias tests / compat
INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"
BATCH_SIZE = 10_000
RETRY_BACKOFF_S = 5.0
SITEMAP_TIMEOUT_S = 45.0

_LOC_RE = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>", re.I)

# Fallback si indexnow_state no existe: min de hoy ≠ día previo.
CHANGED_VS_PREV_DAY_SQL = """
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
SELECT sz.id, sz.slug, t.min
FROM today t
JOIN sizes sz ON sz.id = t.size_id
LEFT JOIN prev p ON p.size_id = t.size_id
WHERE p.size_id IS NULL OR p.min IS DISTINCT FROM t.min
"""

CHANGED_VS_STATE_SQL = """
WITH hoy AS (
  SELECT (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS d
),
today AS (
  SELECT s.size_id, s.min
  FROM size_daily_stats s
  CROSS JOIN hoy
  WHERE s.dia = hoy.d
)
SELECT sz.id, sz.slug, t.min
FROM today t
JOIN sizes sz ON sz.id = t.size_id
LEFT JOIN indexnow_state st ON st.size_id = t.size_id
WHERE st.size_id IS NULL OR st.min_enviado IS DISTINCT FROM t.min
"""

CHANGED_MARCAS_FOR_SIZES_SQL = """
SELECT DISTINCT p.marca
FROM products p
WHERE p.size_id = ANY(%s)
  AND p.activo = TRUE
  AND p.hidden_reason IS NULL
"""


@dataclass(frozen=True)
class ChangedSize:
    size_id: int
    slug: str
    min_price: int | float


def key_location(key: str = INDEXNOW_KEY) -> str:
    return f"{BASE}/{key}.txt"


def resolve_indexnow_key() -> str:
    """Siempre la constante del repo (= archivo público). Env distinta → warning."""
    load_env()
    env = (os.environ.get("INDEXNOW_KEY") or "").strip()
    if env and env.lower() != INDEXNOW_KEY.lower():
        log.warning(
            "INDEXNOW_KEY=%r no coincide con web/public/%s.txt — se ignora",
            env,
            INDEXNOW_KEY,
        )
    return INDEXNOW_KEY


def medida_url(slug: str) -> str:
    return f"{BASE}/medida/{slug}"


def medida_marca_url(size_slug: str, marca_slug: str) -> str:
    return f"{BASE}/medida/{size_slug}/{marca_slug}"


def marca_url(slug: str) -> str:
    return f"{BASE}/marca/{slug}"


def auto_url(slug: str) -> str:
    return f"{BASE}/auto/{slug}"


def is_valid_sitemap_url(url: str) -> bool:
    try:
        p = urlparse(url.strip())
    except Exception:  # noqa: BLE001
        return False
    if p.scheme != "https":
        return False
    if p.netloc.lower() != HOST:
        return False
    if p.query or p.fragment:
        return False
    return True


def parse_sitemap_locs(xml_text: str) -> list[str]:
    """Extrae <loc> de un urlset o sitemapindex (texto crudo)."""
    return [m.group(1).strip() for m in _LOC_RE.finditer(xml_text)]


def _fetch_url_text(
    url: str,
    *,
    opener: Optional[Callable[..., Any]] = None,
    timeout: float = SITEMAP_TIMEOUT_S,
) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "CubiertasHoy-IndexNow/1.0 (+https://www.precioneumaticos.com.ar)",
            "Accept": "application/xml,text/xml,*/*",
        },
    )
    do_open = opener or urllib.request.urlopen
    with do_open(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def fetch_sitemap_urls(
    *,
    sitemap_url: str = SITEMAP_URL,
    opener: Optional[Callable[..., Any]] = None,
    fetch_fn: Optional[Callable[[str], str]] = None,
) -> list[str]:
    """
    Lee el sitemap de producción (o index → hijos).
    Devuelve locs válidas (https + www + sin params), ordenadas y dedupe.
    Si falla la lectura → lista vacía (caller no envía nada).
    """
    get = fetch_fn or (lambda u: _fetch_url_text(u, opener=opener))
    try:
        root_xml = get(sitemap_url)
    except Exception as exc:  # noqa: BLE001
        log.error("no pude leer sitemap %s: %s", sitemap_url, exc)
        return []

    locs = parse_sitemap_locs(root_xml)
    if not locs:
        log.error("sitemap sin <loc>: %s", sitemap_url)
        return []

    # ¿Sitemap index? (locs apuntan a otros .xml)
    child_sitemaps = [
        u
        for u in locs
        if u.rstrip("/").endswith(".xml") or "/sitemap" in urlparse(u).path.lower()
    ]
    # Heurística: si el root es sitemapindex, casi todos los loc son sitemaps.
    is_index = False
    try:
        root_el = ET.fromstring(root_xml)
        tag = root_el.tag.rsplit("}", 1)[-1].lower()
        is_index = tag == "sitemapindex"
    except ET.ParseError:
        is_index = bool(child_sitemaps) and len(child_sitemaps) == len(locs)

    page_urls: list[str] = []
    if is_index:
        for child in locs:
            try:
                child_xml = get(child)
            except Exception as exc:  # noqa: BLE001
                log.error("no pude leer sitemap hijo %s: %s", child, exc)
                return []
            page_urls.extend(parse_sitemap_locs(child_xml))
    else:
        page_urls = locs

    valid = sorted({u for u in page_urls if is_valid_sitemap_url(u)})
    log.info("sitemap %s → %s URLs válidas", sitemap_url, len(valid))
    return valid


def load_indexable_auto_slugs(repo_root: Optional[Path] = None) -> set[str]:
    root = repo_root or Path(__file__).resolve().parents[1]
    autos_ts = root / "web" / "content" / "autos.ts"
    if not autos_ts.is_file():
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
    except Exception as exc:  # noqa: BLE001
        log.warning("IndexNow red/timeout: %s", exc)
        return 599, str(exc)


def submit_batches(
    key: str,
    urls: Sequence[str],
    *,
    dry_run: bool,
    post_fn=None,
) -> dict[str, Any]:
    """Envía en lotes. `all_ok` True solo si cada lote terminó en 200/202 (o dry-run)."""
    stats: dict[str, Any] = {
        "batches": 0,
        "ok": 0,
        "client_err": 0,
        "retry_ok": 0,
        "failed": 0,
        "urls": len(urls),
        "all_ok": True,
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
            stats["all_ok"] = False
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
                stats["all_ok"] = False
            continue

        log.error("IndexNow HTTP %s inesperado: %s", code, (body or "")[:300])
        stats["failed"] += 1
        stats["all_ok"] = False

    return stats


def indexnow_state_exists(conn) -> bool:
    with conn.cursor() as cur:
        cur.execute("SELECT to_regclass('public.indexnow_state')")
        row = cur.fetchone()
        return bool(row and row[0])


def fetch_changed_sizes(conn) -> list[ChangedSize]:
    """Medidas con min distinto al último enviado (o al día previo si no hay tabla)."""
    use_state = indexnow_state_exists(conn)
    sql = CHANGED_VS_STATE_SQL if use_state else CHANGED_VS_PREV_DAY_SQL
    if use_state:
        log.info("changed: comparando contra indexnow_state")
    else:
        log.warning(
            "changed: tabla indexnow_state ausente — fallback día anterior"
        )
    with conn.cursor() as cur:
        cur.execute(sql)
        rows = cur.fetchall()
    out: list[ChangedSize] = []
    for size_id, slug, min_price in rows:
        out.append(
            ChangedSize(
                size_id=int(size_id),
                slug=str(slug),
                min_price=min_price,
            )
        )
    return out


def fetch_marca_names_for_sizes(conn, size_ids: Sequence[int]) -> set[str]:
    if not size_ids:
        return set()
    with conn.cursor() as cur:
        cur.execute(CHANGED_MARCAS_FOR_SIZES_SQL, (list(size_ids),))
        return {str(r[0]) for r in cur.fetchall() if r[0]}


def upsert_indexnow_state(conn, changed: Sequence[ChangedSize]) -> None:
    if not changed:
        return
    if not indexnow_state_exists(conn):
        log.warning("indexnow_state ausente — no actualizo estado")
        return
    with conn.cursor() as cur:
        for row in changed:
            cur.execute(
                """
                INSERT INTO indexnow_state (size_id, min_enviado, enviado_at)
                VALUES (%s, %s, NOW())
                ON CONFLICT (size_id) DO UPDATE SET
                  min_enviado = EXCLUDED.min_enviado,
                  enviado_at = EXCLUDED.enviado_at
                """,
                (row.size_id, row.min_price),
            )
    conn.commit()
    log.info("indexnow_state actualizado (%s medidas)", len(changed))


def build_changed_candidates(
    changed: Sequence[ChangedSize],
    marca_names: set[str],
    sitemap_urls: Sequence[str],
    repo_root: Optional[Path] = None,
) -> list[str]:
    """Candidatos changed + filtro estricto contra el set del sitemap."""
    sitemap_set = set(sitemap_urls)
    changed_slugs = {c.slug for c in changed}
    candidates: set[str] = set()

    for slug in changed_slugs:
        candidates.add(medida_url(slug))
        prefix = f"{BASE}/medida/{slug}/"
        for u in sitemap_set:
            if u.startswith(prefix):
                candidates.add(u)

    for name in marca_names:
        slug = marca_to_slug(name)
        if slug:
            candidates.add(marca_url(slug))

    auto_copy = load_indexable_auto_slugs(repo_root)
    vehicle_sizes = load_vehicle_size_map(repo_root)
    for auto_slug, sizes in vehicle_sizes.items():
        if auto_slug in auto_copy and sizes & changed_slugs:
            candidates.add(auto_url(auto_slug))

    return sorted(candidates & sitemap_set)


def select_urls_full(
    *,
    sitemap_urls: Optional[Sequence[str]] = None,
    fetch_sitemap: Optional[Callable[[], list[str]]] = None,
) -> list[str]:
    """Exactamente el sitemap indexable de producción."""
    if sitemap_urls is not None:
        urls = list(sitemap_urls)
    else:
        getter = fetch_sitemap or fetch_sitemap_urls
        urls = getter()
    if not urls:
        log.error("full: sitemap vacío o ilegible — no envío")
    return list(urls)


def select_urls_changed(
    conn,
    *,
    sitemap_urls: Optional[Sequence[str]] = None,
    fetch_sitemap: Optional[Callable[[], list[str]]] = None,
    repo_root: Optional[Path] = None,
) -> tuple[list[str], list[ChangedSize]]:
    """
    Candidatos desde DB, filtrados por sitemap.
    Devuelve (urls, changed_sizes). Si no hay sitemap → ([], []).
    """
    if sitemap_urls is not None:
        sm = list(sitemap_urls)
    else:
        getter = fetch_sitemap or fetch_sitemap_urls
        sm = getter()
    if not sm:
        log.error("changed: sitemap vacío o ilegible — no envío")
        return [], []

    changed = fetch_changed_sizes(conn)
    if not changed:
        log.info("changed: sin medidas con min distinto")
        return [], []

    marcas = fetch_marca_names_for_sizes(conn, [c.size_id for c in changed])
    urls = build_changed_candidates(changed, marcas, sm, repo_root=repo_root)
    log.info(
        "changed: %s medidas → %s URLs tras filtro sitemap",
        len(changed),
        len(urls),
    )
    return urls, changed


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="IndexNow para Precio Neumáticos")
    parser.add_argument(
        "--mode",
        choices=("changed", "full"),
        default="changed",
        help="changed=deltas vs estado; full=sitemap completo de producción",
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

    key = resolve_indexnow_key()
    changed_rows: list[ChangedSize] = []

    try:
        if args.mode == "full":
            urls = select_urls_full()
        else:
            load_env()
            with psycopg.connect(database_url()) as conn:
                urls, changed_rows = select_urls_changed(conn)
    except Exception as exc:  # noqa: BLE001
        log.error("no pude armar urlList: %s", exc)
        return 0

    log.info(
        "IndexNow mode=%s dry_run=%s keyLocation=%s urls=%s",
        args.mode,
        dry_run,
        key_location(key),
        len(urls),
    )
    stats = submit_batches(key, urls, dry_run=dry_run)
    log.info("resumen %s", stats)

    if (
        args.mode == "changed"
        and not dry_run
        and stats.get("all_ok")
        and changed_rows
        and urls
    ):
        try:
            load_env()
            with psycopg.connect(database_url()) as conn:
                upsert_indexnow_state(conn, changed_rows)
        except Exception as exc:  # noqa: BLE001
            log.error("no pude actualizar indexnow_state: %s", exc)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
