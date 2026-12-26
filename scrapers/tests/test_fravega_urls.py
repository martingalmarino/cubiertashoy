"""URLs canónicas Frávega: /p/{slug}-{itemId}/."""

from __future__ import annotations

from unittest.mock import patch

import pytest

from fravega_urls import (
    fravega_pdp_url,
    parse_fravega_url,
    resolve_slugs_by_sku_codes,
)
from vtex import FravegaScraper
from base import OfferRow
from parser import parse_titulo


def test_fravega_pdp_url_format() -> None:
    url = fravega_pdp_url("neumatico-175-65-r14-82t-tango-tl", "990237487")
    assert url == (
        "https://www.fravega.com/p/neumatico-175-65-r14-82t-tango-tl-990237487/"
    )


def test_fravega_pdp_url_requires_parts() -> None:
    with pytest.raises(ValueError):
        fravega_pdp_url("", "1")
    with pytest.raises(ValueError):
        fravega_pdp_url("slug", "")


def test_parse_old_and_new_urls() -> None:
    old = parse_fravega_url(
        "https://www.fravega.com/neumatico-175-65-r14-82t-tango-tl-990461706/p"
    )
    assert old is not None
    assert old["trailing_id"] == "990461706"
    assert old["slug_guess"] == "neumatico-175-65-r14-82t-tango-tl"

    soft = parse_fravega_url(
        "https://www.fravega.com/p/neumatico-175-65-r14-82t-tango-tl-990461706/"
    )
    assert soft is not None
    assert soft["trailing_id"] == "990461706"

    good = parse_fravega_url(
        "https://www.fravega.com/p/neumatico-175-65-r14-82t-tango-tl-990237487/"
    )
    assert good is not None
    assert good["trailing_id"] == "990237487"


def test_resolve_slugs_batches(monkeypatch) -> None:
    calls: list[list[str]] = []

    def fake_http(url, data=None, timeout=25.0):
        codes = data["variables"]["c"]
        calls.append(list(codes))
        return {
            "data": {
                "skus": {
                    "results": [
                        {
                            "code": c,
                            "item": {"slug": f"slug-{c}", "title": f"T {c}"},
                        }
                        for c in codes
                    ]
                }
            }
        }

    monkeypatch.setattr("fravega_urls._http_json", fake_http)
    out = resolve_slugs_by_sku_codes(["1", "2", "1"], batch_size=10)
    assert out["1"]["slug"] == "slug-1"
    assert out["2"]["slug"] == "slug-2"
    assert calls == [["1", "2"]]


def test_fravega_scraper_rewrites_urls() -> None:
    scraper = FravegaScraper(dry_run=True)
    parsed = parse_titulo("Neumático 175/65 R14 82T TANGO TL")
    assert parsed
    offer = OfferRow(
        external_id="990461706",
        url="https://www.fravega.com/neumatico-175-65-r14-82t-tango-tl-990461706/p",
        marca="Fate",
        modelo="TANGO",
        titulo_original="Neumático 175/65 R14 82T TANGO TL",
        parsed=parsed,
        precio_efectivo=100000,
        precio_tarjeta=100000,
    )
    item_ids = {"990461706": "990237487"}
    with patch(
        "vtex.resolve_slugs_by_sku_codes",
        return_value={
            "990237487": {
                "slug": "neumatico-175-65-r14-82t-tango-tl",
                "title": "Neumático 175/65 R14 82T TANGO TL",
            }
        },
    ):
        errors = scraper._rewrite_pdp_urls([offer], item_ids)
    assert errors == 0
    assert offer.url == (
        "https://www.fravega.com/p/neumatico-175-65-r14-82t-tango-tl-990237487/"
    )
    # No debe quedar el productId VTEX al final
    assert not offer.url.rstrip("/").endswith("990461706")
