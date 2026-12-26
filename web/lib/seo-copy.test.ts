import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GUIAS, GUIAS_HUB } from "../content/guias.ts";
import { CUOTAS_COPY } from "../content/cuotas.ts";
import { INFORME_PRECIOS } from "../content/informe-precios.ts";
import { MARCA_HUB_COPY, MARCAS_COPY } from "../content/marcas.ts";
import {
  cleanFaqAnswer,
  faqPageJsonLd,
  hasUnresolvedPlaceholders,
  plainTextFromMarkdown,
  resolveFaqs,
  resolveSeoCopy,
  resolveTemplate,
} from "./seo-copy.ts";

const SAMPLE_VARS: Record<string, string> = {
  fecha_actualizacion: "25 de diciembre de 2026",
  n_tiendas: "8",
  n_marcas: "12",
  n_medidas: "40",
  n_ofertas: "200",
  n_ofertas_cuotas: "30",
  n_ofertas_fate: "15",
  n_ofertas_marca: "20",
  n_medidas_marca: "5",
  n_tiendas_marca: "4",
  cuotas_max: "12",
  mes_informe: "diciembre de 2026",
  precio_min: "$ 100.000",
  precio_min_marca: "$ 90.000",
  precio_max_marca: "$ 200.000",
  precio_mediana: "$ 120.000",
  diferencia_min_pct: "5\u00A0%",
  diferencia_max_pct: "20\u00A0%",
  lista_tiendas: "Tienda A, Tienda B",
  modelos_marca: "Prestiva, Sentiva",
};

for (const slug of [
  "175_65_r14",
  "175_70_r14",
  "185_65_r14",
  "185_60_r15",
  "185_65_r15",
  "185_70_r14",
  "195_55_r16",
  "205_55_r16",
  "205_65_r15",
  "245_65_r17",
  "265_65_r17",
  "165_70_r13",
  "185_60_r14",
]) {
  SAMPLE_VARS[`precio_min_${slug}`] = "$ 100.000";
  SAMPLE_VARS[`precio_mediana_${slug}`] = "$ 110.000";
  SAMPLE_VARS[`marca_mas_barata_${slug}`] = "Xbri";
  SAMPLE_VARS[`precio_min_fate_${slug}`] = "$ 95.000";
  SAMPLE_VARS[`precio_min_pirelli_${slug}`] = "$ 130.000";
  SAMPLE_VARS[`diferencia_${slug}`] = "$ 35.000";
  SAMPLE_VARS[`precio_min_pirelli_${slug}`] = "$ 130.000";
  for (const marca of [
    "pirelli",
    "fate",
    "firestone",
    "xbri",
    "goodyear",
  ]) {
    SAMPLE_VARS[`precio_min_${marca}_${slug}`] = "$ 100.000";
  }
}

function collectTexts(
  entry: {
    title: string;
    metaDescription: string;
    h1: string;
    lead: string;
    secciones: { title: string; body: string }[];
    faqs: { q: string; a: string }[];
  }
): string[] {
  return [
    entry.title,
    entry.metaDescription,
    entry.h1,
    entry.lead,
    ...entry.secciones.flatMap((s) => [s.title, s.body]),
    ...entry.faqs.flatMap((f) => [f.q, f.a]),
  ];
}

