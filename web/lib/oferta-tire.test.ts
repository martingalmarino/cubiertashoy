import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { filterTireOfertas, isTireOffer } from "./oferta-tire.ts";

describe("isTireOffer", () => {
  it("acepta neumáticos normales", () => {
    assert.equal(
      isTireOffer({
        marca: "Fate",
        modelo: "AR-550",
        precioEfectivo: 90000,
        precioTarjeta: 90000,
      }),
      true
    );
  });

  it("rechaza juegos de cadenas", () => {
    assert.equal(
      isTireOffer({
        marca: "Generica",
        modelo: "Juego de Cadenas Nieve y Barro Auto 12 mm x2",
        precioEfectivo: 36600,
        precioTarjeta: 36600,
      }),
      false
    );
  });

  it("rechaza por titulo_original", () => {
    assert.equal(
      isTireOffer({
        marca: "Generica",
        modelo: "—",
        tituloOriginal: "Cadena nieve 205/55 R16",
        precioEfectivo: 20000,
        precioTarjeta: 20000,
      }),
      false
    );
  });
});

describe("filterTireOfertas", () => {
  it("saca accesorios de la lista", () => {
    const out = filterTireOfertas([
      {
        marca: "Generica",
        modelo: "Juego de Cadenas Nieve y Barro",
        precioEfectivo: 36600,
        precioTarjeta: 36600,
      },
      {
        marca: "Fate",
        modelo: "AR-550",
        precioEfectivo: 95000,
        precioTarjeta: 95000,
      },
    ]);
    assert.equal(out.length, 1);
    assert.equal(out[0]!.marca, "Fate");
  });
});
