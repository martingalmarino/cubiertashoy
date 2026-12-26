"""Tests unitarios de IndexNow (POST mockeado, sitemap, estado)."""

from __future__ import annotations

import io
import json
from typing import Any
from unittest.mock import MagicMock
from urllib.error import HTTPError

import indexnow as inn


class _FakeResp:
    def __init__(self, status: int, body: bytes = b"") -> None:
        self.status = status
        self._body = body

    def read(self) -> bytes:
        return self._body

    def __enter__(self) -> "_FakeResp":
        return self

    def __exit__(self, *args: Any) -> None:
        return None


def test_build_payload_and_key_location() -> None:
    key = inn.INDEXNOW_KEY
    payload = inn.build_payload(key, ["https://www.precioneumaticos.com.ar/medida/175-65-r14"])
    assert payload["host"] == "www.precioneumaticos.com.ar"
    assert payload["key"] == key
    assert payload["keyLocation"] == f"https://www.precioneumaticos.com.ar/{key}.txt"
    assert len(payload["urlList"]) == 1
    assert "?" not in payload["urlList"][0]


def test_resolve_key_ignores_mismatch(monkeypatch, caplog) -> None:  # noqa: ANN001
    monkeypatch.setenv("INDEXNOW_KEY", "deadbeef" * 4)
    with caplog.at_level("WARNING"):
        assert inn.resolve_indexnow_key() == inn.INDEXNOW_KEY
    assert any("no coincide" in r.message for r in caplog.records)


def test_resolve_key_same_env_ok(monkeypatch) -> None:  # noqa: ANN001
    monkeypatch.setenv("INDEXNOW_KEY", inn.INDEXNOW_KEY)
    assert inn.resolve_indexnow_key() == inn.INDEXNOW_KEY


def test_is_valid_sitemap_url() -> None:
    assert inn.is_valid_sitemap_url(
        "https://www.precioneumaticos.com.ar/medida/175-65-r14"
    )
    assert not inn.is_valid_sitemap_url(
        "http://www.precioneumaticos.com.ar/medida/x"
    )
    assert not inn.is_valid_sitemap_url(
        "https://precioneumaticos.com.ar/medida/x"
    )
    assert not inn.is_valid_sitemap_url(
        "https://www.precioneumaticos.com.ar/medida/x?utm=1"
    )


def test_fetch_sitemap_urls_urlset() -> None:
    xml = """<?xml version="1.0"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://www.precioneumaticos.com.ar/medida/175-65-r14</loc></url>
      <url><loc>https://www.precioneumaticos.com.ar/marca/pirelli</loc></url>
      <url><loc>https://evil.example/x</loc></url>
      <url><loc>https://www.precioneumaticos.com.ar/auto/x?q=1</loc></url>
    </urlset>
    """
    urls = inn.fetch_sitemap_urls(fetch_fn=lambda _u: xml)
    assert urls == [
        "https://www.precioneumaticos.com.ar/marca/pirelli",
        "https://www.precioneumaticos.com.ar/medida/175-65-r14",
    ]


def test_fetch_sitemap_urls_index() -> None:
    index_xml = """<?xml version="1.0"?>
    <sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <sitemap><loc>https://www.precioneumaticos.com.ar/sitemap/0.xml</loc></sitemap>
      <sitemap><loc>https://www.precioneumaticos.com.ar/sitemap/1.xml</loc></sitemap>
    </sitemapindex>
    """
    child0 = """<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://www.precioneumaticos.com.ar/a</loc></url>
    </urlset>"""
    child1 = """<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://www.precioneumaticos.com.ar/b</loc></url>
    </urlset>"""

    def fetch(url: str) -> str:
        if url.endswith("sitemap.xml") or url == inn.SITEMAP_URL:
            return index_xml
        if url.endswith("/0.xml"):
            return child0
        if url.endswith("/1.xml"):
            return child1
        raise AssertionError(url)

    urls = inn.fetch_sitemap_urls(fetch_fn=fetch)
    assert urls == [
        "https://www.precioneumaticos.com.ar/a",
        "https://www.precioneumaticos.com.ar/b",
    ]


def test_select_urls_full_equals_sitemap() -> None:
    sm = [
        "https://www.precioneumaticos.com.ar/",
        "https://www.precioneumaticos.com.ar/medida/175-65-r14",
        "https://www.precioneumaticos.com.ar/medida/175-65-r14/pirelli",
        "https://www.precioneumaticos.com.ar/marca/pirelli",
        "https://www.precioneumaticos.com.ar/auto/ford-fiesta",
        "https://www.precioneumaticos.com.ar/guias",
    ]
    assert inn.select_urls_full(sitemap_urls=sm) == sm


def test_select_urls_full_empty_sitemap_sends_nothing() -> None:
    assert inn.select_urls_full(fetch_sitemap=lambda: []) == []


