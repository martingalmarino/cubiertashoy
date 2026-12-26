import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatARS } from "./format.ts";
import { autoDescription, autoH1, autoTitle } from "./auto-seo.ts";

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

  it("Corsa Classic incluye Corsa en el title", () => {
    const desdeLabel = formatARS(85_500);
    const t = autoTitle({
      slug: "chevrolet-corsa-classic",
      modelo: "Corsa Classic",
      medidaLabel: "175/65 R14",
      desdeLabel,
    });
    assert.match(t, /Corsa y Corsa Classic/);
    assert.match(t, /175\/65 R14/);
    assert.ok(t.length <= 60, `largo ${t.length}: ${t}`);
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

  it("Corsa Classic suma Corsa al H1", () => {
    assert.equal(
      autoH1("Chevrolet Corsa Classic", "175/65 R14", "chevrolet-corsa-classic"),
      "Cubiertas para Chevrolet Corsa y Corsa Classic: medida 175/65 R14"
    );
  });
});

describe("autoDescription", () => {
  it("Cronos variante", () => {
    const d = autoDescription({
      slug: "fiat-cronos",
      label: "Fiat Cronos",
      medidaLabel: "185/65 R15",
      rodado: 15,
      desdeLabel: formatARS(107_200),
    });
    assert.match(d, /Cronos 1\.3/);
    assert.ok(d.length <= 160, `largo ${d.length}`);
  });

  it("Onix unificada", () => {
    const d = autoDescription({
      slug: "chevrolet-onix",
      label: "Chevrolet Onix",
      medidaLabel: "185/70 R14",
      rodado: 14,
      desdeLabel: formatARS(75_600),
    });
    assert.match(d, /Joy/);
    assert.match(d, /LTZ/);
    assert.ok(d.length <= 160, `largo ${d.length}`);
  });

  it("femenino La S10", () => {
    const d = autoDescription({
      slug: "chevrolet-s10",
      label: "Chevrolet S10",
      medidaLabel: "245/65 R17",
      rodado: 17,
      desdeLabel: formatARS(90_000),
    });
    assert.match(d, /^La Chevrolet S10/);
  });

  it("Corsa Classic menciona Corsa y Corsa Classic", () => {
    const d = autoDescription({
      slug: "chevrolet-corsa-classic",
      label: "Chevrolet Corsa Classic",
      medidaLabel: "175/65 R14",
      rodado: 14,
      desdeLabel: formatARS(85_500),
    });
    assert.match(d, /Chevrolet Corsa y el Corsa Classic/);
    assert.match(d, /175\/65 R14/);
    assert.ok(d.length <= 160, `largo ${d.length}`);
  });
});
