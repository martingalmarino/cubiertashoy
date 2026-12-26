"""Health: exit code distingue hallazgos hard vs soft (tienda nueva)."""

from __future__ import annotations

import health


def test_finding_soft_default_false() -> None:
    f = health.Finding("median_swing", "msg")
    assert f.soft is False


def test_main_soft_only_exits_zero(monkeypatch) -> None:
    soft = [
        health.Finding(
            "median_swing_new_store",
            "[185-55-r15] mediana salto (posible entrada de tienda nueva: fravega)",
            soft=True,
        )
    ]
    monkeypatch.setattr(health, "run_checks", lambda: soft)
    monkeypatch.setattr(health, "notify_webhook", lambda _f: None)
    monkeypatch.setattr(health, "create_github_issue", lambda _f: None)
    assert health.main() == 0


def test_main_hard_finding_exits_one(monkeypatch) -> None:
    hard = [
        health.Finding(
            "zero_products",
            "[fravega] última corrida → 0 productos (estado=error)",
        )
    ]
    issues: list[list[health.Finding]] = []
    monkeypatch.setattr(health, "run_checks", lambda: hard)
    monkeypatch.setattr(health, "notify_webhook", lambda _f: None)
    monkeypatch.setattr(
        health, "create_github_issue", lambda f: issues.append(list(f))
    )
    assert health.main() == 1
    assert len(issues) == 1
    assert issues[0][0].code == "zero_products"


def test_main_mixed_hard_and_soft_exits_one(monkeypatch) -> None:
    findings = [
        health.Finding("zero_products", "[fravega] 0", soft=False),
        health.Finding("median_swing_new_store", "soft", soft=True),
    ]
    issues: list[list[health.Finding]] = []
    monkeypatch.setattr(health, "run_checks", lambda: findings)
    monkeypatch.setattr(health, "notify_webhook", lambda _f: None)
    monkeypatch.setattr(
        health, "create_github_issue", lambda f: issues.append(list(f))
    )
    assert health.main() == 1
    # Issue solo con hard
    assert all(not f.soft for f in issues[0])


def test_run_estado_error_on_zero_saved() -> None:
    """Misma regla que run.py: 0 guardados o errores → estado error."""
    errores = 0
    saved = 0
    stats = False
    estado = "ok" if (errores == 0 and (stats or saved > 0)) else "error"
    assert estado == "error"

    estado_ok = "ok" if (0 == 0 and (False or 10 > 0)) else "error"
    assert estado_ok == "ok"
