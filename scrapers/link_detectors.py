"""Detectores de 404 / soft-404 por tienda (sin I/O)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Optional
from urllib.parse import urlparse

# Resultados del chequeo de un link.
STATUS_OK = "ok"
STATUS_BROKEN = "broken"
STATUS_UNKNOWN = "unknown"


@dataclass(frozen=True)
class LinkVerdict:
    status: str  # ok | broken | unknown
    reason: str
    final_url: str = ""
    http_code: Optional[int] = None


# Soft-404 genéricos (HTML)
_SOFT_404_BODY = re.compile(
    r"(la\s+p[aá]gina\s+no\s+existe|"
    r"p[aá]gina\s+no\s+encontrada|"
    r"no\s+encontramos\s+(la\s+)?p[aá]gina|"
    r"producto\s+no\s+encontrado|"
    r"no\s+encontrado|"
    r"404\s*[-–|]?\s*not\s+found|"
    r"error\s*404)",
    re.I,
)

_GENERIC_HOME_TITLE = re.compile(
    r"^(fr[aá]vega|norauto|naldo|neumaflores|360\s*neum[aá]ticos|neumater)"
    r".*(electrodom|tecnolog|inicio|home|ofertas).*$",
    re.I,
)

# Home / listados genéricos (path final tras redirects)
_GENERIC_PATHS = {
    "/",
    "/home",
    "/inicio",
    "/search",
    "/busca",
    "/busca/",
    "/l/",
    "/l",
}


def is_valid_offer_url(store_slug: str, url: str) -> bool:
    """URL aceptable para mostrar / reactivar tras scrape."""
    u = (url or "").strip()
    if not u.startswith("http://") and not u.startswith("https://"):
        return False
    if store_slug == "fravega":
        return u.startswith("https://www.fravega.com/p/")
    return True


def verdict_from_http(
    *,
    store_slug: str,
    request_url: str,
    http_code: Optional[int],
    final_url: str,
    title: str,
    body_sample: str,
    redirect_count: int = 0,
    network_error: bool = False,
) -> LinkVerdict:
    """Clasifica un fetch HTML. 403/429/5xx/timeout → unknown (no ocultar)."""
    final = final_url or request_url
    if network_error or http_code is None:
        return LinkVerdict(STATUS_UNKNOWN, "network_error", final, http_code)

    if http_code in (403, 401, 429) or http_code >= 500:
        return LinkVerdict(STATUS_UNKNOWN, f"http_{http_code}", final, http_code)

    if http_code in (404, 410):
        return LinkVerdict(STATUS_BROKEN, f"http_{http_code}", final, http_code)

    if http_code in (301, 302, 303, 307, 308) and redirect_count >= 5:
        return LinkVerdict(STATUS_BROKEN, "redirect_loop", final, http_code)

    if http_code != 200:
        # Otros 3xx sin seguir, etc.
        if 300 <= http_code < 400:
            return LinkVerdict(STATUS_UNKNOWN, f"http_{http_code}", final, http_code)
        return LinkVerdict(STATUS_UNKNOWN, f"http_{http_code}", final, http_code)

    # Soft 404 por body / título / path final
    if _SOFT_404_BODY.search(body_sample or "") or _SOFT_404_BODY.search(title or ""):
        return LinkVerdict(STATUS_BROKEN, "soft_404_text", final, http_code)

    if _landed_on_generic(request_url, final, title):
        return LinkVerdict(STATUS_BROKEN, "soft_404_generic_page", final, http_code)

    return LinkVerdict(STATUS_OK, "ok", final, http_code)


def _landed_on_generic(request_url: str, final_url: str, title: str) -> bool:
    try:
        req = urlparse(request_url)
        fin = urlparse(final_url)
    except Exception:  # noqa: BLE001
        return False
    path = (fin.path or "/").rstrip("/") or "/"
    # Redirigió al home del mismo host
    if path in _GENERIC_PATHS or path.lower() in _GENERIC_PATHS:
        if fin.netloc and req.netloc and fin.netloc.lower() == req.netloc.lower():
            # Solo si la URL pedida no era ya el home
            req_path = (req.path or "/").rstrip("/") or "/"
            if req_path not in _GENERIC_PATHS:
                return True
    if title and _GENERIC_HOME_TITLE.match(title.strip()):
        # Título de home + path muy corto → sospechoso
        if path in _GENERIC_PATHS or path.count("/") <= 1:
            return True
    return False


def verdict_fravega_graphql(
    *,
    request_url: str,
    sku_code: Optional[str],
    sku_found: Optional[bool],
    api_error: bool = False,
) -> LinkVerdict:
    """Frávega: validar por GraphQL sku(code), no por HTML SSR."""
    if api_error:
        return LinkVerdict(STATUS_UNKNOWN, "fravega_api_error", request_url)
    if not sku_code:
        return LinkVerdict(STATUS_BROKEN, "fravega_no_sku_in_url", request_url)
    if sku_found is True:
        return LinkVerdict(STATUS_OK, "fravega_sku_ok", request_url)
    if sku_found is False:
        return LinkVerdict(STATUS_BROKEN, "fravega_sku_missing", request_url)
    return LinkVerdict(STATUS_UNKNOWN, "fravega_sku_unknown", request_url)


def extract_fravega_sku_from_url(url: str) -> Optional[str]:
    """De /p/{slug}-{sku}/ o variantes, el trailing id numérico."""
    from fravega_urls import parse_fravega_url

    parsed = parse_fravega_url(url)
    if not parsed:
        return None
    return parsed.get("trailing_id")
