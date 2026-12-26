/**
 * Reglas de indexabilidad compartidas entre páginas (robots) y sitemap.
 * Una sola fuente de verdad: si la página emite noindex, no entra al sitemap.
 *
 * El conteo que se pasa a estas funciones debe ser el deduplicado
 * (`offersForAggregate`: en stock + una oferta por producto, unidad preferida).
 * No usar el bruto de filas (unidad+kit cuentan doble y mete thin pages al sitemap).
 */

/** Mínimo de ofertas reales para indexar marca / medida+marca / rodado / cuotas. */
export const MIN_INDEXABLE_OFFERS = 3;

/** /medida/[slug]: 0 ofertas → 200 + noindex, follow. */
export function isMedidaIndexable(ofertasCount: number): boolean {
  return ofertasCount > 0;
}

/** /rodado/[n]: total de ofertas de neumático en el rodado. */
export function isRodadoIndexable(totalOfertas: number): boolean {
  return totalOfertas >= MIN_INDEXABLE_OFFERS;
}

/** /marca/[slug] y /medida/[slug]/[marca]. */
export function isMarcaIndexable(ofertasCount: number): boolean {
  return ofertasCount >= MIN_INDEXABLE_OFFERS;
}

/** Alias explícito para pares medida+marca (misma regla que marca). */
export function isMedidaMarcaIndexable(ofertasCount: number): boolean {
  return isMarcaIndexable(ofertasCount);
}

/** /cuotas. */
export function isCuotasIndexable(ofertasCount: number): boolean {
  return ofertasCount >= MIN_INDEXABLE_OFFERS;
}

/**
 * /auto/[slug]: solo indexable con texto editorial propio (`getAutoCopy`).
 * Sin copy → noindex + fuera del sitemap (evita thin pages).
 */
export function isAutoIndexable(hasEditorialCopy: boolean): boolean {
  return hasEditorialCopy;
}

/**
 * robots para páginas “thin”: noindex, follow.
 * Si es indexable, devolvemos undefined para heredar el layout (index, follow),
 * salvo que la página quiera forzar un valor explícito.
 */
export function robotsIfNotIndexable(
  indexable: boolean
): { index: false; follow: true } | undefined {
  if (indexable) return undefined;
  return { index: false, follow: true };
}
