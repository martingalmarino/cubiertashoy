"""Tests del mapa central de marcas (prioridad tienda → título; alias)."""

from __future__ import annotations

import pytest

from marcas import canonicalize_brand, match_brand_in_title, resolve_marca


@pytest.mark.parametrize(
    "hint,titulo,esperado",
    [
        ("Carrier", "Neumaticos WARRIOR 175/65 R14 82T", "Warrior"),
        ("Laufer", "Laufenn LW31 205/55 R16 91H", "Laufenn"),
        ("Rango", "KIT 2 Neumáticos 175/70 R14 84T TANGO TL FATE", "Fate"),
        ("Nakan", "Nankang SP-9 225/45 R17 94W", "Nankang"),
        ("Generico", "Sonix Supervan 195/70 R15C 104R", "Sonix"),
        ("Saracho Neumaticos", "BFGOODRICH Advantage 205/55 R16", "BFGoodrich"),
        ("Westlake", "245/60 R18 105T West Lake Sw606", "West Lake"),
        ("West Lake", "West Lake SA07 205/55R16", "West Lake"),
        ("GT", "Neumático GT RADIAL Champiro 175/65R14", "GT Radial"),
    ],
)
def test_fravega_alias_y_titulo(hint: str, titulo: str, esperado: str) -> None:
    assert resolve_marca(hint, titulo) == esperado


def test_warrior_gana_sobre_double_coin_con_brand_carrier() -> None:
    """Frávega: brand Carrier + título WARRIOR/DOUBLE COIN → Warrior (no /marca/double-coin)."""
    titulo = (
        "Neumaticos WARRIOR 175/65R14 82T WR066 /DOUBLE COIN "
        "Cubierta Auto 175 65 14"
    )
    assert resolve_marca("Carrier", titulo) == "Warrior"
    # Sin brand de tienda: comercial = primera en el título.
    assert resolve_marca(None, titulo) == "Warrior"
    assert match_brand_in_title(titulo) == "Warrior"


def test_maxisport_es_linea_de_fate() -> None:
    """Maxisport es línea Fate (Frávega y Calzetta), no marca propia."""
    assert canonicalize_brand("Maxisport") == "Fate"
    assert resolve_marca("Maxisport", "205/55R16 91V MAXISPORT HP") == "Fate"
    assert resolve_marca(None, "195/60R15 88H MAXISPORT FATE") == "Fate"
    assert resolve_marca("Fate", "Cubierta Maxisport 175/65 R14") == "Fate"


@pytest.mark.parametrize(
    "titulo,esperado",
    [
        ("195/60R15 88H SENTIVA SPORT FATE", "Fate"),
        ("205/55R16 91V ContiPremiumContact 5 CONTINENTAL", "Continental"),
        ("Kit 4 MICHELIN Primacy 4 175/65R14 82H", "Michelin"),
        ("225/45R17 94W OVATION VI-682", "Ovation"),
        ("185/65R15 XBRI Brutus AT", "Xbri"),
        ("205/55R16 CONTI PremiumContact", "Continental"),
        ("175/65R14 TANGO TL", "Fate"),
        ("185/60R14 ILINK L-Zeal", "iLink"),
        ("205/55R16 GOODRICH Advantage", "BFGoodrich"),
        ("195/65R15 MEMBAT MH18", "Membat"),
    ],
)
def test_calzetta_marca_desde_titulo(titulo: str, esperado: str) -> None:
    assert resolve_marca(None, titulo) == esperado
    assert resolve_marca("", titulo) == esperado


@pytest.mark.parametrize(
    "titulo",
    [
        "65R17 algo",
        "LLANTA ALEACION 15 FORD",
        "45R17 SIN MARCA",
        "Producto misterioso 175/65 R14",
    ],
)
def test_nunca_inventa_marca(titulo: str) -> None:
    assert resolve_marca(None, titulo) is None
    assert resolve_marca("65R17", titulo) is None
    assert resolve_marca("LLANTA", titulo) is None


def test_canonicalize_unifica_westlake() -> None:
    assert canonicalize_brand("Westlake") == "West Lake"
    assert canonicalize_brand("west-lake") == "West Lake"
    assert canonicalize_brand("West Lake") == "West Lake"


def test_prioridad_brand_tienda_sobre_titulo() -> None:
    # Brand conocido gana aunque el título nombre otra marca.
    assert (
        resolve_marca("Warrior", "Neumaticos DOUBLE COIN 175/65 R14") == "Warrior"
    )


def test_marcas_reales_nuevas() -> None:
    assert resolve_marca("Durable", "Durable DH05 205/55R16") == "Durable"
    assert resolve_marca(None, "Austone SP802 185/65R15") == "Austone"
    assert resolve_marca(None, "Roadwing RW567 215/60R17") == "Roadwing"
    assert resolve_marca("Formula", "Formula Energy 195/65R15") == "Formula"


def test_xbri_grafia() -> None:
    assert resolve_marca("XBRI", "XBRI Brutus") == "Xbri"
    assert canonicalize_brand("xbri") == "Xbri"
