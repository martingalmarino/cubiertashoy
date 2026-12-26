"""URLs de ficha Frávega (storefront Next.js, no VTEX).

Formato canónico (del propio frontend):
  https://www.fravega.com/p/{item.slug}-{sku.code}/

`sku.code` es el itemId de VTEX (no el productId). Las URLs viejas
`/{linkText}/p` (linkText termina en productId) redirigen a
`/p/{linkText}/` y muestran soft-404.
"""

from __future__ import annotations

import json
import logging
import re
import urllib.error
import urllib.request
from typing import Any, Optional

log = logging.getLogger("scrapers.fravega_urls")

FRAVEGA_ORIGIN = "https://www.fravega.com"
SHOPPING_GRAPHQL = f"{FRAVEGA_ORIGIN}/api/v2/rest"
VTEX_PRODUCT_BY_ID = (
    f"{FRAVEGA_ORIGIN}/api/catalog_system/pub/products/search"
)

_SKU_RE = re.compile(r"^(?P<slug>.+)-(?P<sku>\d+)$")
_OLD_VTEX_RE = re.compile(
    r"^https?://(?:www\.)?fravega\.com/(?P<linkText>[^/?#]+)/p/?$",
    re.I,
)
_NEW_PDP_RE = re.compile(
    r"^https?://(?:www\.)?fravega\.com/p/(?P<linkText>[^/?#]+)/?$",
    re.I,
)


def fravega_pdp_url(slug: str, sku_code: str) -> str:
    slug = (slug or "").strip().strip("/")
    sku_code = str(sku_code or "").strip()
    if not slug or not sku_code:
        raise ValueError("slug y sku_code son obligatorios")
    return f"{FRAVEGA_ORIGIN}/p/{slug}-{sku_code}/"


def parse_fravega_url(url: str) -> Optional[dict[str, str]]:
    """Extrae linkText / posible productId o sku del path viejo o nuevo."""
    url = (url or "").strip()
    m = _OLD_VTEX_RE.match(url) or _NEW_PDP_RE.match(url)
    if not m:
        return None
    link_text = m.group("linkText").rstrip("/")
    sku_m = _SKU_RE.match(link_text)
    if not sku_m:
        return {"linkText": link_text}
    return {
        "linkText": link_text,
        "slug_guess": sku_m.group("slug"),
        "trailing_id": sku_m.group("sku"),
    }


def _http_json(
    url: str,
    *,
    data: Optional[dict[str, Any]] = None,
    timeout: float = 25.0,
) -> Any:
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (compatible; CubiertasHoy/0.2; "
            "+https://www.precioneumaticos.com.ar) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        ),
        "Accept": "application/json",
        "Accept-Language": "es-AR,es;q=0.9",
    }
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method="POST" if body else "GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        raise RuntimeError(f"HTTP {exc.code} {url}: {detail}") from exc
    if not raw:
        return None
    return json.loads(raw.decode("utf-8"))


def resolve_slugs_by_sku_codes(
    codes: list[str],
    *,
    batch_size: int = 40,
) -> dict[str, dict[str, str]]:
    """code → {slug, title} vía GraphQL shopping (`skus`)."""
    out: dict[str, dict[str, str]] = {}
    uniq = [c for c in dict.fromkeys(str(c).strip() for c in codes) if c]
    query = (
        "query($c:[NonEmptyString!]!){ "
        "skus(codes:$c){ results { code item { title slug } } } }"
    )
    for i in range(0, len(uniq), batch_size):
        chunk = uniq[i : i + batch_size]
        payload = {"query": query, "variables": {"c": chunk}}
        data = _http_json(SHOPPING_GRAPHQL, data=payload)
        results = (
            ((data or {}).get("data") or {}).get("skus") or {}
        ).get("results") or []
        for row in results:
            code = str(row.get("code") or "")
            item = row.get("item") or {}
            slug = (item.get("slug") or "").strip()
            title = (item.get("title") or "").strip()
            if code and slug:
                out[code] = {"slug": slug, "title": title}
        missing = [c for c in chunk if c not in out]
        if missing:
            log.warning("Frávega GraphQL sin slug para %s SKUs: %s…", len(missing), missing[:5])
    return out


def vtex_product_by_id(product_id: str) -> Optional[dict[str, Any]]:
    """Producto VTEX por productId (para migrar URLs viejas en DB)."""
    pid = str(product_id).strip()
    if not pid:
        return None
    url = f"{VTEX_PRODUCT_BY_ID}?fq=productId:{pid}&_from=0&_to=0"
    data = _http_json(url)
    if isinstance(data, list) and data:
        return data[0]
    return None


def item_id_from_vtex_product(product: dict[str, Any]) -> Optional[str]:
    items = product.get("items") or []
    if not items:
        return None
    iid = items[0].get("itemId")
    return str(iid) if iid is not None else None


def rewrite_url_from_vtex_product(product: dict[str, Any]) -> Optional[str]:
    """Dado un producto VTEX, arma la PDP canónica (requiere GraphQL slug)."""
    item_id = item_id_from_vtex_product(product)
    if not item_id:
        return None
    resolved = resolve_slugs_by_sku_codes([item_id])
    info = resolved.get(item_id)
    if not info:
        return None
    return fravega_pdp_url(info["slug"], item_id)
