"""Tests unitarios de IndexNow (POST mockeado, lotes, selección)."""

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
    key = inn.DEFAULT_INDEXNOW_KEY
    payload = inn.build_payload(key, ["https://www.precioneumaticos.com.ar/medida/175-65-r14"])
    assert payload["host"] == "www.precioneumaticos.com.ar"
    assert payload["key"] == key
    assert payload["keyLocation"] == f"https://www.precioneumaticos.com.ar/{key}.txt"
    assert len(payload["urlList"]) == 1
    assert "?" not in payload["urlList"][0]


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
        inn.build_payload("a" * 32, ["https://www.precioneumaticos.com.ar/x"]),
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
        inn.build_payload("a" * 32, ["https://www.precioneumaticos.com.ar/x"]),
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
    stats = inn.submit_batches("a" * 32, urls, dry_run=True, post_fn=post_fn)
    assert calls == []
    assert stats["ok"] == 1
    assert stats["urls"] == 2
    out = capsys.readouterr().out
    assert "medida/175-65-r14" in out
    assert "marca/pirelli" in out


def test_submit_batches_ok_and_client_err() -> None:
    codes = iter([200, 403])

    def post_fn(payload: dict) -> tuple[int, str]:
        return next(codes), "x"

    urls = [f"https://www.precioneumaticos.com.ar/medida/{i}" for i in range(10_001)]
    # Forzar 2 lotes
    stats = inn.submit_batches(
        "a" * 32,
        urls,
        dry_run=False,
        post_fn=post_fn,
    )
    assert stats["batches"] == 2
    assert stats["ok"] == 1
    assert stats["client_err"] == 1


def test_submit_batches_retry_on_429(monkeypatch) -> None:  # noqa: ANN001
    monkeypatch.setattr(inn, "RETRY_BACKOFF_S", 0)
    seq = iter([429, 202])

    def post_fn(payload: dict) -> tuple[int, str]:
        return next(seq), ""

    stats = inn.submit_batches(
        "a" * 32,
        ["https://www.precioneumaticos.com.ar/medida/x"],
        dry_run=False,
        post_fn=post_fn,
    )
    assert stats["retry_ok"] == 1
    assert stats["failed"] == 0


def test_submit_batches_retry_then_fail(monkeypatch) -> None:  # noqa: ANN001
    monkeypatch.setattr(inn, "RETRY_BACKOFF_S", 0)
    seq = iter([503, 503])

    def post_fn(payload: dict) -> tuple[int, str]:
        return next(seq), "down"

    stats = inn.submit_batches(
        "a" * 32,
        ["https://www.precioneumaticos.com.ar/medida/x"],
        dry_run=False,
        post_fn=post_fn,
    )
    assert stats["failed"] == 1


def test_select_urls_changed_filters_indexable(tmp_path) -> None:  # noqa: ANN001
    # Fixtures locales: autos copy + vehicles
    content = tmp_path / "web" / "content"
    data = tmp_path / "web" / "data"
    content.mkdir(parents=True)
    data.mkdir(parents=True)
    (content / "autos.ts").write_text(
        'export const AUTOS_COPY: Record<string, SeoCopyEntry> = {\n'
        '  "ford-fiesta": {\n'
        '    slug: "ford-fiesta",\n'
        "  },\n"
        "};\n"
        "export function getAutoCopy() { return null }\n",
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

    conn = MagicMock()
    cur = MagicMock()
    conn.cursor.return_value.__enter__.return_value = cur

    # Orden de execute en select_urls_changed:
    # 1 indexable medidas, 2 indexable marcas, 3 changed sizes, 4 changed marcas
    cur.fetchall.side_effect = [
        [("175-65-r14",), ("185-65-r15",)],  # indexable medidas
        [("Pirelli", 5)],  # indexable marcas (≥3); Fate no entra
        [("175-65-r14",)],  # changed sizes
        [("Pirelli",), ("Fate",)],  # changed marcas
    ]

    urls = inn.select_urls_changed(conn, repo_root=tmp_path)
    assert "https://www.precioneumaticos.com.ar/medida/175-65-r14" in urls
    assert "https://www.precioneumaticos.com.ar/medida/185-65-r15" not in urls
    assert "https://www.precioneumaticos.com.ar/marca/pirelli" in urls
    assert "https://www.precioneumaticos.com.ar/marca/fate" not in urls
    assert "https://www.precioneumaticos.com.ar/auto/ford-fiesta" in urls
    assert "https://www.precioneumaticos.com.ar/auto/sin-copy" not in urls
    assert all("?" not in u for u in urls)


def test_select_urls_full(tmp_path) -> None:  # noqa: ANN001
    content = tmp_path / "web" / "content"
    content.mkdir(parents=True)
    (content / "autos.ts").write_text(
        'export const AUTOS_COPY = {\n  "vw-gol": {\n  },\n};\n',
        encoding="utf-8",
    )
    conn = MagicMock()
    cur = MagicMock()
    conn.cursor.return_value.__enter__.return_value = cur
    cur.fetchall.side_effect = [
        [("175-65-r14",)],
        [("Michelin", 10)],
    ]
    urls = inn.select_urls_full(conn, repo_root=tmp_path)
    assert urls == [
        "https://www.precioneumaticos.com.ar/auto/vw-gol",
        "https://www.precioneumaticos.com.ar/marca/michelin",
        "https://www.precioneumaticos.com.ar/medida/175-65-r14",
    ]


def test_load_indexable_auto_slugs_from_repo() -> None:
    slugs = inn.load_indexable_auto_slugs()
    assert "chevrolet-cobalt" in slugs
    assert len(slugs) >= 20
