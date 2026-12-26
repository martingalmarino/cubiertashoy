"""Normalización central de marcas de cubiertas (alias + lista conocida).

Prioridad de resolución:
  1) brand de la tienda, si es conocida o tiene alias;
  2) marca del título, solo si (1) falta o no se reconoce;
  3) si el título nombra varias, la comercial (primera en el texto),
     no el fabricante ni la línea.

Sin match → None (descartar oferta). Nunca inventa marcas nuevas.
"""

from __future__ import annotations

import logging
import re
import unicodedata
from typing import Optional

log = logging.getLogger("scrapers.marcas")

# Nombres canónicos (grafía comercial).
KNOWN_BRANDS: tuple[str, ...] = (
    "Austone",
    "BFGoodrich",
    "Bridgestone",
    "Continental",
    "Corven",
    "Double Coin",
    "DoubleStar",
    "Dunlop",
    "Durable",
    "Eurorepar",
    "Falken",
    "Fate",
    "Firemax",
    "Firestone",
    "Formula",
    "Giti",
    "Goodyear",
    "GT Radial",
    "Haida",
    "Hankook",
    "iLink",
    "Itaro",
    "Kelly",
    "Kumho",
    "Lanvigator",
    "Laufenn",
    "Linglong",
    "Lionlord",
    "Lykeen",
    "Mastersteel",
    "Maxtrek",
    "Membat",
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
    "Roadwing",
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
    "Xbri",
    "Yokohama",
)

# Alias (slug) → nombre canónico. Incluye errores de VTEX / vendors y líneas.
BRAND_ALIASES: dict[str, str] = {
    # Frávega / VTEX mal cargados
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
    # Líneas comerciales → marca
    "maxisport": "Fate",
    "tango": "Fate",
    # Calzetta / títulos abreviados
    "membat": "Membat",
    "conti": "Continental",
    "ilink": "iLink",
    "i-link": "iLink",
    "goodrich": "BFGoodrich",
    # Grafías alternativas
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
    "xbri": "Xbri",
    "giti": "Giti",
    "wanli": "Wanli",
    "lion-lord": "Lionlord",
    "master-steel": "Mastersteel",
    "mastersteel": "Mastersteel",
    "road-wing": "Roadwing",
}


def marca_to_slug(marca: str) -> str:
    text = unicodedata.normalize("NFD", marca or "")
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


_KNOWN_BY_SLUG: dict[str, str] = {marca_to_slug(b): b for b in KNOWN_BRANDS}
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

# Patrones de marca en título (grafías especiales primero).
_BRAND_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(
            r"(?<![A-Za-z0-9])BF[\s\-]*Goodrich(?![A-Za-z0-9])", re.IGNORECASE
        ),
        "BFGoodrich",
    ),
    (
        re.compile(
            r"(?<![A-Za-z0-9])GT[\s\-]*Radial(?![A-Za-z0-9])", re.IGNORECASE
        ),
        "GT Radial",
    ),
]
for _brand in sorted(KNOWN_BRANDS, key=len, reverse=True):
    parts = re.split(r"[\s\-]+", _brand)
    body = r"[\s\-]*".join(re.escape(p) for p in parts if p)
    _BRAND_PATTERNS.append(
        (re.compile(rf"(?<![A-Za-z0-9]){body}(?![A-Za-z0-9])", re.IGNORECASE), _brand)
    )
# Alias que no son el canónico (líneas / abreviaciones) también matchean en título.
for _alias, _canon in BRAND_ALIASES.items():
    if marca_to_slug(_alias) == marca_to_slug(_canon):
        continue
    alias_parts = re.split(r"[\s\-]+", _alias.replace("-", " "))
    alias_body = r"[\s\-]*".join(re.escape(p) for p in alias_parts if p)
    if not alias_body or len(alias_body) < 3:
        continue
    _BRAND_PATTERNS.append(
        (
            re.compile(
                rf"(?<![A-Za-z0-9]){alias_body}(?![A-Za-z0-9])", re.IGNORECASE
            ),
            _canon,
        )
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
    """
    Marca comercial en el título: la que aparece primero (izquierda → derecha).

    Así "WARRIOR … /DOUBLE COIN" → Warrior (comercial), no Double Coin
    (fabricante, nombre más largo).
    """
    if not titulo:
        return None
    best: Optional[tuple[int, str]] = None
    for pattern, brand in _BRAND_PATTERNS:
        m = pattern.search(titulo)
        if not m:
            continue
        pos = m.start()
        if best is None or pos < best[0]:
            best = (pos, brand)
    return best[1] if best else None


def resolve_marca(
    brand_hint: Optional[str],
    titulo: str,
    *,
    discard_unknown: bool = True,
) -> Optional[str]:
    """
    Resuelve marca canónica.

    1) Brand de la tienda si es conocida / alias.
    2) Marca del título (comercial = primera en el texto).
    3) None → descartar (nunca inventar marca).
    """
    from_hint = canonicalize_brand(brand_hint or "")
    if from_hint:
        return from_hint

    from_title = match_brand_in_title(titulo)
    if from_title:
        return from_title

    if discard_unknown:
        log.warning(
            "marca desconocida (descartada) brand=%r titulo=%r",
            brand_hint,
            (titulo or "")[:120],
        )
        return None
    return None