def test_chunked_batches() -> None:
    urls = [f"https://example.com/{i}" for i in range(25)]
    batches = list(inn.chunked(urls, 10))
    assert len(batches) == 3
    assert len(batches[0]) == 10
    assert len(batches[-1]) == 5


def test_post_indexnow_ok() -> None:
    def opener(req, timeout=30.0):  # noqa: ANN001
        assert req.full_url == inn.INDEXNOW_ENDPOINT
        assert req.get_method() == "POST"
        body = json.loads(req.data.decode("utf-8"))
        assert body["host"] == inn.HOST
        return _FakeResp(202, b"")

    code, _ = inn.post_indexnow(
        inn.build_payload(inn.INDEXNOW_KEY, ["https://www.precioneumaticos.com.ar/x"]),
        opener=opener,
    )
    assert code == 202


def test_post_indexnow_http_error() -> None:
    def opener(req, timeout=30.0):  # noqa: ANN001
        raise HTTPError(
            req.full_url,
            422,
            "Unprocessable",
            hdrs=None,  # type: ignore[arg-type]
            fp=io.BytesIO(b'{"error":"bad"}'),
        )

    code, body = inn.post_indexnow(
        inn.build_payload(inn.INDEXNOW_KEY, ["https://www.precioneumaticos.com.ar/x"]),
        opener=opener,
    )
    assert code == 422
    assert "bad" in body


def test_submit_batches_dry_run_no_post(capsys) -> None:  # noqa: ANN001
    calls: list[dict] = []

    def post_fn(payload: dict) -> tuple[int, str]:
        calls.append(payload)
        return 200, ""

    urls = [
        "https://www.precioneumaticos.com.ar/medida/175-65-r14",
        "https://www.precioneumaticos.com.ar/marca/pirelli",
    ]
    stats = inn.submit_batches(inn.INDEXNOW_KEY, urls, dry_run=True, post_fn=post_fn)
    assert calls == []
    assert stats["ok"] == 1
    assert stats["all_ok"] is True
    out = capsys.readouterr().out
    assert "medida/175-65-r14" in out


def test_submit_batches_ok_and_client_err() -> None:
    codes = iter([200, 403])

    def post_fn(payload: dict) -> tuple[int, str]:
        return next(codes), "x"

    urls = [f"https://www.precioneumaticos.com.ar/medida/{i}" for i in range(10_001)]
    stats = inn.submit_batches(
        inn.INDEXNOW_KEY,
        urls,
        dry_run=False,
        post_fn=post_fn,
    )
    assert stats["batches"] == 2
    assert stats["ok"] == 1
    assert stats["client_err"] == 1
    assert stats["all_ok"] is False


def test_submit_batches_retry_on_429(monkeypatch) -> None:  # noqa: ANN001
    monkeypatch.setattr(inn, "RETRY_BACKOFF_S", 0)
    seq = iter([429, 202])

    def post_fn(payload: dict) -> tuple[int, str]:
        return next(seq), ""

    stats = inn.submit_batches(
        inn.INDEXNOW_KEY,
        ["https://www.precioneumaticos.com.ar/medida/x"],
        dry_run=False,
        post_fn=post_fn,
    )
    assert stats["retry_ok"] == 1
    assert stats["all_ok"] is True


def test_build_changed_candidates_filters_sitemap_and_medida_marca(
    tmp_path,
) -> None:  # noqa: ANN001
    content = tmp_path / "web" / "content"
    data = tmp_path / "web" / "data"
    content.mkdir(parents=True)
    data.mkdir(parents=True)
    (content / "autos.ts").write_text(
        'export const AUTOS_COPY = {\n  "ford-fiesta": {\n  },\n};\n',
        encoding="utf-8",
    )
    (data / "vehicles.json").write_text(
        json.dumps(
            {
                "vehicles": [
                    {
                        "slug": "ford-fiesta",
                        "sizes": [{"medidaSlug": "175-65-r14"}],
                    },
                    {
                        "slug": "sin-copy",
                        "sizes": [{"medidaSlug": "175-65-r14"}],
                    },
                ]
            }
        ),
        encoding="utf-8",
    )

    sitemap = [
        "https://www.precioneumaticos.com.ar/medida/175-65-r14",
        "https://www.precioneumaticos.com.ar/medida/175-65-r14/pirelli",
        "https://www.precioneumaticos.com.ar/medida/175-65-r14/fate",
        "https://www.precioneumaticos.com.ar/marca/pirelli",
        "https://www.precioneumaticos.com.ar/auto/ford-fiesta",
        # no indexable / no en sitemap de candidatos inventados:
        "https://www.precioneumaticos.com.ar/guias",
    ]
    changed = [inn.ChangedSize(1, "175-65-r14", 100000)]
    urls = inn.build_changed_candidates(
        changed,
        {"Pirelli", "Fate"},
        sitemap,
        repo_root=tmp_path,
    )
    assert "https://www.precioneumaticos.com.ar/medida/175-65-r14" in urls
    assert "https://www.precioneumaticos.com.ar/medida/175-65-r14/pirelli" in urls
    assert "https://www.precioneumaticos.com.ar/medida/175-65-r14/fate" in urls
    assert "https://www.precioneumaticos.com.ar/marca/pirelli" in urls
    assert "https://www.precioneumaticos.com.ar/auto/ford-fiesta" in urls
    assert "https://www.precioneumaticos.com.ar/auto/sin-copy" not in urls
    assert "https://www.precioneumaticos.com.ar/guias" not in urls
    # marca fate candidata pero solo si está en sitemap como /marca/fate — no está
    assert "https://www.precioneumaticos.com.ar/marca/fate" not in urls


