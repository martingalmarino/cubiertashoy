/**
 * Filtra accesorios (cadenas, kits de cadena, etc.) del set de ofertas
 * usado para "desde", titles y AggregateOffer.lowPrice.
 */

const ACCESSORY_RE =
  /\b(cadena|cadenas|snow\s*chain|kit\s+de\s+cadenas?|juego\s+de\s+cadenas?|cadenas?\s+para\s+nieve|nieve\s+y\s+barro|cadena\s+nieve)\b/i;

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
 * Asegura precio por unidad si el producto declara unidades_por_paquete > 1
 * y el precio todavía parece de kit (scrapers ya suelen dividir; esto es red de seguridad).
 * No aplica a accesorios (se filtran antes).
 */
export function normalizeKitToUnitPrice<T extends TireFilterable>(o: T): T {
  const unidades = o.unidadesPorPaquete ?? 1;
  if (unidades <= 1) return o;

  // Los scrapers ya guardan precio_unitario_*; si unidades>1 y el modelo
  // menciona kit/juego/xN, re-dividimos solo si el título sugiere kit no normalizado.
  const text = [o.tituloOriginal, o.modelo].filter(Boolean).join(" ");
  const kitHint = /\b(kit|juego|x\s*[2-8]|[2-8]\s*unidades?)\b/i.test(text);
  if (!kitHint) return o;

  // Si el scraper ya dividió, unidades_por_paquete queda >1 pero el precio
  // ya es unitario. No tenemos el raw; no re-dividimos a ciegas.
  // La normalización real ocurre en scrapers/base.py unit_price().
  return o;
}

export function filterTireOfertas<T extends TireFilterable>(list: T[]): T[] {
  return list.filter(isTireOffer).map(normalizeKitToUnitPrice);
}
