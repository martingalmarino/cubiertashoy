"""Scrapers VTEX: Norauto, Naldo y Frávega."""

from __future__ import annotations

import logging
import re
from typing import Any, Optional

from base import OfferRow, ScrapeResult, Scraper, absolutize, extract_modelo, unit_price
from filters import is_tire_title
from fravega_urls import fravega_pdp_url, resolve_slugs_by_sku_codes
from marcas import resolve_marca
from offers_util import drop_inflated_kits
from parser import matches_size, parse_titulo

log = logging.getLogger("scrapers.vtex")

PAGE_SIZE = 50

_RESOURCES_RE = re.compile(r"(\d+)\s*-\s*(\d+)\s*/\s*(\d+)")


def _max_cuotas_sin_interes(installments: list[dict[str, Any]]) -> Optional[int]:
    best = 0
    for inst in installments or []:
        rate = inst.get("InterestRate")
        n = inst.get("NumberOfInstallments") or 0
        if rate == 0 or rate == 0.0:
            if isinstance(n, (int, float)) and int(n) > best:
                best = int(n)
    return best or None


def _header(headers: Any, name: str) -> Optional[str]:
    if not headers:
        return None
    lower = name.lower()
    if hasattr(headers, "get"):
        return headers.get(name) or headers.get(lower)
    try:
        for k, v in dict(headers).items():
            if str(k).lower() == lower:
                return str(v)
    except Exception:  # noqa: BLE001
        return None
    return None


def _resources_total(headers: Any) -> Optional[int]:
    raw = _header(headers, "resources")
    if not raw:
        return None
    m = _RESOURCES_RE.search(str(raw))
    if not m:
        return None
    return int(m.group(3))


def _offer_from_product(
    product: dict[str, Any],
    *,
    base_url: str,
    sizes: Optional[list[dict[str, Any]]] = None,
    ancho: Optional[int] = None,
    perfil: Optional[int] = None,
    rodado: Optional[int] = None,
) -> Optional[OfferRow]:
    titulo = product.get("productName") or product.get("productTitle") or ""
    if not is_tire_title(titulo):
        return None
    parsed = parse_titulo(titulo)
    if not parsed:
        return None
    if sizes is not None:
        if not any(
            matches_size(parsed, s["ancho"], s["perfil"], s["rodado"]) for s in sizes
        ):
            return None
    elif ancho is None or perfil is None or rodado is None:
        return None
    elif not matches_size(parsed, ancho, perfil, rodado):
        return None

    items = product.get("items") or []
    if not items:
        return None
    item = items[0]
    sellers = item.get("sellers") or []
    if not sellers:
        return None
    commercial = sellers[0].get("commertialOffer") or {}
    price = commercial.get("Price")
    if price is None or float(price) <= 0:
        return None

    list_price = commercial.get("ListPrice")
    qty = commercial.get("AvailableQuantity") or 0
    installments = commercial.get("Installments") or []
    cuotas = _max_cuotas_sin_interes(installments)

    unidades = parsed.unidades_por_paquete
    precio_u = unit_price(price, unidades)
    lista_u = unit_price(list_price, unidades) if list_price else None

    marca = resolve_marca(product.get("brand"), titulo)
    if not marca:
        return None
    modelo = extract_modelo(titulo, marca, parsed)
    external_id = str(product.get("productId") or item.get("itemId") or "")
    link = product.get("link") or product.get("linkText") or ""
    if link and not link.startswith("http"):
        # VTEX a veces devuelve path relativo o linkText
        if "/" in link or link.startswith("/"):
            url = absolutize(base_url, link)
        else:
            url = absolutize(base_url, link)
    else:
        url = link or base_url

    titulo_l = titulo.lower()
    colocacion = None
    if "alineacion" in titulo_l or "alineación" in titulo_l or "balanceo" in titulo_l:
        colocacion = True

    return OfferRow(
        external_id=external_id,
        url=url,
        marca=marca,
        modelo=modelo,
        titulo_original=titulo,
        parsed=parsed,
        precio_efectivo=precio_u,
        precio_tarjeta=precio_u,  # VTEX no distingue efectivo/tarjeta en API
        precio_lista=lista_u,
        cuotas_sin_interes=cuotas,
        colocacion_incluida=colocacion,
        en_stock=bool(qty and qty > 0),
    )


