#!/usr/bin/env python3
"""
Health checks post-scrape.
Falla (exit 1) y alerta si:
  - una tienda devolvió 0 productos / estado error en la última corrida
  - productos de una tienda cayeron >50% vs la corrida anterior
Saltos de mediana >50% en 1 día:
  - hard si no hay tiendas nuevas recientes
  - soft (log/webhook, exit 0) si alguna tienda tuvo su primera
    corrida con productos>0 en las últimas NEW_STORE_WINDOW_HOURS
"""

from __future__ import annotations

import json
import logging
import os
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

sys.path.insert(0, str(Path(__file__).resolve().parent))

import psycopg

from base import database_url, load_env
from stores import ACTIVE_STORE_SLUGS

log = logging.getLogger("scrapers.health")

DROP_RATIO = 0.5
MEDIAN_CHANGE_RATIO = 0.5
# Primera corrida exitosa de una tienda en esta ventana → saltos de mediana
# se consideran "entrada de tienda nueva" (no fallan el job solos).
NEW_STORE_WINDOW_HOURS = 48


@dataclass
class Finding:
    code: str
    message: str
    # Si True, el finding alerta pero no hace fallar el exit code por sí solo.
    soft: bool = False


def _latest_runs(cur) -> list[tuple]:
    """Última y penúltima corrida ok/error por tienda."""
    cur.execute(
        """
        WITH ranked AS (
          SELECT
            sr.id,
            sr.store_id,
            s.slug,
            sr.productos,
            sr.estado,
            sr.started_at,
            ROW_NUMBER() OVER (
              PARTITION BY sr.store_id ORDER BY sr.started_at DESC, sr.id DESC
            ) AS rn
          FROM scrape_runs sr
          JOIN stores s ON s.id = sr.store_id
          WHERE s.activo = TRUE
        )
        SELECT store_id, slug, id, productos, estado, started_at, rn
        FROM ranked
        WHERE rn <= 2
        ORDER BY slug, rn
        """
    )
    return cur.fetchall()


def _stores_with_recent_first_success(cur) -> list[str]:
    """Slugs cuya primera corrida con productos>0 fue en las últimas N horas."""
    cur.execute(
        """
        SELECT s.slug
        FROM stores s
        JOIN scrape_runs sr ON sr.store_id = s.id
        WHERE s.activo = TRUE
          AND sr.productos > 0
          AND sr.estado IN ('ok', 'error')
        GROUP BY s.slug
        HAVING MIN(sr.started_at) > NOW() - make_interval(hours => %s)
        """,
        (NEW_STORE_WINDOW_HOURS,),
    )
    return [r[0] for r in cur.fetchall()]


def check_store_runs(cur) -> list[Finding]:
    findings: list[Finding] = []
    rows = _latest_runs(cur)
    by_store: dict[str, list[tuple]] = {}
    for store_id, slug, run_id, productos, estado, started_at, rn in rows:
        by_store.setdefault(slug, []).append(
            (rn, productos, estado, run_id, started_at)
        )

    # Solo tiendas del cron (ACTIVE_STORE_SLUGS). ML no entra hasta tener OAuth.
    for slug in ACTIVE_STORE_SLUGS:
        runs = by_store.get(slug, [])
        if not runs:
            findings.append(
                Finding(
                    "no_runs",
                    f"[{slug}] sin scrape_runs — 0 productos implícito",
                )
            )
            continue
        latest = next(r for r in runs if r[0] == 1)
        _, productos, estado, run_id, _ = latest
        prev = next((r for r in runs if r[0] == 2), None)
        if productos == 0 or estado == "error":
            # Si había corrida buena previa, aclarar que la UI sigue con snapshots viejos.
            keep_note = ""
            if prev and prev[1] > 0:
                keep_note = (
                    f" (se conservan ~{prev[1]} del run #{prev[3]}; "
                    "save vacío no borra precios)"
                )
            findings.append(
                Finding(
                    "zero_products",
                    f"[{slug}] última corrida #{run_id} → {productos} productos "
                    f"(estado={estado}){keep_note}",
                )
            )
        if prev and prev[1] > 0:
            prev_n = prev[1]
            if productos < prev_n * (1 - DROP_RATIO):
                drop_pct = 100 * (1 - productos / prev_n)
                findings.append(
                    Finding(
                        "drop_50",
                        f"[{slug}] productos {prev_n} → {productos} (−{drop_pct:.0f}% vs corrida anterior)",
                    )
                )
    return findings


