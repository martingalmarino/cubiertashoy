"""Filtros compartidos: excluir no-cubiertas (alineado con web/lib/oferta-tire.ts)."""

from __future__ import annotations

import re

# Misma idea que ACCESSORY_RE en web/lib/oferta-tire.ts (cadenas / kits de cadena).
_ACCESSORY_RE = re.compile(
    r"""
    \b(
        cadena|cadenas|snow\s*chain
        | kit\s+de\s+cadenas?
        | juego\s+de\s+cadenas?
        | cadenas?\s+para\s+nieve
        | nieve\s+y\s+barro
        | cadena\s+nieve
    )\b
    """,
    re.IGNORECASE | re.VERBOSE,
)

# Extra en scrape: accesorios/llantas/cámaras/combos que no son neumático.
_NON_TIRE_EXTRA_RE = re.compile(
    r"""
    (?:
        ^\s*llantas?\b
        | \bllantas?\s+aleaci[oó]n\b
        | \baleaci[oó]n\s+(?:de\s+)?llanta
        | \bllantas?\s+de\s+aleaci[oó]n
        | \binflador\b
        | \bcompresor\b
        | \bc[aá]maras?(?:\s+de\s+aire)?\b
        | \btapa\s+de\s+v[aá]lvula\b
        | \bsensor\s+tpms\b
        | \bllave\s+de\s+cruz\b
        | \btuerca(?:s)?\s+de\s+seguridad\b
        | \bembellecedor(?:es)?\b
        | \bprotector(?:es)?\s+de\s+llanta\b
        | \brin(?:es)?\b
        | \bwheel\s+rim\b
        | \bkit\s+de\s+reparaci[oó]n\b
        | \bbanco\s+neum[aá]tico\b
        # Combo llanta + cubierta (ej. "LLANTA ALEACION 15 … + 205/65R15")
        | \bllantas?\b[\s\S]{0,80}\+\s*\d{3}
    )
    """,
    re.IGNORECASE | re.VERBOSE,
)


def is_tire_title(titulo: str) -> bool:
    """True si el título parece una cubierta (no cadena/accesorio/llanta)."""
    if not titulo or not titulo.strip():
        return False
    if _ACCESSORY_RE.search(titulo):
        return False
    if _NON_TIRE_EXTRA_RE.search(titulo):
        return False
    return True
