import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isKitOffer, kitLabel, kitUnitsFromTitle } from "./kit.ts";

describe("kitUnitsFromTitle", () => {
  it("detecta kits comunes", () => {
    assert.equal(kitUnitsFromTitle("Kit de 4 Bridgestone"), 4);
    assert.equal(kitUnitsFromTitle("Cubiertas x4 Pirelli"), 4);
    assert.equal(kitUnitsFromTitle("Kit 2 Neumático Fate"), 2);
    assert.equal(kitUnitsFromTitle("Juego de 4 Michelin"), 4);
    assert.equal(kitUnitsFromTitle("4 unidades Fate"), 4);
  });

  it("devuelve 1 si no hay kit", () => {
    assert.equal(kitUnitsFromTitle("Mirage MR-166"), 1);
    assert.equal(kitUnitsFromTitle(""), 1);
    assert.equal(kitUnitsFromTitle(null, undefined), 1);
  });

  it("combina marca y modelo", () => {
    assert.equal(kitUnitsFromTitle("Pirelli", "Kit de 2 Cinturato P1"), 2);
  });
});

describe("isKitOffer / kitLabel", () => {
  it("marca kits y formatea etiqueta", () => {
    assert.equal(isKitOffer("Kit x4 Energy"), true);
    assert.equal(isKitOffer("Energy"), false);
    assert.equal(kitLabel(4), "Kit x4");
    assert.equal(kitLabel(1), "");
  });
});
