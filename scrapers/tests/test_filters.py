"""Filtro de no-cubiertas (alineado con oferta-tire del front)."""

from __future__ import annotations

import pytest

from filters import is_tire_title


@pytest.mark.parametrize(
    "titulo",
    [
        "Neumático Fate 175/65 R14 AR-410 82T",
        "KIT 2 Neumáticos GT RADIAL FE2 175/65R14 82T",
        "Cubiertas XBRI 205/55/16",
    ],
)
def test_acepta_cubiertas(titulo: str) -> None:
    assert is_tire_title(titulo)


@pytest.mark.parametrize(
    "titulo",
    [
        "Cadenas para nieve 175/65 R14 universales",
        "Kit de cadenas 205/55 R16",
        "Juego de cadenas nieve y barro",
        "Inflador portátil digital",
        "Llanta de aleación 15 pulgadas",
        "LLANTA ALEACION 15 FORD ECOSPORT + 205/65R15 94T POWERCONTACT 2 CONTI",
        "CAMARA 900R20",
        "Banco neumático para mecánico",
    ],
)
def test_rechaza_accesorios(titulo: str) -> None:
    assert not is_tire_title(titulo)
