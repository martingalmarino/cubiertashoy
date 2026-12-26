const AUTO_TITLE_MAX = 60;

/** Title /auto: sin sufijo de marca del sitio; sin marca del auto (salvo Peugeot 208). */
export function autoTitle(input: {
  slug: string;
  modelo: string;
  medidaLabel: string;
  /** Precio ya formateado con formatARS, o null. */
  desdeLabel: string | null;
}): string {
  const { desdeLabel } = input;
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
export function autoH1(label: string, medidaLabel: string): string {
  return `Cubiertas para ${label}: medida ${medidaLabel}`;
}

export function autoDescription(input: {
  label: string;
  medidaLabel: string;
  rodado: number | null;
  desdeLabel: string | null;
}): string {
  const rodadoBit =
    input.rodado != null ? ` (rodado ${input.rodado})` : "";
  if (input.desdeLabel != null) {
    return `El ${input.label} usa habitualmente cubiertas ${input.medidaLabel}${rodadoBit}. Desde ${input.desdeLabel} por unidad. Compará tiendas y confirmá la medida en el flanco.`;
  }
  return `El ${input.label} usa habitualmente cubiertas ${input.medidaLabel}${rodadoBit}. Compará tiendas y confirmá la medida en el flanco.`;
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
    h1: autoH1(input.label, input.medidaLabel),
  };
}
