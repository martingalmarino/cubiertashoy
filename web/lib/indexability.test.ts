import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isAutoIndexable,
  isCuotasIndexable,
  isMarcaIndexable,
  isMedidaIndexable,
  isMedidaMarcaIndexable,
  isRodadoIndexable,
  MIN_INDEXABLE_OFFERS,
  robotsIfNotIndexable,
} from "./indexability.ts";
import { offersForAggregate } from "./oferta-tire.ts";

describe("indexability", () => {
  it("medida: indexable solo con ≥1 oferta", () => {
    assert.equal(isMedidaIndexable(0), false);
    assert.equal(isMedidaIndexable(1), true);
    assert.equal(isMedidaIndexable(21), true);
  });

  it("rodado / marca / cuotas: umbral MIN_INDEXABLE_OFFERS", () => {
    assert.equal(MIN_INDEXABLE_OFFERS, 3);
    assert.equal(isRodadoIndexable(0), false);
    assert.equal(isRodadoIndexable(2), false);
    assert.equal(isRodadoIndexable(3), true);
    assert.equal(isMarcaIndexable(2), false);
    assert.equal(isMarcaIndexable(3), true);
    assert.equal(isMedidaMarcaIndexable(3), true);
    assert.equal(isCuotasIndexable(2), false);
    assert.equal(isCuotasIndexable(3), true);
  });

  it("robotsIfNotIndexable alinea noindex con fuera de sitemap", () => {
    assert.deepEqual(robotsIfNotIndexable(false), {
      index: false,
      follow: true,
    });
    assert.equal(robotsIfNotIndexable(true), undefined);
  });

  it("auto: indexable solo con copy editorial", () => {
    assert.equal(isAutoIndexable(false), false);
    assert.equal(isAutoIndexable(true), true);
    assert.deepEqual(robotsIfNotIndexable(isAutoIndexable(false)), {
      index: false,
      follow: true,
    });
  });

  it("sitemap y página usan el mismo umbral (noindex ⇒ fuera)", () => {
    // Contrato: si robotsIfNotIndexable(false), el builder del sitemap
    // tampoco debe incluir la URL (getIndexable* filtra con estas funciones).
    const cases: Array<{
      name: string;
      count: number;
      indexable: boolean;
    }> = [
      { name: "medida vacía", count: 0, indexable: isMedidaIndexable(0) },
      { name: "medida con ofertas", count: 1, indexable: isMedidaIndexable(1) },
      { name: "rodado thin", count: 2, indexable: isRodadoIndexable(2) },
      { name: "rodado ok", count: 3, indexable: isRodadoIndexable(3) },
      { name: "marca thin", count: 2, indexable: isMarcaIndexable(2) },
      { name: "marca ok", count: 3, indexable: isMarcaIndexable(3) },
      {
        name: "medida+marca thin",
        count: 2,
        indexable: isMedidaMarcaIndexable(2),
      },
      {
        name: "medida+marca ok",
        count: 3,
        indexable: isMedidaMarcaIndexable(3),
      },
    ];
    for (const c of cases) {
      const robots = robotsIfNotIndexable(c.indexable);
      if (!c.indexable) {
        assert.equal(robots?.index, false, c.name);
      } else {
        assert.equal(robots, undefined, c.name);
      }
    }
  });

  it("medida+marca: el umbral usa conteo deduplicado (unidad, no kit)", () => {
    // 3 filas brutas (unidad + 2 kits) → 1 oferta dedupe → no indexable.
    const raw = [
      {
        marca: "Fate",
        modelo: "AR-550",
        precioEfectivo: 100_000,
        precioTarjeta: 100_000,
        enStock: true,
        tiendaId: "fravega",
        medidaSlug: "175-65-r14",
        unidadesPorPaquete: 1,
        kitUnits: 1,
      },
      {
        marca: "Fate",
        modelo: "Kit 2 AR-550",
        precioEfectivo: 95_000,
        precioTarjeta: 95_000,
        enStock: true,
        tiendaId: "fravega",
        medidaSlug: "175-65-r14",
        unidadesPorPaquete: 1,
        kitUnits: 2,
      },
      {
        marca: "Fate",
        modelo: "Kit 4 AR-550",
        precioEfectivo: 90_000,
        precioTarjeta: 90_000,
        enStock: true,
        tiendaId: "fravega",
        medidaSlug: "175-65-r14",
        unidadesPorPaquete: 1,
        kitUnits: 4,
      },
    ];
    assert.equal(raw.length, 3);
    const deduped = offersForAggregate(raw);
    assert.equal(deduped.length, 1);
    assert.equal(isMedidaMarcaIndexable(raw.length), true);
    assert.equal(isMedidaMarcaIndexable(deduped.length), false);
    assert.deepEqual(robotsIfNotIndexable(isMedidaMarcaIndexable(deduped.length)), {
      index: false,
      follow: true,
    });
  });
});