class VtexScraper(Scraper):
    """Búsqueda por ft={ancho}/{perfil}, filtro exacto con parser."""

    def scrape(self, sizes: list[dict[str, Any]]) -> ScrapeResult:
        result = ScrapeResult()
        seen: set[str] = set()

        for size in sizes:
            ancho, perfil, rodado = size["ancho"], size["perfil"], size["rodado"]
            ft = f"{ancho}/{perfil}"
            offset = 0
            while True:
                url = (
                    f"{self.base_url.rstrip('/')}/api/catalog_system/pub/products/search"
                    f"?ft={ft}&_from={offset}&_to={offset + PAGE_SIZE - 1}"
                )
                try:
                    data = self.fetch(url, as_json=True)
                except Exception as exc:  # noqa: BLE001
                    log.error("error VTEX %s: %s", url, exc)
                    result.errores += 1
                    break

                if not isinstance(data, list) or not data:
                    break

                for product in data:
                    try:
                        offer = _offer_from_product(
                            product,
                            base_url=self.base_url,
                            ancho=ancho,
                            perfil=perfil,
                            rodado=rodado,
                        )
                    except Exception as exc:  # noqa: BLE001
                        log.warning("parse product fail: %s", exc)
                        result.errores += 1
                        continue
                    if not offer or offer.external_id in seen:
                        continue
                    seen.add(offer.external_id)
                    result.offers.append(offer)

                if len(data) < PAGE_SIZE:
                    break
                offset += PAGE_SIZE
                # VTEX corta ~2500 resultados
                if offset >= 2500:
                    break

        return result


class NorautoScraper(VtexScraper):
    store_slug = "norauto"
    base_url = "https://www.norauto.com.ar"


class NaldoScraper(VtexScraper):
    store_slug = "naldo"
    base_url = "https://www.naldo.com.ar"


