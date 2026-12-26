"""Tests del mapa central de marcas (placeholder / título / tienda)."""

from __future__ import annotations

import pytest

from marcas import (
    canonicalize_brand,
    is_placeholder_brand,
    match_brand_in_title,
    resolve_marca,
)


@pytest.mark.parametrize(
    "hint,titulo,esperado",
    [
        ("Carrier", "Neumaticos WARRIOR 175/65 R14 82T", "Warrior"),
        ("Laufer", "Laufenn LW31 205/55 R16 91H", "Laufenn"),
        ("Rango", "KIT 2 Neumáticos 175/70 R14 84T TANGO TL FATE", "Fate"),
        ("Nakan", "Nankang SP-9 225/45 R17 94W", "Nankang"),
        # Generico es placeholder: Sonix sale del título, no de un alias.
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


def test_titulo_corrige_brand_tienda_equivocado() -> None:
    """Si el título nombra otra marca y no menciona la de la tienda, gana el título."""
    # Frávega: brand Yokohama mal cargado, título Fate.
    assert (
        resolve_marca(
            "Yokohama",
            "Neumatico Fate Prestiva 165/70 R13 79t Tl Indice Velocidad T",
        )
        == "Fate"
    )
    # Frávega: Generico placeholder → Sailun del título (no Sonix por alias).
    assert (
        resolve_marca(
            "Generico",
            "195/55 R15 SAILUN ATREZZO ELITE 85V",
        )
        == "Sailun"
    )
    assert is_placeholder_brand("Generico")
    assert is_placeholder_brand("Genérico")
    assert canonicalize_brand("Generico") is None
    # Neumater: brand GOODYEAR + kit Kelly en el título.
    assert (
        resolve_marca(
            "GOODYEAR",
            "Kit De 4 Neumáticos Kelly Edge Sport P 195/50r16 84 V",
        )
        == "Kelly"
    )
    # Dry-run: más casos revertidos por brand de tienda equivocado.
    assert resolve_marca("Pirelli", "185/60 R14 82H Formula Energy") == "Formula"
    assert (
        resolve_marca("Kumho", "195/50 R15 MICHELIN PILOT SPORT 3 82V")
        == "Michelin"
    )


def test_tienda_manda_si_titulo_nombra_su_marca() -> None:
    """Si el título también nombra la marca de la tienda, manda la tienda."""
    assert (
        resolve_marca(
            "Warrior",
            "Neumaticos WARRIOR 175/65R14 /DOUBLE COIN",
        )
        == "Warrior"
    )
    # Brand tienda sin mención en título y sin otra marca conocida → tienda.
    assert resolve_marca("Warrior", "Cubierta 175/65 R14 82T") == "Warrior"


def test_calzetta_durable_xbri() -> None:
    """Calzetta: brand XBRI + título Durable (sin XBRI) → Durable."""
    assert resolve_marca("XBRI", "Durable DH05 205/55R16") == "Durable"
    assert resolve_marca("Durable", "Durable DH05 205/55R16 XBRI") == "Durable"
    # Si el título nombra XBRI, manda la tienda.
    assert resolve_marca("XBRI", "XBRI Durable AT 205/55R16") == "Xbri"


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


def test_marcas_reales_nuevas() -> None:
    assert resolve_marca("Durable", "Durable DH05 205/55R16") == "Durable"
    assert resolve_marca(None, "Austone SP802 185/65R15") == "Austone"
    assert resolve_marca(None, "Roadwing RW567 215/60R17") == "Roadwing"
    assert resolve_marca("Formula", "Formula Energy 195/65R15") == "Formula"


def test_xbri_grafia() -> None:
    assert resolve_marca("XBRI", "XBRI Brutus") == "Xbri"
    assert canonicalize_brand("xbri") == "Xbri"
