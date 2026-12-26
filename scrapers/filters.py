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

# Extra en scrape: accesorios/llantas que no son neumático (no entran a Neon).
_NON_TIRE_EXTRA_RE = re.compile(
    r"""
    \b(
        inflador
        | compresor
        | c[aá]maras?\s+de\s+aire
        | tapa\s+de\s+v[aá]lvula
        | sensor\s+tpms
        | llave\s+de\s+cruz
        | tuerca(?:s)?\s+de\s+seguridad
        | embellecedor(?:es)?
        | protector(?:es)?\s+de\s+llanta
        | rin(?:es)?\b
        | wheel\s+rim
        | aleaci[oó]n\s+(?:de\s+)?llanta
        | llantas?\s+de\s+aleaci[oó]n
        | kit\s+de\s+reparaci[oó]n
        | banco\s+neum[aá]tico
    )\b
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
