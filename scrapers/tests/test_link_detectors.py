"""Tests unitarios de detectores 404 / soft-404."""

from __future__ import annotations

from pathlib import Path

from link_detectors import (
    STATUS_BROKEN,
    STATUS_OK,
    STATUS_UNKNOWN,
    extract_fravega_sku_from_url,
    is_valid_offer_url,
    verdict_fravega_graphql,
    verdict_from_http,
)

FIXTURES = Path(__file__).parent / "fixtures" / "link_check_pages"


def _html(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


def test_is_valid_offer_url_fravega() -> None:
    assert is_valid_offer_url(
        "fravega", "https://www.fravega.com/p/slug-123/"
    )
    assert not is_valid_offer_url(
        "fravega", "https://www.fravega.com/slug-123/p"
    )
    assert is_valid_offer_url("norauto", "https://www.norauto.com.ar/foo/p")


def test_http_404_is_broken() -> None:
    v = verdict_from_http(
        store_slug="norauto",
        request_url="https://www.norauto.com.ar/x/p",
        http_code=404,
        final_url="https://www.norauto.com.ar/x/p",
        title="",
        body_sample="",
    )
    assert v.status == STATUS_BROKEN
    assert v.reason == "http_404"


def test_http_403_is_unknown() -> None:
    v = verdict_from_http(
        store_slug="naldo",
        request_url="https://www.naldo.com.ar/x",
        http_code=403,
        final_url="https://www.naldo.com.ar/x",
        title="",
        body_sample="",
    )
    assert v.status == STATUS_UNKNOWN


def test_http_429_and_5xx_unknown() -> None:
    for code in (429, 500, 502, 503):
        v = verdict_from_http(
            store_slug="neumater",
            request_url="https://example.com/a",
            http_code=code,
            final_url="https://example.com/a",
            title="",
            body_sample="",
        )
        assert v.status == STATUS_UNKNOWN, code


def test_network_error_unknown() -> None:
    v = verdict_from_http(
        store_slug="neumaflores",
        request_url="https://example.com/a",
        http_code=None,
        final_url="https://example.com/a",
        title="",
        body_sample="",
        network_error=True,
    )
    assert v.status == STATUS_UNKNOWN


def test_soft404_body_fixture() -> None:
    html = _html("soft404_fravega.html")
    v = verdict_from_http(
        store_slug="fravega",
        request_url="https://www.fravega.com/p/x-1/",
        http_code=200,
        final_url="https://www.fravega.com/p/x-1/",
        title="Frávega: Electrodomésticos, Tecnología y Artículos para el hogar",
        body_sample=html,
    )
    assert v.status == STATUS_BROKEN
    assert "soft_404" in v.reason


def test_soft404_generic_fixture() -> None:
    html = _html("soft404_generic.html")
    v = verdict_from_http(
        store_slug="neumaflores",
        request_url="https://www.neumaflores.com.ar/producto/abc",
        http_code=200,
        final_url="https://www.neumaflores.com.ar/producto/abc",
        title="Producto no encontrado - Neumaflores",
        body_sample=html,
    )
    assert v.status == STATUS_BROKEN


def test_ok_norauto_fixture() -> None:
    html = _html("ok_norauto.html")
    v = verdict_from_http(
        store_slug="norauto",
        request_url="https://www.norauto.com.ar/neumatico/p",
        http_code=200,
        final_url="https://www.norauto.com.ar/neumatico/p",
        title="Neumático 175/65 R14 Fate AR-37 | Norauto",
        body_sample=html,
    )
    assert v.status == STATUS_OK


def test_redirect_to_home_is_soft404() -> None:
    v = verdict_from_http(
        store_slug="360-neumaticos",
        request_url="https://www.360neumaticos.com.ar/producto/abc",
        http_code=200,
        final_url="https://www.360neumaticos.com.ar/",
        title="360 Neumaticos",
        body_sample="<html></html>",
    )
    assert v.status == STATUS_BROKEN
    assert v.reason == "soft_404_generic_page"


def test_redirect_loop_broken() -> None:
    v = verdict_from_http(
        store_slug="naldo",
        request_url="https://www.naldo.com.ar/x",
        http_code=302,
        final_url="https://www.naldo.com.ar/x",
        title="",
        body_sample="",
        redirect_count=6,
    )
    assert v.status == STATUS_BROKEN
    assert v.reason == "redirect_loop"


def test_fravega_graphql_ok_and_missing() -> None:
    ok = verdict_fravega_graphql(
        request_url="https://www.fravega.com/p/a-1/",
        sku_code="1",
        sku_found=True,
    )
    assert ok.status == STATUS_OK
    miss = verdict_fravega_graphql(
        request_url="https://www.fravega.com/p/a-1/",
        sku_code="1",
        sku_found=False,
    )
    assert miss.status == STATUS_BROKEN
    err = verdict_fravega_graphql(
        request_url="https://www.fravega.com/p/a-1/",
        sku_code="1",
        sku_found=None,
        api_error=True,
    )
    assert err.status == STATUS_UNKNOWN


def test_extract_fravega_sku() -> None:
    assert (
        extract_fravega_sku_from_url(
            "https://www.fravega.com/p/neumatico-x-990237487/"
        )
        == "990237487"
    )
    assert (
        extract_fravega_sku_from_url(
            "https://www.fravega.com/neumatico-x-990461706/p"
        )
        == "990461706"
    )
