import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatARS } from "@/lib/format";
import { cn } from "@/lib/utils";

type MedidaLinkCardProps = {
  href: string;
  label: string;
  precioDesde: number | null;
  ofertasCount?: number;
  className?: string;
};

/** Card uniforme de medida (rodado / marca): mono + desde + ofertas + flecha. */
export function MedidaLinkCard({
  href,
  label,
  precioDesde,
  ofertasCount,
  className,
}: MedidaLinkCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-h-16 items-center justify-between gap-3 rounded-[20px] border border-borde bg-superficie px-4 py-3.5 shadow-card",
        "transition-[box-shadow,transform] duration-200 ease-[cubic-bezier(.2,.8,.2,1)]",
        "hover:-translate-y-0.5 hover:shadow-card-hover",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2",
        "motion-reduce:transform-none motion-reduce:transition-none",
        className
      )}
    >
      <div className="min-w-0">
        <p className="font-mono text-base font-semibold tabular-nums tracking-tight text-tinta-900 sm:text-lg">
          {label}
        </p>
        <p className="mt-1 text-sm text-tinta-500">
          {precioDesde != null ? (
            <>
              desde{" "}
              <span className="font-heading font-bold tabular-nums text-tinta-900">
                {formatARS(precioDesde)}
              </span>
            </>
          ) : (
            "sin precio reciente"
          )}
          {ofertasCount != null ? (
            <>
              {" · "}
              <span className="font-mono tabular-nums">{ofertasCount}</span>{" "}
              {ofertasCount === 1 ? "oferta" : "ofertas"}
            </>
          ) : null}
        </p>
      </div>
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full border border-borde bg-fondo text-tinta-500 transition-colors duration-200 group-hover:border-accion-600 group-hover:bg-accion-50 group-hover:text-accion-600"
        aria-hidden
      >
        <ArrowUpRight className="size-4" />
      </span>
    </Link>
  );
}