class FravegaScraper(Scraper):
    """Catálogo VTEX de neumáticos por path de categoría (≈1100 SKUs).

    El host público (www) a veces responde 403 desde IPs de datacenter
    (GitHub Actions). Orden de API:
      1. FRAVEGA_API_BASE (override)
      2. www.fravega.com
      3. fravega.vtexcommercestable.com.br (mismo catálogo, otro edge)

    URLs de ficha: el storefront ya no es VTEX. Formato canónico
    `/p/{slug}-{itemId}/` (slug del GraphQL shopping; itemId ≠ productId).
    Si falla el resolve, se deja la URL VTEX (rota) y se cuenta error.
    Si ambos hosts fallan: secret SCRAPER_HTTP_PROXY.
    """

    store_slug = "fravega"
    base_url = "https://www.fravega.com"
    category_path = (
        "autos-motos-y-otros/accesorios-para-autos-y-motos/neumaticos"
    )
    _vtex_fallback_host = "https://fravega.vtexcommercestable.com.br"

    def _api_hosts(self) -> list[str]:
        import os

        override = (os.environ.get("FRAVEGA_API_BASE") or "").strip().rstrip("/")
        hosts: list[str] = []
        if override:
            hosts.append(override)
        hosts.append(self.base_url.rstrip("/"))
        if self._vtex_fallback_host not in hosts:
            hosts.append(self._vtex_fallback_host)
        # unique preserve order
        seen: set[str] = set()
        out: list[str] = []
        for h in hosts:
            if h not in seen:
                seen.add(h)
                out.append(h)
        return out

    def _rewrite_pdp_urls(
        self, offers: list[OfferRow], item_ids: dict[str, str]
    ) -> int:
        """Reescribe offer.url al formato /p/{slug}-{itemId}/. Devuelve fallos."""
        codes = [item_ids[e] for e in item_ids if e]
        if not codes:
            return 0
        try:
            resolved = resolve_slugs_by_sku_codes(codes)
        except Exception as exc:  # noqa: BLE001
            log.error("Frávega GraphQL slugs falló: %s", exc)
            return len(offers)
        errors = 0
        for offer in offers:
            code = item_ids.get(offer.external_id)
            info = resolved.get(code or "")
            if not code or not info:
                errors += 1
                continue
            offer.url = fravega_pdp_url(info["slug"], code)
        return errors

    def scrape(self, sizes: list[dict[str, Any]]) -> ScrapeResult:
        result = ScrapeResult()
        seen: set[str] = set()
        # external_id (productId) → itemId (sku.code del storefront)
        item_ids: dict[str, str] = {}
        offset = 0
        catalog_total: Optional[int] = None
        api_hosts = self._api_hosts()
        api_host = api_hosts[0]
        host_idx = 0

        while True:
            url = (
                f"{api_host}/api/catalog_system/pub/products/search/"
                f"{self.category_path}?_from={offset}&_to={offset + PAGE_SIZE - 1}"
            )
            try:
                resp = self.fetch_response(url)
                if catalog_total is None:
                    catalog_total = _resources_total(
                        getattr(resp, "headers", {}) or {}
                    )
                    log.info(
                        "Frávega categoría neumáticos: host=%s resources total=%s",
                        api_host,
                        catalog_total if catalog_total is not None else "?",
                    )
                try:
                    data = resp.json()
                except Exception:
                    import json as _json

                    body = resp.body
                    if isinstance(body, bytes):
                        data = _json.loads(body.decode("utf-8"))
                    else:
                        data = _json.loads(str(body))
            except Exception as exc:  # noqa: BLE001
                # 403/WAF en el host actual → probar el siguiente (sin perder página).
                if host_idx + 1 < len(api_hosts) and offset == 0:
                    host_idx += 1
                    api_host = api_hosts[host_idx]
                    log.warning(
                        "Frávega host falló (%s); reintento con %s — %s",
                        api_hosts[host_idx - 1],
                        api_host,
                        exc,
                    )
                    continue
                log.error("error Frávega %s: %s", url, exc)
                result.errores += 1
                break

            if not isinstance(data, list) or not data:
                break

            for product in data:
                try:
                    offer = _offer_from_product(
                        product,
                        base_url=self.base_url,
                        sizes=sizes,
                    )
                except Exception as exc:  # noqa: BLE001
                    log.warning("parse Frávega fail: %s", exc)
                    result.errores += 1
                    continue
                if not offer or offer.external_id in seen:
                    continue
                items = product.get("items") or []
                item_id = str((items[0] or {}).get("itemId") or "") if items else ""
                if item_id:
                    item_ids[offer.external_id] = item_id
                seen.add(offer.external_id)
                result.offers.append(offer)

            if len(data) < PAGE_SIZE:
                break
            offset += PAGE_SIZE
            if catalog_total is not None and offset >= catalog_total:
                break
            if offset >= 2500:
                log.warning("Frávega: tope de seguridad de paginación")
                break

        before = len(result.offers)
        result.offers = drop_inflated_kits(result.offers)
        # drop_inflated_kits puede sacar ofertas: filtrar item_ids
        keep = {o.external_id for o in result.offers}
        item_ids = {k: v for k, v in item_ids.items() if k in keep}
        url_errors = self._rewrite_pdp_urls(result.offers, item_ids)
        result.errores += url_errors
        log.info(
            "Frávega: catálogo API=%s, match seed=%s (offset final %s, kits inflados −%s, url_fail=%s)",
            catalog_total if catalog_total is not None else "?",
            len(result.offers),
            offset,
            before - len(result.offers),
            url_errors,
        )
        return result