describe("resolveTemplate / placeholders", () => {
  it("reemplaza fecha absoluta y no deja {fecha_actualizacion}", () => {
    const out = resolveTemplate(
      "actualizados al {fecha_actualizacion}.",
      SAMPLE_VARS
    );
    assert.equal(out, "actualizados al 25 de diciembre de 2026.");
    assert.ok(!hasUnresolvedPlaceholders(out));
    assert.doesNotMatch(out, /al hace/);
  });

  it("preserva tablas GFM (no colapsa pipes ni saltos)", () => {
    const table =
      "| Parte | Qué indica |\n|---|---|\n| 175 | Ancho |\n| 65 | Perfil |";
    const out = resolveTemplate(table, {});
    assert.ok(out.includes("| Parte |"));
    assert.ok(out.includes("\n"));
    assert.ok(out.split("\n").length >= 3);
  });

  it("limpia --- al final de FAQ", () => {
    assert.equal(cleanFaqAnswer("Texto.\n\n---"), "Texto.");
    const faqs = resolveFaqs(
      [{ q: "¿Hay?", a: "Sí.\n\n---" }],
      {}
    );
    assert.equal(faqs[0]!.a, "Sí.");
  });

  it("FAQ JSON-LD deja links como texto plano", () => {
    const ld = faqPageJsonLd([
      {
        q: "¿Cuáles?",
        a: "Mirá [marcas de neumáticos](/marca).",
      },
    ]);
    const text = (
      ld.mainEntity[0] as {
        acceptedAnswer: { text: string };
      }
    ).acceptedAnswer.text;
    assert.equal(text, "Mirá marcas de neumáticos.");
    assert.ok(!text.includes("["));
    assert.ok(!text.includes("](/"));
  });

  it("plainTextFromMarkdown saca markdown de links", () => {
    assert.equal(
      plainTextFromMarkdown("Ver [cubiertas](/cuotas) hoy."),
      "Ver cubiertas hoy."
    );
  });
});

describe("contenido P1 sin placeholders sin resolver", () => {
  it("guías hub + piezas resueltas no dejan {…} en copy/metas", () => {
    for (const text of [GUIAS_HUB.title, GUIAS_HUB.metaDescription, GUIAS_HUB.h1, GUIAS_HUB.lead]) {
      assert.ok(
        !hasUnresolvedPlaceholders(text),
        `hub: ${text}`
      );
    }
    for (const g of Object.values(GUIAS)) {
      const resolved = resolveSeoCopy(g, SAMPLE_VARS);
      for (const t of collectTexts(resolved)) {
        assert.ok(
          !hasUnresolvedPlaceholders(t),
          `${g.slug}: ${t.slice(0, 120)}`
        );
      }
      // Meta de Fate vs Pirelli debe tener fecha absoluta, no placeholder
      if (g.slug === "fate-vs-pirelli") {
        assert.match(
          resolved.metaDescription,
          /25 de diciembre de 2026/
        );
        assert.ok(!resolved.metaDescription.includes("{fecha"));
      }
    }
  });

  it("cuotas, informe y marcas sin {…} residual", () => {
    const cuotas = resolveSeoCopy(CUOTAS_COPY, SAMPLE_VARS);
    assert.ok(cuotas.lead.length > 20, "lead de cuotas no vacío");
    for (const t of collectTexts(cuotas)) {
      assert.ok(!hasUnresolvedPlaceholders(t), t.slice(0, 100));
    }

    const informe = resolveSeoCopy(INFORME_PRECIOS, SAMPLE_VARS);
    assert.doesNotMatch(informe.lead, /variación respecto del mes anterior/i);
    assert.doesNotMatch(
      JSON.stringify(informe.secciones),
      /Para implementación|Si no, se borra/
    );
    for (const t of collectTexts(informe)) {
      assert.ok(!hasUnresolvedPlaceholders(t), t.slice(0, 100));
    }

    const hub = resolveSeoCopy(MARCA_HUB_COPY, SAMPLE_VARS);
    for (const t of collectTexts(hub)) {
      assert.ok(!hasUnresolvedPlaceholders(t), t.slice(0, 100));
    }

    for (const entry of Object.values(MARCAS_COPY)) {
      const resolved = resolveSeoCopy(entry, SAMPLE_VARS);
      for (const t of collectTexts(resolved)) {
        assert.ok(
          !hasUnresolvedPlaceholders(t),
          `${entry.slug}: ${t.slice(0, 100)}`
        );
      }
      if (entry.slug === "fate") {
        assert.doesNotMatch(
          JSON.stringify(resolved.secciones),
          /Los más buscados son|comparaciones más buscadas/
        );
      }
    }
  });
});
