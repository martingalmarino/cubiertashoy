import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyMedidaFieldChange,
  isMedidaStateComplete,
  optionsForField,
  resolveMedidaSlug,
  selectableOptionsForField,
  suggestNearbyMedidas,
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
  { ancho: 215, perfil: 65, rodado: 16, slug: "215-65-r16" },
  { ancho: 225, perfil: 65, rodado: 17, slug: "225-65-r17" },
];

const empty: MedidaSearchState = { ancho: "", perfil: "", rodado: "" };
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
      175, 185, 205, 215, 225,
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
    assert.deepEqual(optionsForField("ancho", state, MEDIDAS), [205, 215]);
    assert.deepEqual(optionsForField("perfil", state, MEDIDAS), [55, 65]);
  });
});

describe("applyMedidaFieldChange — nunca resetea otros campos", () => {
  it("cambiar rodado a 16 mantiene 175/65 aunque 175/65 R16 no exista", () => {
    let state = default175;
    state = applyMedidaFieldChange(state, "rodado", "16", MEDIDAS);
    assert.deepEqual(state, { ancho: 175, perfil: 65, rodado: 16 });
    assert.equal(resolveMedidaSlug(state, MEDIDAS), null);
  });

  it("cambiar rodado a 16 NO salta a 215/65 R16", () => {
    const state = applyMedidaFieldChange(default175, "rodado", "16", MEDIDAS);
    assert.notEqual(resolveMedidaSlug(state, MEDIDAS), "215-65-r16");
    assert.equal(state.ancho, 175);
    assert.equal(state.perfil, 65);
  });

  it("225/65 R17 en todos los órdenes de 3 campos", () => {
    const orders: Array<Array<{ field: "ancho" | "perfil" | "rodado"; value: string }>> = [
      [
        { field: "ancho", value: "225" },
        { field: "perfil", value: "65" },
        { field: "rodado", value: "17" },
      ],
      [
        { field: "ancho", value: "225" },
        { field: "rodado", value: "17" },
        { field: "perfil", value: "65" },
      ],
      [
        { field: "perfil", value: "65" },
        { field: "ancho", value: "225" },
        { field: "rodado", value: "17" },
      ],
      [
        { field: "perfil", value: "65" },
        { field: "rodado", value: "17" },
        { field: "ancho", value: "225" },
      ],
      [
        { field: "rodado", value: "17" },
        { field: "ancho", value: "225" },
        { field: "perfil", value: "65" },
      ],
      [
        { field: "rodado", value: "17" },
        { field: "perfil", value: "65" },
        { field: "ancho", value: "225" },
      ],
    ];

    for (const order of orders) {
      let state = { ...default175 };
      for (const step of order) {
        state = applyMedidaFieldChange(state, step.field, step.value, MEDIDAS);
      }
      assert.deepEqual(state, { ancho: 225, perfil: 65, rodado: 17 });
      assert.equal(resolveMedidaSlug(state, MEDIDAS), "225-65-r17");
    }
  });

  it("185/60 R15 en todos los órdenes de 3 campos", () => {
    const orders = [
      ["ancho", "185", "perfil", "60", "rodado", "15"],
      ["ancho", "185", "rodado", "15", "perfil", "60"],
      ["perfil", "60", "ancho", "185", "rodado", "15"],
      ["perfil", "60", "rodado", "15", "ancho", "185"],
      ["rodado", "15", "ancho", "185", "perfil", "60"],
      ["rodado", "15", "perfil", "60", "ancho", "185"],
    ] as const;

    for (const flat of orders) {
      let state = { ...default175 };
      state = applyMedidaFieldChange(state, flat[0], flat[1], MEDIDAS);
      state = applyMedidaFieldChange(state, flat[2], flat[3], MEDIDAS);
      state = applyMedidaFieldChange(state, flat[4], flat[5], MEDIDAS);
      assert.deepEqual(state, { ancho: 185, perfil: 60, rodado: 15 });
      assert.equal(resolveMedidaSlug(state, MEDIDAS), "185-60-r15");
    }
  });

  it("perfil 55 con 175/14 se mantiene aunque 175/55 no exista", () => {
    const state = applyMedidaFieldChange(default175, "perfil", "55", MEDIDAS);
    assert.deepEqual(state, { ancho: 175, perfil: 55, rodado: 14 });
    assert.equal(resolveMedidaSlug(state, MEDIDAS), null);
  });

  it("175/55/16 inexistente mantiene los tres valores", () => {
    let state = { ...default175 };
    state = applyMedidaFieldChange(state, "perfil", "55", MEDIDAS);
    state = applyMedidaFieldChange(state, "rodado", "16", MEDIDAS);
    assert.deepEqual(state, { ancho: 175, perfil: 55, rodado: 16 });
    assert.ok(isMedidaStateComplete(state));
    assert.equal(resolveMedidaSlug(state, MEDIDAS), null);
  });
});

describe("suggestNearbyMedidas", () => {
  it("para 175/55/16 sugiere combos cercanos existentes", () => {
    const suggestions = suggestNearbyMedidas(
      { ancho: 175, perfil: 55, rodado: 16 },
      MEDIDAS
    );
    assert.ok(suggestions.length > 0);
    assert.ok(suggestions.every((s) => MEDIDAS.some((m) => m.slug === s.slug)));
    // Preferir 205/55 R16 (mismo perfil+rodado) o 175/65/70
    const slugs = suggestions.map((s) => s.slug);
    assert.ok(
      slugs.includes("205-55-r16") ||
        slugs.includes("175-65-r14") ||
        slugs.includes("175-70-r14")
    );
  });

  it("vacío si falta un campo", () => {
    assert.deepEqual(
      suggestNearbyMedidas({ ancho: 175, perfil: 65, rodado: "" }, MEDIDAS),
      []
    );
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
