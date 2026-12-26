const AUTO_TITLE_MAX = 60;

/** Modelos / labels con artículo femenino en la meta. */
const FEMENINOS = new Set([
  "chevrolet-s10",
  "chevrolet-spin",
  "citroen-berlingo",
  "ford-ecosport",
  "ford-ranger",
  "toyota-hilux",
  "volkswagen-amarok",
]);

/** Title /auto: sin sufijo de marca del sitio; sin marca del auto (salvo excepciones). */
export function autoTitle(input: {
  slug: string;
  modelo: string;
  medidaLabel: string;
  /** Precio ya formateado con formatARS, o null. */
  desdeLabel: string | null;
}): string {
  const { desdeLabel } = input;
  if (input.slug === "chevrolet-corsa-classic") {
    const base = `Cubiertas Corsa y Corsa Classic ${input.medidaLabel}`;
    if (desdeLabel == null) return base;
    const withDesde = `${base}: desde ${desdeLabel}`;
    if (withDesde.length <= AUTO_TITLE_MAX) return withDesde;
    return `Cubiertas Corsa/Classic ${input.medidaLabel}: desde ${desdeLabel}`;
  }

  if (desdeLabel == null) {
    return `Cubiertas para ${input.modelo} ${input.medidaLabel}`;
  }

  if (input.slug === "peugeot-208") {
    return `Cubiertas Peugeot 208 ${input.medidaLabel}: desde ${desdeLabel}`;
  }

  const withPrecios = `Cubiertas para ${input.modelo} ${input.medidaLabel}: precios desde ${desdeLabel}`;
  if (withPrecios.length <= AUTO_TITLE_MAX) return withPrecios;
  return `Cubiertas para ${input.modelo} ${input.medidaLabel}: desde ${desdeLabel}`;
}

/** H1 /auto estable: marca + modelo + medida, sin precio. */
export function autoH1(
  label: string,
  medidaLabel: string,
  slug?: string
): string {
  if (slug === "chevrolet-corsa-classic") {
    return `Cubiertas para Chevrolet Corsa y Corsa Classic: medida ${medidaLabel}`;
  }
  return `Cubiertas para ${label}: medida ${medidaLabel}`;
}

export function autoDescription(input: {
  slug: string;
  label: string;
  medidaLabel: string;
  rodado: number | null;
  desdeLabel: string | null;
}): string {
  const desde =
    input.desdeLabel != null
      ? ` Desde ${input.desdeLabel} por unidad.`
      : "";

  if (input.slug === "fiat-cronos") {
    return `El Cronos 1.3 usa 185/65 R15 y el 1.8, 205/55 R16.${desde} Compará tiendas y confirmá la medida en el flanco.`;
  }
  if (input.slug === "peugeot-208") {
    return `El Peugeot 208 Allure y Feline usa 195/55 R16.${desde} Compará tiendas y confirmá la medida en el flanco.`;
  }
  if (input.slug === "chevrolet-onix") {
    return `El Onix Joy usa 185/70 R14; el LT, 185/65 R15; el LTZ, 195/55 R16.${
      input.desdeLabel != null
        ? ` Precios desde ${input.desdeLabel} por unidad.`
        : ""
    } Confirmá la medida en el flanco.`;
  }
  if (input.slug === "chevrolet-corsa-classic") {
    return `El Chevrolet Corsa y el Corsa Classic usan habitualmente cubiertas ${input.medidaLabel}.${desde} Compará tiendas y confirmá la medida en el flanco.`;
  }

  const art = FEMENINOS.has(input.slug) ? "La" : "El";
  if (input.desdeLabel != null) {
    return `${art} ${input.label} usa habitualmente cubiertas ${input.medidaLabel}. Desde ${input.desdeLabel} por unidad. Compará tiendas y confirmá la medida en el flanco.`;
  }
  return `${art} ${input.label} usa habitualmente cubiertas ${input.medidaLabel}. Compará tiendas y confirmá la medida en el flanco.`;
}

export function autoSeo(input: {
  slug: string;
  label: string;
  modelo: string;
  medidaLabel: string;
  rodado: number | null;
  desdeLabel: string | null;
}) {
  return {
    title: autoTitle(input),
    description: autoDescription(input),
    h1: autoH1(input.label, input.medidaLabel, input.slug),
  };
}
