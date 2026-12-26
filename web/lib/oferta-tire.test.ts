import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterTireOfertas,
  isTireOffer,
  normalizeKitToUnitPrice,
  offersForAggregate,
  preferUnitOffers,
} from "./oferta-tire.ts";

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

describe("normalizeKitToUnitPrice", () => {
  it("divide kit x4 a precio por unidad", () => {
    const out = normalizeKitToUnitPrice({
      marca: "Fate",
      modelo: "AR-550 kit x4",
      unidadesPorPaquete: 4,
      precioEfectivo: 400_000,
      precioTarjeta: 420_000,
      precioAnterior: 480_000,
    });
    assert.equal(out.precioEfectivo, 100_000);
    assert.equal(out.precioTarjeta, 105_000);
    assert.equal(out.precioAnterior, 120_000);
    assert.equal(out.unidadesPorPaquete, 1);
  });

  it("no toca ofertas ya unitarias", () => {
    const o = {
      marca: "Fate",
      modelo: "AR-550",
      unidadesPorPaquete: 1,
      precioEfectivo: 95_000,
      precioTarjeta: 95_000,
    };
    assert.equal(normalizeKitToUnitPrice(o), o);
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

  it("normaliza kits y saca cadenas", () => {
    const out = filterTireOfertas([
      {
        marca: "Generica",
        modelo: "Kit de cadenas",
        unidadesPorPaquete: 2,
        precioEfectivo: 40_000,
        precioTarjeta: 40_000,
      },
      {
        marca: "Pirelli",
        modelo: "Cinturato kit x2",
        unidadesPorPaquete: 2,
        precioEfectivo: 300_000,
        precioTarjeta: 300_000,
      },
    ]);
    assert.equal(out.length, 1);
    assert.equal(out[0]!.precioEfectivo, 150_000);
  });

  it("rechaza llanta aleación y combos", () => {
    assert.equal(
      isTireOffer({
        marca: "Continental",
        modelo: "—",
        tituloOriginal:
          "LLANTA ALEACION 15 FORD ECOSPORT + 205/65R15 94T POWERCONTACT 2 CONTI",
        precioEfectivo: 1_218_951,
        precioTarjeta: 1_218_951,
      }),
      false
    );
  });
});

describe("preferUnitOffers / offersForAggregate", () => {
  it("cuenta una sola oferta priorizando unidad sobre kit", () => {
    const list = [
      {
        tiendaId: "fravega",
        medidaSlug: "175-65-r14",
        marca: "Fate",
        modelo: "AR-410",
        kitUnits: 1,
        unidadesPorPaquete: 1,
        precioEfectivo: 90_000,
        precioTarjeta: 90_000,
        enStock: true,
      },
      {
        tiendaId: "fravega",
        medidaSlug: "175-65-r14",
        marca: "Fate",
        modelo: "Kit 2 AR-410",
        kitUnits: 2,
        unidadesPorPaquete: 1,
        precioEfectivo: 95_000,
        precioTarjeta: 95_000,
        enStock: true,
      },
    ];
    const out = preferUnitOffers(list);
    assert.equal(out.length, 1);
    assert.equal(out[0]!.kitUnits, 1);
  });

  it("excluye sin stock del aggregate", () => {
    const out = offersForAggregate([
      {
        tiendaId: "a",
        medidaSlug: "205-55-r16",
        marca: "Fate",
        modelo: "AR",
        precioEfectivo: 80_000,
        precioTarjeta: 80_000,
        enStock: false,
      },
      {
        tiendaId: "a",
        medidaSlug: "205-55-r16",
        marca: "Fate",
        modelo: "AR",
        precioEfectivo: 100_000,
        precioTarjeta: 100_000,
        enStock: true,
      },
    ]);
    assert.equal(out.length, 1);
    assert.equal(out[0]!.precioEfectivo, 100_000);
  });
});
