import Link from "next/link";
import { SectionEyebrow } from "@/components/SectionEyebrow";
import { formatARS, formatARSCompact, median } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PopularMedida = {
  slug: string;
  label: string;
  precioDesde: number | null;
};

type PopularesBandProps = {
  medidas: PopularMedida[];
};

const OUTLIER_FLOOR = 50_000;

function sanitizePrecios(medidas: PopularMedida[]): PopularMedida[] {
  const precios = medidas
    .map((m) => m.precioDesde)
    .filter((p): p is number => p != null);
  const med = median(precios);
  return medidas.map((m) => {
    if (m.precioDesde == null) return m;
    const outlier =
      m.precioDesde < OUTLIER_FLOOR ||
      (med != null && m.precioDesde < med * 0.5);
    return outlier ? { ...m, precioDesde: null } : m;
  });
}

export function PopularesBand({ medidas }: PopularesBandProps) {
  const clean = sanitizePrecios(medidas);
  const mobile = clean.slice(0, 9);

  return (
    <div className="rounded-[24px] border border-borde bg-superficie p-5 shadow-card md:p-7">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <SectionEyebrow>Populares</SectionEyebrow>
          <h2 className="mt-2 font-heading text-lg font-bold tracking-[-0.025em] text-tinta-900 md:text-xl">
            Medidas populares
          </h2>
          <p className="mt-1 text-sm text-tinta-500">
            Las medidas más comunes
          </p>
        </div>
        <Link
          href="/medidas"
          className="hidden shrink-0 text-sm font-medium text-accion-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-accion-600 md:inline"
        >
          Ver todas →
        </Link>
      </div>

      <ul className="grid grid-cols-3 gap-2 md:hidden">
        {mobile.map((m) => (
          <li key={m.slug} className="min-w-0">
            <PopularChip medida={m} compactPrice />
          </li>
        ))}
      </ul>

      <ul className="hidden grid-cols-4 gap-2 md:grid lg:grid-cols-6">
        {clean.map((m) => (
          <li key={m.slug} className="min-w-0">
            <PopularChip medida={m} />
          </li>
        ))}
      </ul>

      <Link
        href="/medidas"
        className="mt-4 flex h-11 w-full items-center justify-center rounded-xl border border-borde bg-fondo text-sm font-medium text-tinta-900 transition-colors hover:border-accion-600 focus-visible:ring-2 focus-visible:ring-accion-600 md:hidden"
      >
        Ver todas las medidas
      </Link>
    </div>
  );
}

function PopularChip({
  medida,
  compactPrice = false,
}: {
  medida: PopularMedida;
  compactPrice?: boolean;
}) {
  const hasPrice = medida.precioDesde != null;
  return (
    <Link
      href={`/medida/${medida.slug}`}
      className={cn(
        "flex h-14 flex-col justify-center rounded-xl border border-borde bg-fondo px-3 transition duration-200",
        "hover:-translate-y-0.5 hover:border-borde-fuerte hover:bg-superficie hover:shadow-card",
        "focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2",
        "motion-reduce:transform-none",
        hasPrice ? "items-start" : "items-center"
      )}
    >
      <span className="font-mono text-sm font-semibold tabular-nums whitespace-nowrap text-tinta-900">
        {medida.label}
      </span>
      {hasPrice ? (
        <span className="mt-0.5 font-mono text-[11px] tabular-nums text-tinta-500 md:text-xs">
          {compactPrice
            ? `desde ${formatARSCompact(medida.precioDesde!)}`
            : `desde ${formatARS(medida.precioDesde!)}`}
        </span>
      ) : null}
    </Link>
  );
}
