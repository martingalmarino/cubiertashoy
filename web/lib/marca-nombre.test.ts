import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canonicalMarcaSlug,
  displayMarcaModelo,
  displayMarcaNombre,
  displayModeloNombre,
  isMarcaAliasSlug,
  marcaAliasRedirectTarget,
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

describe("canonicalMarcaSlug / alias → 301", () => {
  it("maxisport aliasa a fate; fate no es alias", () => {
    assert.equal(canonicalMarcaSlug("maxisport"), "fate");
    assert.equal(canonicalMarcaSlug("Maxisport"), "fate");
    assert.equal(isMarcaAliasSlug("maxisport"), true);
    assert.equal(canonicalMarcaSlug("fate"), "fate");
    assert.equal(isMarcaAliasSlug("fate"), false);
  });

  it("otros aliases de línea / vendor", () => {
    assert.equal(canonicalMarcaSlug("carrier"), "warrior");
    assert.equal(canonicalMarcaSlug("tango"), "fate");
    assert.equal(canonicalMarcaSlug("westlake"), "west-lake");
    assert.equal(canonicalMarcaSlug("conti"), "continental");
  });

  it("301 solo si el alias no tiene ofertas", () => {
    // Hoy /marca/maxisport tiene ofertas Norauto → se queda.
    assert.equal(marcaAliasRedirectTarget("maxisport", 15), null);
    // Sin ofertas / ausente del catálogo → 301 a fate.
    assert.equal(marcaAliasRedirectTarget("maxisport", 0), "fate");
    assert.equal(marcaAliasRedirectTarget("maxisport", undefined), "fate");
    assert.equal(marcaAliasRedirectTarget("maxisport", null), "fate");
    // Canónica nunca redirige.
    assert.equal(marcaAliasRedirectTarget("fate", 0), null);
    assert.equal(marcaAliasRedirectTarget("fate", 100), null);
  });
});
