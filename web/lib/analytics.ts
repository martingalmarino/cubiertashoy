"use client";

import type { Oferta } from "@/lib/types";

type ClickTiendaOferta = Pick<
  Oferta,
  "tiendaId" | "tiendaNombre" | "medidaSlug" | "precioEfectivo" | "affiliateUrl"
>;

/** No-op: Vercel Web Analytics se retiró; se mantiene la firma para no tocar call sites. */
export function trackClickTienda(oferta: ClickTiendaOferta): void {
  void oferta;
}

/** No-op: Vercel Web Analytics se retiró; se mantiene la firma para no tocar call sites. */
export function trackBusquedaMedida(medida: string, origen?: string): void {
  void medida;
  void origen;
}
