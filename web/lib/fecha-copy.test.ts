import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fechaActualizacionCopy, mesInformeLabel } from "./fecha-copy.ts";

describe("fechaActualizacionCopy", () => {
  it("devuelve fecha absoluta en español, no relativa", () => {
    const s = fechaActualizacionCopy(new Date("2026-12-25T18:00:00.000Z"));
    assert.ok(s);
    assert.match(s!, /de diciembre de 2026/);
    assert.doesNotMatch(s!, /hace/);
    assert.doesNotMatch(s!, /\dh\b/);
  });

  it("rechaza Date inválida", () => {
    assert.equal(fechaActualizacionCopy(new Date("nope")), null);
    assert.equal(fechaActualizacionCopy(null), null);
  });
});

describe("mesInformeLabel", () => {
  it("formatea mes y año", () => {
    assert.equal(
      mesInformeLabel(new Date("2026-12-15T12:00:00.000Z")),
      "diciembre de 2026"
    );
  });
});
