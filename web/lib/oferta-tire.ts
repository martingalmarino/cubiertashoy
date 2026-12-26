/**
 * Filtra accesorios (cadenas, kits de cadena, etc.) del set de ofertas
 * usado para "desde", titles y AggregateOffer.lowPrice.
 */

import { marcaToSlug } from "@/lib/marca-nombre";

const ACCESSORY_RE =
  /\b(cadena|cadenas|snow\s*chain|kit\s+de\s+cadenas?|juego\s+de\s+cadenas?|cadenas?\s+para\s+nieve|nieve\s+y\s+barro|cadena\s+nieve|llantas?\s+aleaci[oó]n|aleaci[oó]n\s+(?:de\s+)?llanta|llantas?\s+de\s+aleaci[oó]n|c[aá]maras?(?:\s+de\s+aire)?)\b/i;

/** Misma lógica en SQL (Postgres ~*) para historial / size_daily_stats. */
export const ACCESSORY_SQL_REGEX =
  "(cadena|cadenas|snow[[:space:]]*chain|kit[[:space:]]+de[[:space:]]+cadenas?|juego[[:space:]]+de[[:space:]]+cadenas?|cadenas?[[:space:]]+para[[:space:]]+nieve|nieve[[:space:]]+y[[:space:]]+barro|cadena[[:space:]]+nieve|llantas?[[:space:]]+aleaci[oó]n|aleaci[oó]n[[:space:]]+(de[[:space:]]+)?llanta|llantas?[[:space:]]+de[[:space:]]+aleaci[oó]n|^llanta|c[aá]maras?([[:space:]]+de[[:space:]]+aire)?)";

const KIT_PREFIX_RE =
  /^\s*(?:kit\s*(?:de\s*)?\d+\s*|juego\s*(?:de\s*)?\d+\s*|\d+\s*u(?:nidades?)?\s*|x\s*\d+\s*)/i;

export type TireFilterable = {
  marca?: string | null;
  modelo?: string | null;
  tituloOriginal?: string | null;
  unidadesPorPaquete?: number | null;
  /** Unidades reales del paquete (dedupe); no re-divide precios. */
  kitUnits?: number | null;
  precioEfectivo: number;
  precioTarjeta: number;
  precioAnterior?: number;
  enStock?: boolean | null;
  tiendaId?: string | null;
  medidaSlug?: string | null;
};

function packageUnits(o: TireFilterable): number {
  const n = o.kitUnits ?? o.unidadesPorPaquete ?? 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function isTireOffer(o: TireFilterable): boolean {
  const haystack = [o.tituloOriginal, o.modelo, o.marca]
    .filter(Boolean)
    .join(" ");
  if (!haystack) return true;
  if (/^\s*llantas?\b/i.test(haystack)) return false;
  if (ACCESSORY_RE.test(haystack)) return false;
  // Combo llanta + cubierta
  if (/\bllantas?\b[\s\S]{0,80}\+\s*\d{3}/i.test(haystack)) return false;
  return true;
}

/**
 * Normaliza precio de kit a precio por unidad cuando `unidadesPorPaquete` > 1.
 * Convención: si unidades > 1, los precios todavía son del paquete (no unitarios).
 * Los scrapers ya dejan precio unitario; en `rowToOferta` se fuerza
 * unidadesPorPaquete=1 para no re-dividir, y se guarda el valor real aparte
 * solo cuando hace falta para dedupe (ver `kitUnits` en callers).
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

export function isInStock(o: { enStock?: boolean | null }): boolean {
  return o.enStock !== false;
}

export function filterInStock<T extends { enStock?: boolean | null }>(
  list: T[]
): T[] {
  return list.filter(isInStock);
}

function canonModelo(modelo: string | null | undefined): string {
  return (modelo ?? "")
    .replace(KIT_PREFIX_RE, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** Clave producto para dedupe unidad/kit en la misma tienda+medida. */
export function productDedupeKey(o: TireFilterable): string {
  return [
    o.tiendaId ?? "",
    o.medidaSlug ?? "",
    marcaToSlug(o.marca ?? ""),
    canonModelo(o.modelo),
  ].join("|");
}

/**
 * Una oferta por producto: prioriza unidad (unidadesPorPaquete === 1) sobre kit.
 * Si empatan, la más barata. Usar para offerCount / conteos SEO.
 */
export function preferUnitOffers<T extends TireFilterable>(list: T[]): T[] {
  const best = new Map<string, T>();
  for (const o of list) {
    const key = productDedupeKey(o);
    const cur = best.get(key);
    if (!cur) {
      best.set(key, o);
      continue;
    }
    const oU = packageUnits(o);
    const cU = packageUnits(cur);
    if (oU === 1 && cU !== 1) {
      best.set(key, o);
    } else if (oU === cU && o.precioEfectivo < cur.precioEfectivo) {
      best.set(key, o);
    } else if (cU !== 1 && oU !== 1 && o.precioEfectivo < cur.precioEfectivo) {
      best.set(key, o);
    }
  }
  return [...best.values()];
}

/** Ofertas para Aggregates SEO: en stock + una por producto (unidad preferida). */
export function offersForAggregate<T extends TireFilterable>(list: T[]): T[] {
  return preferUnitOffers(filterInStock(list));
}
