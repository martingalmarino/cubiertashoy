import { toSlug } from "@/lib/medida";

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
 *   ya elegidos (sirve para recalcular dependientes).
 * - Si `strict === false`: todos los valores del catálogo para ese campo
 *   (el select que el usuario está cambiando nunca queda sin salida).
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

/** Valores del catálogo para el select (nunca vacío si hay datos). */
export function selectableOptionsForField(
  field: MedidaSearchField,
  _state: MedidaSearchState,
  medidas: MedidaCombo[]
): number[] {
  return optionsForField(field, { ancho: "", perfil: "", rodado: "" }, medidas);
}

/**
 * Aplica el cambio de un campo y limpia los demás si dejan de ser válidos
 * con las combinaciones existentes. Nunca bloquea: si un valor quedó
 * inválido, se resetea a vacío (o al único restante).
 */
export function applyMedidaFieldChange(
  state: MedidaSearchState,
  field: MedidaSearchField,
  raw: string,
  medidas: MedidaCombo[]
): MedidaSearchState {
  const nextValue: number | "" = raw === "" ? "" : Number(raw);
  if (raw !== "" && !Number.isFinite(nextValue)) {
    return state;
  }

  const next: MedidaSearchState = {
    ...state,
    [field]: nextValue,
  };

  const others = (["ancho", "perfil", "rodado"] as const).filter(
    (f) => f !== field
  );

  // Hasta 2 pasadas: limpiar A puede invalidar B.
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (const other of others) {
      const current = next[other];
      if (current === "") continue;
      const opts = optionsForField(other, next, medidas);
      if (opts.includes(current)) continue;
      if (opts.length === 1) {
        next[other] = opts[0];
      } else {
        next[other] = "";
      }
      changed = true;
    }
    if (!changed) break;
  }

  return next;
}

/** Slug si los tres campos forman una medida existente; si no, null. */
export function resolveMedidaSlug(
  state: MedidaSearchState,
  medidas: MedidaCombo[]
): string | null {
  if (state.ancho === "" || state.perfil === "" || state.rodado === "") {
    return null;
  }
  const slug = toSlug(state.ancho, state.perfil, state.rodado);
  return medidas.some((m) => m.slug === slug) ? slug : null;
}
