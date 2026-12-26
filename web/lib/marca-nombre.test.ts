import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  displayMarcaModelo,
  displayMarcaNombre,
  displayModeloNombre,
  uniqueMarcasForFilter,
} from "./marca-nombre.ts";

describe("displayMarcaNombre / modelo", () => {
  it("normaliza XBRI a Xbri", () => {
    assert.equal(displayMarcaNombre("XBRI"), "Xbri");
    assert.equal(displayMarcaNombre("xbri"), "Xbri");
  });

  it("saca prefijo de marca duplicado del modelo", () => {
    assert.equal(displayModeloNombre("XBRI", "XBRI Premium"), "Premium");
    assert.equal(displayModeloNombre("xbri", "Xbri Fastway"), "Fastway");
    assert.equal(
      displayMarcaModelo("XBRI", "XBRI Premium"),
      "Xbri Premium"
    );
    assert.doesNotMatch(
      displayMarcaModelo("XBRI", "XBRI Premium"),
      /Xbri XBRI/i
    );
  });

  it("chip de modelo: si el modelo es solo la marca, normaliza (no XBRI crudo)", () => {
    assert.equal(displayModeloNombre("Xbri", "XBRI"), "");
    assert.equal(
      displayModeloNombre("Xbri", "XBRI") || displayMarcaNombre("XBRI"),
      "Xbri"
    );
  });
});

describe("uniqueMarcasForFilter", () => {
  it("deduplica XBRI / Xbri a una sola opción", () => {
    const out = uniqueMarcasForFilter(["Fate", "XBRI", "Xbri", "Fate", ""]);
    assert.deepEqual(
      out.map((m) => m.label),
      ["Fate", "Xbri"]
    );
    assert.deepEqual(
      out.map((m) => m.slug),
      ["fate", "xbri"]
    );
  });
});
