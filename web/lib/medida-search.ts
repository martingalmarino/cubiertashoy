import { toLabel, toSlug } from "@/lib/medida";

export type MedidaCombo = {
  ancho: number;
  perfil: number;
  rodado: number;
  slug: string;
};

export type MedidaSearchField = "ancho" | "perfil" | "rodado";

export type MedidaSearchState = {
  ancho: number | "";
  perfil: number | "";
  rodado: number | "";
};

export type MedidaSuggestion = {
  slug: string;
  label: string;
};

function matchesPartial(
  m: MedidaCombo,
  state: MedidaSearchState,
  ignore?: MedidaSearchField
): boolean {
  if (ignore !== "ancho" && state.ancho !== "" && m.ancho !== state.ancho) {
    return false;
  }
  if (ignore !== "perfil" && state.perfil !== "" && m.perfil !== state.perfil) {
    return false;
  }
  if (ignore !== "rodado" && state.rodado !== "" && m.rodado !== state.rodado) {
    return false;
  }
  return true;
}

/**
 * Opciones de un campo.
 * - Si `strict` (default): solo valores compatibles con los otros campos
 *   ya elegidos.
 * - Si `strict === false`: todos los valores del catálogo para ese campo.
 */
export function optionsForField(
  field: MedidaSearchField,
  state: MedidaSearchState,
  medidas: MedidaCombo[],
  strict = true
): number[] {
  const values = new Set<number>();
  for (const m of medidas) {
    if (strict && !matchesPartial(m, state, field)) continue;
    values.add(m[field]);
  }
  return [...values].sort((a, b) => a - b);
}

/** Valores del catálogo para el select (todo el catálogo; el usuario elige libre). */
export function selectableOptionsForField(
  field: MedidaSearchField,
  _state: MedidaSearchState,
  medidas: MedidaCombo[]
): number[] {
  return optionsForField(field, { ancho: "", perfil: "", rodado: "" }, medidas);
}

/**
 * Aplica el cambio de UN solo campo. Nunca borra ni reemplaza los otros:
 * si la combinación deja de existir en el catálogo, los valores se mantienen
 * y el caller debe avisar (ver `resolveMedidaSlug` / `suggestNearbyMedidas`).
 */
export function applyMedidaFieldChange(
  state: MedidaSearchState,
  field: MedidaSearchField,
  raw: string,
  // Firmas históricas pasaban el catálogo; ya no se usa para resetear otros campos.
  _medidas?: MedidaCombo[]
): MedidaSearchState {
  void _medidas;
  const nextValue: number | "" = raw === "" ? "" : Number(raw);
  if (raw !== "" && !Number.isFinite(nextValue)) {
    return state;
  }

  return {
    ...state,
    [field]: nextValue,
  };
}

export function isMedidaStateComplete(state: MedidaSearchState): boolean {
  return state.ancho !== "" && state.perfil !== "" && state.rodado !== "";
}

/** Slug si los tres campos forman una medida existente; si no, null. */
export function resolveMedidaSlug(
  state: MedidaSearchState,
  medidas: MedidaCombo[]
): string | null {
  if (!isMedidaStateComplete(state)) {
    return null;
  }
  const slug = toSlug(
    state.ancho as number,
    state.perfil as number,
    state.rodado as number
  );
  return medidas.some((m) => m.slug === slug) ? slug : null;
}

/**
 * Medidas cercanas cuando la combo elegida no está en el catálogo.
 * Prioriza coincidir en 2 campos, después distancia numérica.
 */
export function suggestNearbyMedidas(
  state: MedidaSearchState,
  medidas: MedidaCombo[],
  limit = 5
): MedidaSuggestion[] {
  if (!isMedidaStateComplete(state)) return [];

  const ancho = state.ancho as number;
  const perfil = state.perfil as number;
  const rodado = state.rodado as number;
  const selfSlug = toSlug(ancho, perfil, rodado);

  const scored = medidas
    .filter((m) => m.slug !== selfSlug)
    .map((m) => {
      const matchAncho = m.ancho === ancho ? 1 : 0;
      const matchPerfil = m.perfil === perfil ? 1 : 0;
      const matchRodado = m.rodado === rodado ? 1 : 0;
      const matches = matchAncho + matchPerfil + matchRodado;
      const dist =
        Math.abs(m.ancho - ancho) / 10 +
        Math.abs(m.perfil - perfil) +
        Math.abs(m.rodado - rodado) * 2;
      return { m, matches, dist };
    })
    .filter((x) => x.matches >= 1)
    .sort((a, b) => {
      if (b.matches !== a.matches) return b.matches - a.matches;
      return a.dist - b.dist;
    });

  const out: MedidaSuggestion[] = [];
  const seen = new Set<string>();
  for (const row of scored) {
    if (seen.has(row.m.slug)) continue;
    seen.add(row.m.slug);
    out.push({
      slug: row.m.slug,
      label: toLabel(row.m.ancho, row.m.perfil, row.m.rodado),
    });
    if (out.length >= limit) break;
  }
  return out;
}
