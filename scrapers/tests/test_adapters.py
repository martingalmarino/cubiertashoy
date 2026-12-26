"""Tests de adapters Frávega / Neumater / Calzetta con fixtures de API."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from vtex import _offer_from_product as vtex_offer
from woo import _money, _offer_from_product as woo_offer

FIXTURES = Path(__file__).parent / "fixtures"

SEED_SIZES = [
    {"slug": "175-65-r14", "ancho": 175, "perfil": 65, "rodado": 14},
    {"slug": "175-70-r14", "ancho": 175, "perfil": 70, "rodado": 14},
    {"slug": "185-65-r15", "ancho": 185, "perfil": 65, "rodado": 15},
    {"slug": "195-55-r15", "ancho": 195, "perfil": 55, "rodado": 15},
    {"slug": "205-55-r16", "ancho": 205, "perfil": 55, "rodado": 16},
]


def _load(name: str) -> list[dict]:
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


def test_fravega_fixture_parses_tires_and_kits() -> None:
    products = _load("fravega_products.json")
    offers = [
        o
        for p in products
        if (o := vtex_offer(p, base_url="https://www.fravega.com", sizes=SEED_SIZES))
    ]
    assert len(offers) >= 2
    # Cadenas y sin precio quedan fuera
    assert all("cadena" not in o.titulo_original.lower() for o in offers)
    assert all(o.precio_efectivo > 0 for o in offers)

    kits = [o for o in offers if o.parsed.unidades_por_paquete > 1]
    assert kits, "esperábamos al menos un kit en el fixture"
    kit = kits[0]
    # Precio ya normalizado a unidad
    assert kit.precio_efectivo < 120_000

    # Fixtures documentan la PDP canónica (/p/{slug}-{itemId}/).
    for p in products:
        canon = p.get("canonicalPdp")
        if not canon:
            continue
        item_id = str((p.get("items") or [{}])[0].get("itemId") or "")
        assert item_id and canon.endswith(f"-{item_id}/")
        assert "/p/" in canon
        # La API VTEX sigue devolviendo /{linkText}/p (productId), no la canónica.
        assert (p.get("link") or "").endswith("/p")


def test_fravega_excludes_accessories() -> None:
    products = _load("fravega_products.json")
    cadenas = [p for p in products if "cadena" in (p.get("productName") or "").lower()]
    assert cadenas
    for p in cadenas:
        assert (
            vtex_offer(p, base_url="https://www.fravega.com", sizes=SEED_SIZES) is None
        )


def test_neumater_fixture_uses_brands_and_kits() -> None:
    products = _load("neumater_products.json")
    offers = [o for p in products if (o := woo_offer(p, SEED_SIZES))]
    assert len(offers) >= 2
    marcas = {o.marca for o in offers}
    assert marcas & {"Wanli", "GT Radial"}
    kits = [o for o in offers if o.parsed.unidades_por_paquete == 2]
    assert kits
    assert all(o.precio_efectivo > 0 for o in offers)
    assert "65R14" not in marcas


def test_neumater_excludes_inflador_and_zero_price() -> None:
    products = _load("neumater_products.json")
    for p in products:
        name = (p.get("name") or "").lower()
        price = (p.get("prices") or {}).get("price")
        if "inflador" in name or price in ("0", 0, ""):
            assert woo_offer(p, SEED_SIZES) is None


def test_calzetta_fixture_kit_unit_price() -> None:
    products = _load("calzetta_products.json")
    offers = [o for p in products if (o := woo_offer(p, SEED_SIZES))]
    # Continental + kit Michelin + Fate; sin cadenas ni sin precio
    assert len(offers) == 3
    kit = next(o for o in offers if o.parsed.unidades_por_paquete == 4)
    # 480000 / 4 = 120000
    assert kit.precio_efectivo == 120_000
    assert kit.marca == "Michelin"
    marcas = {o.marca for o in offers}
    assert marcas == {"Continental", "Michelin", "Fate"}
    assert all("cadena" not in o.titulo_original.lower() for o in offers)


@pytest.mark.parametrize(
    "fixture,parser",
    [
        ("fravega_products.json", "vtex"),
        ("neumater_products.json", "woo"),
        ("calzetta_products.json", "woo"),
    ],
)
def test_fixtures_are_non_empty(fixture: str, parser: str) -> None:
    data = _load(fixture)
    assert isinstance(data, list) and len(data) >= 3
    assert parser in {"vtex", "woo"}


def test_woo_money_respects_zero_minor_unit() -> None:
    """ARS enteros (minor=0) no deben dividirse por 100."""
    prices = {
        "price": "175000",
        "regular_price": "175000",
        "currency_minor_unit": 0,
    }
    assert _money(prices, "price") == 175_000
    cents = {"price": "175000", "currency_minor_unit": 2}
    assert _money(cents, "price") == 1_750
