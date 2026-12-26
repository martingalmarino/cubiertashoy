"""Post-proceso de ofertas: kits inflados y clave de producto para dedupe."""

from __future__ import annotations

import logging
import re
from typing import Optional

from base import OfferRow
from parser import size_slug

log = logging.getLogger("scrapers.offers_util")

KIT_INFLATION_RATIO = 1.5

_KIT_PREFIX_RE = re.compile(
    r"""
    ^\s*(?:
        kit\s*(?:de\s*)?\d+\s*
        | juego\s*(?:de\s*)?\d+\s*
        | \d+\s*u(?:nidades?)?\s*
        | x\s*\d+\s*
    )
    """,
    re.IGNORECASE | re.VERBOSE,
)


def product_fingerprint(offer: OfferRow) -> str:
    """Clave tienda-agnóstica: marca + medida + modelo sin prefijo de kit."""
    modelo = (offer.modelo or "").strip()
    modelo = _KIT_PREFIX_RE.sub("", modelo).strip(" -–,")
    modelo = re.sub(r"\s+", " ", modelo).lower()
    medida = size_slug(offer.parsed.ancho, offer.parsed.perfil, offer.parsed.rodado)
    marca = (offer.marca or "").strip().lower()
    return f"{marca}|{medida}|{modelo}"


def drop_inflated_kits(
    offers: list[OfferRow],
    *,
    ratio: float = KIT_INFLATION_RATIO,
) -> list[OfferRow]:
    """
    Descarta kits cuyo precio unitario supera `ratio` × el unitario suelto
    del mismo producto (misma marca/medida/modelo) en la misma corrida.
    """
    unit_min: dict[str, int] = {}
    for o in offers:
        if o.parsed.unidades_por_paquete != 1:
            continue
        key = product_fingerprint(o)
        prev = unit_min.get(key)
        if prev is None or o.precio_efectivo < prev:
            unit_min[key] = o.precio_efectivo

    kept: list[OfferRow] = []
    for o in offers:
        if o.parsed.unidades_por_paquete <= 1:
            kept.append(o)
            continue
        key = product_fingerprint(o)
        unit = unit_min.get(key)
        if unit is not None and o.precio_efectivo > int(unit * ratio):
            log.warning(
                "kit inflado descartado (%.2fx vs unidad %s): %s",
                o.precio_efectivo / unit if unit else 0,
                unit,
                o.titulo_original[:100],
            )
            continue
        kept.append(o)
    return kept


def prefer_unit_for_counts(offers: list[OfferRow]) -> list[OfferRow]:
    """Una oferta por fingerprint: prioriza unidad (kitUnits=1) sobre kit."""
    best: dict[str, OfferRow] = {}
    for o in offers:
        key = product_fingerprint(o)
        cur = best.get(key)
        if cur is None:
            best[key] = o
            continue
        # Preferir unidad; si empatan, el más barato.
        o_u = o.parsed.unidades_por_paquete
        c_u = cur.parsed.unidades_por_paquete
        if o_u == 1 and c_u != 1:
            best[key] = o
        elif o_u == c_u and o.precio_efectivo < cur.precio_efectivo:
            best[key] = o
        elif c_u != 1 and o_u != 1 and o.precio_efectivo < cur.precio_efectivo:
            best[key] = o
    return list(best.values())