def check_median_swings(cur) -> list[Finding]:
    findings: list[Finding] = []
    new_stores = _stores_with_recent_first_success(cur)
    new_note = (
        f" (posible entrada de tienda nueva: {', '.join(new_stores)})"
        if new_stores
        else ""
    )
    soft = bool(new_stores)
    cur.execute(
        """
        WITH today AS (
          SELECT size_id, mediana
          FROM size_daily_stats
          WHERE dia = (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date
        ),
        yesterday AS (
          SELECT size_id, mediana
          FROM size_daily_stats
          WHERE dia = (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date - 1
        )
        SELECT
          s.slug,
          t.mediana AS mediana_hoy,
          y.mediana AS mediana_ayer
        FROM today t
        JOIN yesterday y ON y.size_id = t.size_id
        JOIN sizes s ON s.id = t.size_id
        WHERE y.mediana > 0
          AND abs(t.mediana - y.mediana)::float / y.mediana > %s
        ORDER BY s.slug
        """,
        (MEDIAN_CHANGE_RATIO,),
    )
    for slug, hoy, ayer in cur.fetchall():
        change = 100 * (hoy - ayer) / ayer
        code = "median_swing_new_store" if soft else "median_swing"
        findings.append(
            Finding(
                code,
                f"[{slug}] mediana ${ayer:,} → ${hoy:,} ({change:+.0f}% en 1 día)"
                f"{new_note}",
                soft=soft,
            )
        )
    return findings


def notify_webhook(findings: list[Finding]) -> None:
    url = os.environ.get("ALERT_WEBHOOK", "").strip()
    if not url or not findings:
        return
    body = {
        "text": "CubiertasHoy scrape health FAIL\n"
        + "\n".join(f"• {f.message}" for f in findings),
        "findings": [{"code": f.code, "message": f.message} for f in findings],
    }
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json", "User-Agent": "cubiertashoy-health/0.1"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            log.info("webhook status %s", getattr(resp, "status", "?"))
    except urllib.error.URLError as exc:
        log.warning("webhook falló: %s", exc)


def create_github_issue(findings: list[Finding]) -> None:
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    repo = os.environ.get("GITHUB_REPOSITORY", "").strip()
    if not token or not repo or not findings:
        return
    title = f"[scrape-health] {len(findings)} alerta(s) — {findings[0].code}"
    body = "## Health check falló\n\n" + "\n".join(
        f"- `{f.code}`: {f.message}" for f in findings
    )
    run_url = os.environ.get("GITHUB_SERVER_URL", "https://github.com")
    run_id = os.environ.get("GITHUB_RUN_ID")
    if run_id:
        body += f"\n\n[Ver workflow run]({run_url}/{repo}/actions/runs/{run_id})"
    payload = json.dumps(
        {"title": title[:200], "body": body, "labels": ["scrape-health"]}
    ).encode("utf-8")
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/issues",
        data=payload,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "cubiertashoy-health/0.1",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read().decode("utf-8")
            issue = json.loads(raw)
            log.info("issue creada: %s", issue.get("html_url"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        # Label puede no existir — reintentar sin labels
        if exc.code == 422 and "label" in detail.lower():
            payload2 = json.dumps({"title": title[:200], "body": body}).encode("utf-8")
            req2 = urllib.request.Request(
                f"https://api.github.com/repos/{repo}/issues",
                data=payload2,
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github+json",
                    "X-GitHub-Api-Version": "2022-11-28",
                    "User-Agent": "cubiertashoy-health/0.1",
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req2, timeout=20) as resp:
                    issue = json.loads(resp.read().decode("utf-8"))
                    log.info("issue creada (sin label): %s", issue.get("html_url"))
                    return
            except urllib.error.URLError as exc2:
                log.warning("issue falló (retry): %s", exc2)
                return
        log.warning("issue falló HTTP %s: %s", exc.code, detail[:300])
    except urllib.error.URLError as exc:
        log.warning("issue falló: %s", exc)


def run_checks() -> list[Finding]:
    load_env()
    findings: list[Finding] = []
    with psycopg.connect(database_url()) as conn:
        with conn.cursor() as cur:
            findings.extend(check_store_runs(cur))
            findings.extend(check_median_swings(cur))
    return findings


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    # Modo test: fuerza un finding para probar alertas
    if "--force-fail" in sys.argv:
        findings = [
            Finding(
                "forced",
                "[test] fallo forzado para probar webhook / issue",
            )
        ]
    else:
        findings = run_checks()

    if not findings:
        log.info("health OK")
        return 0

    hard = [f for f in findings if not f.soft]
    soft = [f for f in findings if f.soft]
    for f in findings:
        level = logging.WARNING if f.soft else logging.ERROR
        log.log(level, "%s: %s", f.code, f.message)
    notify_webhook(findings)
    # Issue solo si hay fallos duros (tienda en 0 / drop). Saltos por tienda
    # nueva se documentan en el webhook/log sin tumbar el job.
    if hard:
        create_github_issue(hard)
        return 1
    if soft:
        log.warning(
            "health: solo hallazgos soft (%s) — exit 0",
            len(soft),
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
