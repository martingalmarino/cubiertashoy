"use client";

import { ArrowUpRight } from "lucide-react";
import { CuotasChip } from "@/components/CuotasChip";
import { DiscountBadge } from "@/components/DiscountBadge";
import { StoreLogo } from "@/components/StoreLogo";
import { trackClickTienda } from "@/lib/analytics";
import { formatARS } from "@/lib/format";
import { displayMarcaModelo } from "@/lib/marca-nombre";
import { outboundHref, outboundRel } from "@/lib/outbound";
import { cn } from "@/lib/utils";
import type { OfertaEnriquecida } from "@/lib/types";

type PriceCardProps = {
  oferta: OfertaEnriquecida;
  destacada?: boolean;
};

export function PriceCard({ oferta, destacada }: PriceCardProps) {
  const ctaLabel = `Ver en ${oferta.tiendaNombre}`;
  const href = outboundHref(oferta);
  const rel = outboundRel(oferta);
  const onClick = () => trackClickTienda(oferta);

  return (
    <article
      className={cn(
        "flex w-full min-w-0 flex-col gap-3 rounded-[20px] border bg-superficie p-4 shadow-card",
        destacada ? "border-l-[3px] border-ahorro-600" : "border-borde"
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex h-8 min-w-0 items-center rounded-md bg-white px-2">
          <StoreLogo
            storeId={oferta.tiendaId}
            nombre={oferta.tiendaNombre}
            size="sm"
          />
        </div>
        <span className="shrink-0 font-mono text-xs tabular-nums text-tinta-400">
          {oferta.indice}
        </span>
      </div>

      <p className="line-clamp-2 text-sm font-medium text-tinta-700">
        {displayMarcaModelo(oferta.marca, oferta.modelo)}
      </p>

      <div className="flex min-w-0 items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-xl font-bold tabular-nums text-tinta-900">
            {formatARS(oferta.precioEfectivo)}
          </p>
          <p className="mt-0.5 font-mono text-xs tabular-nums text-tinta-500">
            tarjeta {formatARS(oferta.precioTarjeta)}
          </p>
        </div>
        {/* Mobile: círculo con flecha (sin cambios visuales). Desktop: CTA claro. */}
        <a
          href={href}
          target="_blank"
          rel={rel}
          onClick={onClick}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-accion-600 text-white transition-colors hover:bg-accion-700 focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2 md:hidden"
          aria-label={ctaLabel}
        >
          <ArrowUpRight className="size-4" aria-hidden />
        </a>
        <a
          href={href}
          target="_blank"
          rel={rel}
          onClick={onClick}
          aria-label={ctaLabel}
          title={ctaLabel}
          className="hidden h-11 max-w-[14.5rem] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-accion-600 px-3 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-accion-700 focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2 md:inline-flex"
        >
          <span className="min-w-0 truncate">{ctaLabel}</span>
          <ArrowUpRight className="size-4 shrink-0" aria-hidden />
        </a>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <CuotasChip
          cuotas={oferta.cuotas}
          sinInteres={oferta.cuotasSinInteres}
          compact
        />
        {oferta.colocacionGratis && <CuotasChip variant="colocacion" compact />}
        {oferta.descuento && <DiscountBadge kind={oferta.descuento} />}
      </div>
    </article>
  );
}