def test_select_urls_changed_empty_sitemap(monkeypatch) -> None:  # noqa: ANN001
    conn = MagicMock()
    urls, changed = inn.select_urls_changed(conn, fetch_sitemap=lambda: [])
    assert urls == []
    assert changed == []


def test_select_urls_changed_uses_db_and_sitemap(tmp_path) -> None:  # noqa: ANN001
    content = tmp_path / "web" / "content"
    data = tmp_path / "web" / "data"
    content.mkdir(parents=True)
    data.mkdir(parents=True)
    (content / "autos.ts").write_text(
        'export const AUTOS_COPY = {\n  "ford-fiesta": {\n  },\n};\n',
        encoding="utf-8",
    )
    (data / "vehicles.json").write_text(
        json.dumps(
            {
                "vehicles": [
                    {
                        "slug": "ford-fiesta",
                        "sizes": [{"medidaSlug": "175-65-r14"}],
                    }
                ]
            }
        ),
        encoding="utf-8",
    )

    sitemap = [
        "https://www.precioneumaticos.com.ar/medida/175-65-r14",
        "https://www.precioneumaticos.com.ar/medida/175-65-r14/pirelli",
        "https://www.precioneumaticos.com.ar/marca/pirelli",
        "https://www.precioneumaticos.com.ar/auto/ford-fiesta",
        "https://www.precioneumaticos.com.ar/medida/185-65-r15",  # no changed
    ]

    conn = MagicMock()
    cur = MagicMock()
    conn.cursor.return_value.__enter__.return_value = cur
    # indexnow_state_exists → to_regclass; then CHANGED_VS_STATE; then marcas
    cur.fetchone.return_value = ("indexnow_state",)
    cur.fetchall.side_effect = [
        [(1, "175-65-r14", 99000)],  # changed sizes
        [("Pirelli",)],  # marcas
    ]

    urls, changed = inn.select_urls_changed(
        conn,
        sitemap_urls=sitemap,
        repo_root=tmp_path,
    )
    assert len(changed) == 1
    assert changed[0].slug == "175-65-r14"
    assert "https://www.precioneumaticos.com.ar/medida/175-65-r14" in urls
    assert "https://www.precioneumaticos.com.ar/medida/175-65-r14/pirelli" in urls
    assert "https://www.precioneumaticos.com.ar/medida/185-65-r15" not in urls
    assert "https://www.precioneumaticos.com.ar/auto/ford-fiesta" in urls


def test_upsert_state_only_on_success_path(monkeypatch) -> None:  # noqa: ANN001
    """all_ok True + 200/202 path llama upsert; error no."""
    conn = MagicMock()
    cur = MagicMock()
    conn.cursor.return_value.__enter__.return_value = cur
    cur.fetchone.return_value = ("indexnow_state",)

    rows = [inn.ChangedSize(7, "175-65-r14", 123)]
    inn.upsert_indexnow_state(conn, rows)
    assert cur.execute.call_count == 2  # exists check + upsert
    conn.commit.assert_called_once()


def test_upsert_skipped_when_table_missing() -> None:
    conn = MagicMock()
    cur = MagicMock()
    conn.cursor.return_value.__enter__.return_value = cur
    cur.fetchone.return_value = (None,)
    inn.upsert_indexnow_state(conn, [inn.ChangedSize(1, "x", 1)])
    # solo el SELECT to_regclass; sin INSERT
    assert cur.execute.call_count == 1
    conn.commit.assert_not_called()


def test_fetch_changed_sizes_fallback_prev_day(caplog) -> None:  # noqa: ANN001
    conn = MagicMock()
    cur = MagicMock()
    conn.cursor.return_value.__enter__.return_value = cur
    cur.fetchone.return_value = (None,)  # no table
    cur.fetchall.return_value = [(2, "185-65-r15", 50)]
    with caplog.at_level("WARNING"):
        rows = inn.fetch_changed_sizes(conn)
    assert rows[0].slug == "185-65-r15"
    assert any("ausente" in r.message for r in caplog.records)
    # segunda execute = CHANGED_VS_PREV_DAY_SQL
    assert "dia < hoy.d" in cur.execute.call_args_list[-1].args[0]
