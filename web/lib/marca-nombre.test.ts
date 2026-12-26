import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  displayMarcaModelo,
  displayMarcaNombre,
  displayModeloNombre,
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
});
