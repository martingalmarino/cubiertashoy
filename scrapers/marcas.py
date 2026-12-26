"""Normalización central de marcas de cubiertas (alias + lista conocida).

Si el brand de la tienda no es una marca conocida, se intenta deducir del
título. Nunca se inventa una marca nueva: sin match → None (descartar).
"""

from __future__ import annotations

import logging
import re
import unicodedata
from typing import Optional

log = logging.getLogger("scrapers.marcas")

# Nombres canónicos (grafía comercial). Ordenados por longitud desc al armar el RE.
KNOWN_BRANDS: tuple[str, ...] = (
    "BFGoodrich",
    "Bridgestone",
    "Continental",
    "Corven",
    "Double Coin",
    "DoubleStar",
    "Dunlop",
    "Eurorepar",
    "Falken",
    "Fate",
    "Firemax",
    "Firestone",
    "Giti",
    "Goodyear",
    "GT Radial",
    "Haida",
    "Hankook",
    "Itaro",
    "Kelly",
    "Kumho",
    "Lanvigator",
    "Laufenn",
    "Linglong",
    "Lionlord",
    "Lykeen",
    "Mastersteel",
    "Maxisport",
    "Maxtrek",
    "Michelin",
    "Mikimoto",
    "Minell",
    "Mirage",
    "Nankang",
    "Neupar",
    "Nexen",
    "Oregon",
    "Ovation",
    "Pirelli",
    "Sailun",
    "Sentury",
    "Sonix",
    "Speedmax",
    "Sumaxx",
    "Sunny",
    "Triangle",
    "Wanli",
    "Warrior",
    "West Lake",
    "Windforce",
    "XBRI",
    "Yokohama",
)

# Alias (slug) → nombre canónico. Incluye errores de VTEX / vendors.
BRAND_ALIASES: dict[str, str] = {
    "carrier": "Warrior",
    "laufer": "Laufenn",
    "rango": "Fate",
    "nakan": "Nankang",
    "generico": "Sonix",
    "genérico": "Sonix",
    "saracho-neumaticos": "BFGoodrich",
    "saracho-neumáticos": "BFGoodrich",
    "saracho": "BFGoodrich",
    "westlake": "West Lake",
    "west-lake": "West Lake",
    "gt": "GT Radial",
    "gtradial": "GT Radial",
    "gt-radial": "GT Radial",
    "bf-goodrich": "BFGoodrich",
    "bfgoodrich": "BFGoodrich",
    "bfgood": "BFGoodrich",
    "double-coin": "Double Coin",
    "doublecoin": "Double Coin",
    "doublestar": "DoubleStar",
    "double-star": "DoubleStar",
    "xbri": "XBRI",
    "giti": "Giti",
    "wanli": "Wanli",
    "lion-lord": "Lionlord",
    "master-steel": "Mastersteel",
    "mastersteel": "Mastersteel",
}


def marca_to_slug(marca: str) -> str:
    text = unicodedata.normalize("NFD", marca or "")
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


_KNOWN_BY_SLUG: dict[str, str] = {marca_to_slug(b): b for b in KNOWN_BRANDS}
# Alias sobreescriben / añaden
for _alias, _canon in BRAND_ALIASES.items():
    _KNOWN_BY_SLUG[marca_to_slug(_alias)] = _canon
    _KNOWN_BY_SLUG[marca_to_slug(_canon)] = _canon

# Tokens de medida / basura que nunca son marca
_MEASURE_TOKEN_RE = re.compile(
    r"""
    ^(?:
        \d{2,3}R\d{2}
        | \d{3}/\d{2}R?\d{2}
        | R\d{2}
        | LLANTA
        | CUBIERTA
        | NEUM[AÁ]TICO
        | KIT
        | JUEGO
    )$
    """,
    re.IGNORECASE | re.VERBOSE,
)

# Match de marca conocida en texto (más largas primero).
_BRAND_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    # Grafías con espacio que el canónico no lleva
    (
        re.compile(
            r"(?<![A-Za-z0-9])BF[\s\-]*Goodrich(?![A-Za-z0-9])", re.IGNORECASE
        ),
        "BFGoodrich",
    ),
]
for _brand in sorted(KNOWN_BRANDS, key=len, reverse=True):
    # Espacios / guiones opcionales entre palabras (West Lake / WestLake)
    parts = re.split(r"[\s\-]+", _brand)
    body = r"[\s\-]*".join(re.escape(p) for p in parts if p)
    _BRAND_PATTERNS.append(
        (re.compile(rf"(?<![A-Za-z0-9]){body}(?![A-Za-z0-9])", re.IGNORECASE), _brand)
    )


def canonicalize_brand(raw: str) -> Optional[str]:
    """Devuelve nombre canónico si `raw` es marca conocida o alias; si no, None."""
    if not raw or not raw.strip():
        return None
    cleaned = raw.strip()
    if _MEASURE_TOKEN_RE.match(cleaned):
        return None
    slug = marca_to_slug(cleaned)
    if not slug:
        return None
    return _KNOWN_BY_SLUG.get(slug)


def match_brand_in_title(titulo: str) -> Optional[str]:
    """Busca la primera marca conocida en el título (prioridad a nombres más largos)."""
    if not titulo:
        return None
    for pattern, brand in _BRAND_PATTERNS:
        if pattern.search(titulo):
            return brand
    return None


def resolve_marca(
    brand_hint: Optional[str],
    titulo: str,
    *,
    discard_unknown: bool = True,
) -> Optional[str]:
    """
    Resuelve marca canónica.

    1) Marca conocida en el título (prioridad: corrige brands VTEX mal cargados).
    2) Alias / marca conocida del hint de la tienda.
    3) None → descartar oferta (nunca inventar marca).
    """
    from_title = match_brand_in_title(titulo)
    if from_title:
        return from_title

    from_hint = canonicalize_brand(brand_hint or "")
    if from_hint:
        return from_hint

    if discard_unknown:
        log.warning(
            "marca desconocida (descartada) brand=%r titulo=%r",
            brand_hint,
            (titulo or "")[:120],
        )
        return None
    return None
