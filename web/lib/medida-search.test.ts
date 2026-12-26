import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyMedidaFieldChange,
  optionsForField,
  resolveMedidaSlug,
  selectableOptionsForField,
  type MedidaCombo,
  type MedidaSearchState,
} from "@/lib/medida-search";

const MEDIDAS: MedidaCombo[] = [
  { ancho: 175, perfil: 65, rodado: 14, slug: "175-65-r14" },
  { ancho: 175, perfil: 70, rodado: 13, slug: "175-70-r13" },
  { ancho: 175, perfil: 70, rodado: 14, slug: "175-70-r14" },
  { ancho: 185, perfil: 65, rodado: 14, slug: "185-65-r14" },
  { ancho: 185, perfil: 65, rodado: 15, slug: "185-65-r15" },
  { ancho: 185, perfil: 60, rodado: 15, slug: "185-60-r15" },
  { ancho: 205, perfil: 55, rodado: 16, slug: "205-55-r16" },
  { ancho: 205, perfil: 55, rodado: 17, slug: "205-55-r17" },
];

const empty: MedidaSearchState = { ancho: "", perfil: "", rodado: "" };
/** Estado inicial del buscador fuera de /medida (mismo default que MedidaSearch). */
const default175: MedidaSearchState = {
  ancho: 175,
  perfil: 65,
  rodado: 14,
};

describe("default 175/65 R14 preseleccionado", () => {
  it("resuelve slug sin tocar campos", () => {
    assert.equal(resolveMedidaSlug(default175, MEDIDAS), "175-65-r14");
  });
});

describe("optionsForField — cualquier orden", () => {
  it("sin selección, lista todos los anchos/perfiles/rodados", () => {
    assert.deepEqual(optionsForField("ancho", empty, MEDIDAS), [
      175, 185, 205,
    ]);
    assert.deepEqual(optionsForField("perfil", empty, MEDIDAS), [
      55, 60, 65, 70,
    ]);
    assert.deepEqual(optionsForField("rodado", empty, MEDIDAS), [
      13, 14, 15, 16, 17,
    ]);
  });

  it("con solo rodado, filtra anchos y perfiles compatibles", () => {
    const state: MedidaSearchState = { ancho: "", perfil: "", rodado: 16 };
    assert.deepEqual(optionsForField("ancho", state, MEDIDAS), [205]);
    assert.deepEqual(optionsForField("perfil", state, MEDIDAS), [55]);
    assert.deepEqual(optionsForField("rodado", state, MEDIDAS), [
      13, 14, 15, 16, 17,
    ]);
  });

  it("con ancho+rodado, perfil solo los válidos", () => {
    const state: MedidaSearchState = { ancho: 175, perfil: "", rodado: 14 };
    assert.deepEqual(optionsForField("perfil", state, MEDIDAS), [65, 70]);
  });
});

describe("applyMedidaFieldChange — órdenes desde 175/65 R14", () => {
  it("rodado → perfil → ancho llega a una medida existente", () => {
    let state = default175;
    // Cambiar rodado a 15: 175/65 R15 no existe → limpia perfil o ajusta
    state = applyMedidaFieldChange(state, "rodado", "15", MEDIDAS);
    assert.equal(state.rodado, 15);
    // 175 + R15 no tiene combo → perfil/ancho se ajustan
    assert.ok(
      state.perfil === "" ||
        MEDIDAS.some(
          (m) =>
            (state.ancho === "" || m.ancho === state.ancho) &&
            (state.perfil === "" || m.perfil === state.perfil) &&
            m.rodado === 15
        )
    );

    state = applyMedidaFieldChange(state, "perfil", "65", MEDIDAS);
    assert.equal(state.perfil, 65);
    assert.equal(state.rodado, 15);

    state = applyMedidaFieldChange(state, "ancho", "185", MEDIDAS);
    assert.equal(state.ancho, 185);
    assert.equal(state.perfil, 65);
    assert.equal(state.rodado, 15);
    assert.equal(resolveMedidaSlug(state, MEDIDAS), "185-65-r15");
  });

  it("ancho → rodado → perfil llega a URL correcta", () => {
    let state = default175;
    state = applyMedidaFieldChange(state, "ancho", "205", MEDIDAS);
    assert.equal(state.ancho, 205);
    // 205/65 R14 no existe → perfil/rodado se limpian o ajustan
    assert.ok(
      !resolveMedidaSlug(state, MEDIDAS) ||
        MEDIDAS.some((m) => m.slug === resolveMedidaSlug(state, MEDIDAS))
    );

    state = applyMedidaFieldChange(state, "rodado", "16", MEDIDAS);
    assert.equal(state.rodado, 16);
    assert.equal(state.ancho, 205);

    state = applyMedidaFieldChange(state, "perfil", "55", MEDIDAS);
    assert.deepEqual(state, { ancho: 205, perfil: 55, rodado: 16 });
    assert.equal(resolveMedidaSlug(state, MEDIDAS), "205-55-r16");
  });

  it("cambiar ancho mantiene perfil si sigue válido y limpia rodado inválido", () => {
    let state = default175;
    state = applyMedidaFieldChange(state, "ancho", "185", MEDIDAS);
    assert.equal(state.ancho, 185);
    assert.equal(state.perfil, 65); // 185/65 existe
    assert.equal(state.rodado, 14); // 185/65 R14 existe
    assert.equal(resolveMedidaSlug(state, MEDIDAS), "185-65-r14");
  });

  it("perfil incompatible con ancho+rodado se resetea sin bloquear", () => {
    let state: MedidaSearchState = { ancho: 175, perfil: 65, rodado: 14 };
    state = applyMedidaFieldChange(state, "perfil", "55", MEDIDAS);
    // 175/55 no existe
    assert.equal(state.perfil, 55);
    assert.ok(state.ancho === "" || state.rodado === "");
    const optsAncho = optionsForField("ancho", state, MEDIDAS);
    const optsRodado = optionsForField("rodado", state, MEDIDAS);
    assert.ok(optsAncho.length > 0);
    assert.ok(optsRodado.length > 0);
  });
});

describe("selectableOptionsForField", () => {
  it("lista todo el catálogo aunque la combo actual sea completa", () => {
    assert.deepEqual(
      selectableOptionsForField("rodado", default175, MEDIDAS),
      [13, 14, 15, 16, 17]
    );
  });
});

describe("resolveMedidaSlug", () => {
  it("null si falta un campo o la combo no existe", () => {
    assert.equal(resolveMedidaSlug(empty, MEDIDAS), null);
    assert.equal(
      resolveMedidaSlug({ ancho: 175, perfil: 65, rodado: "" }, MEDIDAS),
      null
    );
    assert.equal(
      resolveMedidaSlug({ ancho: 175, perfil: 65, rodado: 16 }, MEDIDAS),
      null
    );
  });

  it("slug cuando la combo existe", () => {
    assert.equal(resolveMedidaSlug(default175, MEDIDAS), "175-65-r14");
  });
});
