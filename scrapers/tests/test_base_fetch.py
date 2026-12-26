"""Fetch: 403 → ConnectionError (reintento tenacity) y proxy opcional."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import patch

import pytest

from base import Scraper, scraper_proxy


class _Dummy(Scraper):
    store_slug = "dummy"
    base_url = "https://example.com"


def test_scraper_proxy_reads_secret(monkeypatch) -> None:
    monkeypatch.setenv("SCRAPER_HTTP_PROXY", "http://user:pass@proxy:8080")
    monkeypatch.delenv("HTTPS_PROXY", raising=False)
    monkeypatch.delenv("HTTP_PROXY", raising=False)
    assert scraper_proxy() == "http://user:pass@proxy:8080"


def test_scraper_proxy_empty(monkeypatch) -> None:
    monkeypatch.delenv("SCRAPER_HTTP_PROXY", raising=False)
    monkeypatch.delenv("HTTPS_PROXY", raising=False)
    monkeypatch.delenv("HTTP_PROXY", raising=False)
    assert scraper_proxy() is None


def test_fetch_403_raises_connection_error() -> None:
    scraper = _Dummy(dry_run=True)
    scraper._robots_checked = True
    scraper._robots = None
    fake = SimpleNamespace(status=403, body=b"forbidden", headers={})
    # __wrapped__ evita los 5 reintentos de tenacity en el unit test
    raw = scraper.fetch_response.__wrapped__  # type: ignore[attr-defined]

    with patch("base.Fetcher.get", return_value=fake):
        with pytest.raises(ConnectionError, match="403"):
            raw(scraper, "https://example.com/api")


def test_fetch_passes_proxy_kwarg(monkeypatch) -> None:
    scraper = _Dummy(dry_run=True)
    scraper._robots_checked = True
    scraper._robots = None
    monkeypatch.setenv("SCRAPER_HTTP_PROXY", "http://proxy:9999")
    seen: dict = {}

    def _get(url, **kwargs):
        seen.update(kwargs)
        return SimpleNamespace(status=200, body=b"[]", headers={})

    raw = scraper.fetch_response.__wrapped__  # type: ignore[attr-defined]
    with patch("base.Fetcher.get", side_effect=_get):
        raw(scraper, "https://example.com/x")
    assert seen.get("proxy") == "http://proxy:9999"
