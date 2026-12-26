import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatARS } from "./format.ts";
import { autoH1, autoTitle } from "./auto-seo.ts";

describe("autoTitle", () => {
  it("Gol Trend sin sufijo ni marca del auto, ≤60", () => {
    const desdeLabel = formatARS(85_000);
    const t = autoTitle({
      slug: "volkswagen-gol-trend",
      modelo: "Gol Trend",
      medidaLabel: "175/70 R14",
      desdeLabel,
    });
    assert.equal(
      t,
      `Cubiertas para Gol Trend 175/70 R14: precios desde ${desdeLabel}`
    );
    assert.ok(t.length <= 60, `largo ${t.length}: ${t}`);
    assert.equal(t.includes("Precio Neumáticos"), false);
    assert.equal(t.includes("Volkswagen"), false);
  });

  it("Peugeot 208 excepción", () => {
    const desdeLabel = formatARS(95_000);
    const t = autoTitle({
      slug: "peugeot-208",
      modelo: "208",
      medidaLabel: "195/55 R16",
      desdeLabel,
    });
    assert.equal(
      t,
      `Cubiertas Peugeot 208 195/55 R16: desde ${desdeLabel}`
    );
    assert.ok(t.length <= 60);
  });

  it("saca 'precios ' si pasa de 60 (7 cifras)", () => {
    const desdeLabel = formatARS(1_234_567);
    const t = autoTitle({
      slug: "volkswagen-gol-trend",
      modelo: "Gol Trend",
      medidaLabel: "175/70 R14",
      desdeLabel,
    });
    assert.equal(
      t,
      `Cubiertas para Gol Trend 175/70 R14: desde ${desdeLabel}`
    );
    assert.ok(t.length <= 60, `largo ${t.length}: ${t}`);
    assert.equal(t.includes("precios"), false);
  });
});

describe("autoH1", () => {
  it("incluye marca y medida, sin precio", () => {
    assert.equal(
      autoH1("Volkswagen Gol Trend", "175/70 R14"),
      "Cubiertas para Volkswagen Gol Trend: medida 175/70 R14"
    );
  });

  it("Citroën con diéresis", () => {
    assert.equal(
      autoH1("Citroën Berlingo", "175/65 R14"),
      "Cubiertas para Citroën Berlingo: medida 175/65 R14"
    );
  });
});
