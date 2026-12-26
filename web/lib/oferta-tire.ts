/**
 * Filtra accesorios (cadenas, kits de cadena, etc.) del set de ofertas
 * usado para "desde", titles y AggregateOffer.lowPrice.
 */

const ACCESSORY_RE =
  /\b(cadena|cadenas|snow\s*chain|kit\s+de\s+cadenas?|juego\s+de\s+cadenas?|cadenas?\s+para\s+nieve|nieve\s+y\s+barro|cadena\s+nieve)\b/i;

/** Misma lógica en SQL (Postgres ~*) para historial / size_daily_stats. */
export const ACCESSORY_SQL_REGEX =
  "(cadena|cadenas|snow[[:space:]]*chain|kit[[:space:]]+de[[:space:]]+cadenas?|juego[[:space:]]+de[[:space:]]+cadenas?|cadenas?[[:space:]]+para[[:space:]]+nieve|nieve[[:space:]]+y[[:space:]]+barro|cadena[[:space:]]+nieve)";

export type TireFilterable = {
  marca?: string | null;
  modelo?: string | null;
  tituloOriginal?: string | null;
  unidadesPorPaquete?: number | null;
  precioEfectivo: number;
  precioTarjeta: number;
  precioAnterior?: number;
};

export function isTireOffer(o: TireFilterable): boolean {
  const haystack = [o.tituloOriginal, o.modelo, o.marca]
    .filter(Boolean)
    .join(" ");
  if (!haystack) return true;
  return !ACCESSORY_RE.test(haystack);
}

/**
 * Normaliza precio de kit a precio por unidad cuando `unidadesPorPaquete` > 1.
 * Convención: si unidades > 1, los precios todavía son del paquete (no unitarios).
 * Los scrapers ya dejan precio unitario y unidades=metadata; en `rowToOferta`
 * se fuerza unidadesPorPaquete=1 para no re-dividir.
 */
export function normalizeKitToUnitPrice<T extends TireFilterable>(o: T): T {
  const unidades = o.unidadesPorPaquete ?? 1;
  if (!Number.isFinite(unidades) || unidades <= 1) return o;

  const div = (n: number) => Math.round(n / unidades);
  return {
    ...o,
    precioEfectivo: div(o.precioEfectivo),
    precioTarjeta: div(o.precioTarjeta),
    ...(o.precioAnterior != null
      ? { precioAnterior: div(o.precioAnterior) }
      : {}),
    unidadesPorPaquete: 1,
  };
}

export function filterTireOfertas<T extends TireFilterable>(list: T[]): T[] {
  return list.filter(isTireOffer).map(normalizeKitToUnitPrice);
}
