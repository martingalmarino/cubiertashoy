export type SeoCopyFaq = { q: string; a: string };

export type SeoCopySection = {
  title: string;
  body: string;
};

export type SeoCopyEntry = {
  slug: string;
  path: string;
  title: string;
  metaDescription: string;
  h1: string;
  lead: string;
  secciones: SeoCopySection[];
  faqs: SeoCopyFaq[];
};

/** Placeholders dinámicos; claves extra permitidas para piezas P1. */
export type SeoCopyVars = Record<string, string | null | undefined>;

const PLACEHOLDER_RE = /\{([a-z0-9_]+)\}/g;

const CONDITIONAL_RE =
  /\{si_([a-z0-9_]+)\}([\s\S]*?)\{\/si_\1\}/g;

/** True si el texto todavía tiene `{placeholder}` sin resolver. */
export function hasUnresolvedPlaceholders(text: string): boolean {
  return /\{[a-z0-9_]+\}/.test(text);
}

/** Activa/oculta bloques `{si_flag}…{/si_flag}` según vars truthy. */
export function resolveConditionals(
  template: string,
  vars: SeoCopyVars
): string {
  return template.replace(CONDITIONAL_RE, (_full, flag: string, inner: string) => {
    const v = vars[flag] ?? vars[`si_${flag}`];
    const on =
      v === "1" ||
      v === "true" ||
      v === "sí" ||
      v === "si" ||
      (typeof v === "string" && v.length > 0 && v !== "0" && v !== "false");
    return on ? inner : "";
  });
}

/** Reemplaza placeholders; si falta un dato, saca la frase/segmento que lo contiene. */
export function resolveTemplate(
  template: string,
  vars: SeoCopyVars
): string {
  if (!template) return "";

  let text = resolveConditionals(template, vars);

  // 1) Sustituir valores disponibles
  text = text.replace(PLACEHOLDER_RE, (full, key: string) => {
    const v = vars[key];
    return v != null && v !== "" ? v : full;
  });

  // 2) Sacá paréntesis / corchetes que aún tengan placeholders
  text = text.replace(/\([^)]*\{[a-z0-9_]+\}[^)]*\)/g, "");
  text = text.replace(/\[[^\]]*\{[a-z0-9_]+\}[^\]]*\]/g, "");

  // 3) Filas de tabla markdown con placeholder → sacar fila (antes de tocar pipes)
  if (/\{[a-z0-9_]+\}/.test(text)) {
    text = text
      .split("\n")
      .filter((line) => !/\{[a-z0-9_]+\}/.test(line))
      .join("\n");
  }

  // 4) Títulos con pipes (no tablas): dropear segmentos incompletos
  if (text.includes("|") && /\{[a-z0-9_]+\}/.test(text) && !text.includes("\n|")) {
    text = text
      .split("|")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !/\{[a-z0-9_]+\}/.test(s))
      .join(" | ");
  }

  // 5) Oraciones con placeholder pendiente
  if (/\{[a-z0-9_]+\}/.test(text)) {
    const parts = text.split(/(?<=[.!?…])\s+/);
    text = parts
      .filter((p) => p.trim().length > 0 && !/\{[a-z0-9_]+\}/.test(p))
      .join(" ");
  }

  // 6) Cláusulas residuales (em dash) con placeholder
  if (/\{[a-z0-9_]+\}/.test(text)) {
    text = text
      .split(/\s+[—–]\s+/)
      .filter((p) => !/\{[a-z0-9_]+\}/.test(p))
      .join(" — ");
  }

  // 7) Último recurso: borrar tokens {x}
  text = text.replace(PLACEHOLDER_RE, "");

  // Limpieza: no colapsar saltos de línea (rompe tablas GFM).
  return text
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .trim();
}

/** Quita separadores `---` y espacios residuales al final de FAQs. */
export function cleanFaqAnswer(a: string): string {
  return a
    .replace(/\n*-{3,}\s*$/g, "")
    .replace(/\s*-{3,}\s*$/g, "")
    .trim();
}

/** Markdown links → texto plano (para JSON-LD). */
export function plainTextFromMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function resolveFaqs(
  faqs: SeoCopyFaq[],
  vars: SeoCopyVars
): SeoCopyFaq[] {
  return faqs
    .map((f) => ({
      q: resolveTemplate(f.q, vars),
      a: cleanFaqAnswer(resolveTemplate(f.a, vars)),
    }))
    .filter((f) => f.q.length > 0 && f.a.length > 0);
}

export function resolveSeoCopy(
  entry: SeoCopyEntry,
  vars: SeoCopyVars
): SeoCopyEntry {
  return {
    ...entry,
    title: resolveTemplate(entry.title, vars),
    metaDescription: resolveTemplate(entry.metaDescription, vars),
    h1: resolveTemplate(entry.h1, vars),
    lead: resolveTemplate(entry.lead, vars),
    secciones: entry.secciones
      .map((s) => ({
        title: resolveTemplate(s.title, vars),
        body: resolveTemplate(s.body, vars),
      }))
      .filter((s) => s.title.length > 0 && s.body.trim().length > 0),
    faqs: resolveFaqs(entry.faqs, vars),
  };
}

export function faqPageJsonLd(faqs: SeoCopyFaq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: plainTextFromMarkdown(f.q),
      acceptedAnswer: {
        "@type": "Answer",
        text: plainTextFromMarkdown(f.a),
      },
    })),
  };
}

export function articleJsonLd(input: {
  headline: string;
  url: string;
  datePublished: string;
  dateModified: string;
  description?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    inLanguage: "es-AR",
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    description: input.description,
    author: {
      "@type": "Organization",
      name: "Precio Neumáticos",
      url: "https://www.precioneumaticos.com.ar/",
    },
    publisher: {
      "@type": "Organization",
      name: "Precio Neumáticos",
      url: "https://www.precioneumaticos.com.ar/",
    },
    mainEntityOfPage: input.url,
  };
}
