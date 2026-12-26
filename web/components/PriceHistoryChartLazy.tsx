"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { HistorialPunto } from "@/lib/types";

/**
 * Placeholder con el mismo layout que PriceHistoryChart (card, chart, dl, texto)
 * para evitar CLS al hidratar.
 */
function HistorialSkeleton() {
  return (
    <section
      aria-labelledby="historial-heading"
      className="min-h-[36.625rem] rounded-[24px] border border-borde bg-superficie p-4 shadow-card sm:min-h-[39.875rem] sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="historial-heading"
          className="font-heading text-xl font-bold tracking-[-0.025em] text-tinta-900"
        >
          Historial de precios
        </h2>
        <Skeleton className="h-9 w-36 rounded-full skeleton-shimmer" />
      </div>

      <div className="rounded-xl bg-fondo/60 p-1 sm:p-3">
        <Skeleton className="h-72 w-full rounded-md skeleton-shimmer md:h-96" />
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-borde pt-4">
        {(["Mediana", "Mínimo", "Máximo"] as const).map((label) => (
          <div key={label}>
            <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-tinta-500">
              {label}
            </dt>
            <dd className="mt-1">
              <Skeleton className="h-6 w-24 rounded-md skeleton-shimmer sm:h-7" />
            </dd>
          </div>
        ))}
      </dl>

      <Skeleton className="mt-3 h-4 w-full max-w-xl rounded skeleton-shimmer" />
    </section>
  );
}

const Chart = dynamic(
  () =>
    import("@/components/PriceHistoryChart").then((m) => m.PriceHistoryChart),
  {
    ssr: false,
    loading: () => <HistorialSkeleton />,
  }
);

type Props = {
  historial: HistorialPunto[];
  medidaLabel: string;
};

export function PriceHistoryChartLazy(props: Props) {
  return <Chart {...props} />;
}
