"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { formatARS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HistorialPunto } from "@/lib/types";

type Range = 30 | 90 | 180;

type PriceHistoryChartProps = {
  historial: HistorialPunto[];
  medidaLabel: string;
};

type ChartRow = {
  fecha: string;
  label: string;
  mediana: number;
  min: number;
  max: number;
  bandBase: number;
  bandSpread: number;
};

function formatShortDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
}

/** Aproxima p25–p75 como banda entre min y max del día (sin cambiar cálculos). */
export function PriceHistoryChart({
  historial,
  medidaLabel,
}: PriceHistoryChartProps) {
  const [range, setRange] = useState<Range>(90);
  const ready = useIsClient();
  const reduceMotion = usePrefersReducedMotion();

  const data: ChartRow[] = useMemo(() => {
    const slice = historial.slice(-range);
    return slice.map((h) => {
      const span = Math.max(0, h.max - h.min);
      const bandBase = h.min + span * 0.25;
      const bandTop = h.min + span * 0.75;
      return {
        fecha: h.fecha,
        label: formatShortDate(h.fecha),
        mediana: h.mediana,
        min: h.min,
        max: h.max,
        bandBase,
        bandSpread: Math.max(0, bandTop - bandBase),
      };
    });
  }, [historial, range]);

  const minimoHistorico = useMemo(() => {
    if (data.length === 0) return null;
    return Math.min(...data.map((d) => d.min));
  }, [data]);

  const resumenTextual = useMemo(() => {
    if (data.length === 0) {
      return `No hay historial de precios para ${medidaLabel}.`;
    }
    const ultimo = data[data.length - 1]!;
    const min = Math.min(...data.map((d) => d.min));
    const max = Math.max(...data.map((d) => d.max));
    return `En los últimos ${range} días, la mediana de ${medidaLabel} terminó en ${formatARS(ultimo.mediana)}. El mínimo del período fue ${formatARS(min)} y el máximo ${formatARS(max)}.`;
  }, [data, medidaLabel, range]);

  const ranges: { value: Range; label: string }[] = [
    { value: 30, label: "30d" },
    { value: 90, label: "90d" },
    { value: 180, label: "180d" },
  ];

  const puntosDisponibles = historial.length;
  const hoy = historial[historial.length - 1];

  const stats = useMemo(() => {
    if (data.length === 0) {
      return { mediana: null as number | null, min: null as number | null, max: null as number | null };
    }
    const ultimo = data[data.length - 1]!;
    return {
      mediana: ultimo.mediana,
      min: Math.min(...data.map((d) => d.min)),
      max: Math.max(...data.map((d) => d.max)),
    };
  }, [data]);

  if (puntosDisponibles > 0 && puntosDisponibles < 5) {
    return (
      <section
        aria-labelledby="historial-heading"
        className="min-h-[36.625rem] rounded-[24px] border border-borde bg-superficie p-4 shadow-card sm:min-h-[39.875rem] sm:p-6"
      >
        <h2
          id="historial-heading"
          className="font-heading text-xl font-bold tracking-[-0.025em] text-tinta-900"
        >
          Historial de precios
        </h2>
        <div className="mt-4 rounded-xl border border-borde bg-fondo px-4 py-8 text-center">
          <p className="text-sm text-tinta-500">
            Estamos juntando historial: volvé en unos días.
          </p>
          {hoy ? (
            <p className="mt-3 font-heading text-lg font-bold tabular-nums text-tinta-900">
              Hoy {formatARS(hoy.mediana)}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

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
        <div
          role="group"
          aria-label="Rango del historial"
          className="inline-flex rounded-full border border-borde bg-fondo p-1"
        >
          {ranges.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRange(r.value)}
              aria-pressed={range === r.value}
              className={cn(
                "min-h-9 rounded-full px-3 font-mono text-sm font-medium tabular-nums transition-colors duration-200",
                range === r.value
                  ? "bg-superficie text-tinta-900 shadow-card"
                  : "text-tinta-500 hover:text-tinta-900"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-fondo/60 p-1 sm:p-3">
        {!ready ? (
          <Skeleton className="h-72 w-full rounded-md skeleton-shimmer md:h-96" />
        ) : data.length === 0 ? (
          <p className="flex h-72 items-center justify-center text-sm text-tinta-500 md:h-96">
            Sin historial para esta medida todavía.
          </p>
        ) : (
          <div className="h-72 w-full md:h-96">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="medianaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3E6AE1" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#3E6AE1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="#E3E7EC"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#98A2B3", fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#E3E7EC" }}
                  minTickGap={28}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={[
                    (dataMin: number) =>
                      Math.floor((dataMin * 0.92) / 1000) * 1000,
                    (dataMax: number) =>
                      Math.ceil((dataMax * 1.05) / 1000) * 1000,
                  ]}
                  tickCount={5}
                  tick={{
                    fill: "#667085",
                    fontSize: 12,
                    fontFamily: "var(--font-mono)",
                  }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                  tickFormatter={(v: number) => `$ ${Math.round(v / 1000)} k`}
                />
                <Tooltip
                  cursor={{ stroke: "#98A2B3", strokeDasharray: "4 4" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0]?.payload as ChartRow;
                    return (
                      <div className="rounded-xl border border-borde bg-superficie px-3 py-2 text-xs shadow-card-hover">
                        <p className="mb-1 font-medium text-tinta-500">
                          {row.fecha}
                        </p>
                        <p className="font-heading text-sm font-bold tabular-nums text-tinta-900">
                          {formatARS(row.mediana)}
                        </p>
                        <p className="font-mono tabular-nums text-tinta-400">
                          {formatARS(row.min)} – {formatARS(row.max)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="bandBase"
                  stackId="pband"
                  stroke="none"
                  fill="transparent"
                  isAnimationActive={!reduceMotion}
                  animationDuration={200}
                />
                <Area
                  type="monotone"
                  dataKey="bandSpread"
                  stackId="pband"
                  stroke="none"
                  fill="#EEF2FD"
                  isAnimationActive={!reduceMotion}
                  animationDuration={200}
                />
                <Area
                  type="monotone"
                  dataKey="mediana"
                  stroke="none"
                  fill="url(#medianaFill)"
                  baseValue="dataMin"
                  isAnimationActive={!reduceMotion}
                  animationDuration={200}
                />
                <Line
                  type="monotone"
                  dataKey="mediana"
                  stroke="#3E6AE1"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={!reduceMotion}
                  animationDuration={200}
                />
                {minimoHistorico !== null && (
                  <ReferenceLine
                    y={minimoHistorico}
                    stroke="#0F8A5F"
                    strokeDasharray="4 4"
                    label={{
                      value: "mín. período",
                      position: "insideTopRight",
                      fill: "#0F8A5F",
                      fontSize: 11,
                    }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-borde pt-4">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-tinta-500">
            Mediana
          </dt>
          <dd className="mt-1 font-heading text-base font-bold tabular-nums text-tinta-900 sm:text-lg">
            {stats.mediana != null ? formatARS(stats.mediana) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-tinta-500">
            Mínimo
          </dt>
          <dd className="mt-1 font-heading text-base font-bold tabular-nums text-ahorro-600 sm:text-lg">
            {stats.min != null ? formatARS(stats.min) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-tinta-500">
            Máximo
          </dt>
          <dd className="mt-1 font-heading text-base font-bold tabular-nums text-tinta-900 sm:text-lg">
            {stats.max != null ? formatARS(stats.max) : "—"}
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-sm text-tinta-500">{resumenTextual}</p>
    </section>
  );
}
