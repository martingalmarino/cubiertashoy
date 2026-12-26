import { formatARS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MedidaResumen } from "@/lib/data";

type ResumenCardProps = {
  resumen: MedidaResumen;
  precioBarato: number | null;
  maximo90d: number | null;
};

export function ResumenCard({
  resumen,
  precioBarato,
  maximo90d,
}: ResumenCardProps) {
  const t = resumen.tendencia30d;
  const baja = t !== null && t < -0.5;
  const sube = t !== null && t > 0.5;

  const min = resumen.minimo90d;
  const max = maximo90d;
  let thermo = 50;
  if (precioBarato != null && min != null && max != null && max > min) {
    thermo = Math.min(
      100,
      Math.max(0, ((precioBarato - min) / (max - min)) * 100)
    );
  }

  return (
    <aside className="h-full rounded-[24px] border border-borde bg-superficie p-5 shadow-card sm:p-6 lg:sticky lg:top-24">
      <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-tinta-500">
        <span className="size-1.5 rounded-full bg-ambar-500" aria-hidden />
        Resumen
      </p>
      <dl className="mt-4 space-y-4">
        <div>
          <dt className="text-sm text-tinta-500">Mediana hoy</dt>
          <dd className="font-heading text-2xl font-bold tabular-nums tracking-[-0.02em] text-tinta-900">
            {resumen.medianaHoy !== null ? formatARS(resumen.medianaHoy) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-tinta-500">Mínimo 90 días</dt>
          <dd className="font-heading text-xl font-bold tabular-nums text-tinta-900">
            {resumen.minimo90d !== null ? formatARS(resumen.minimo90d) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-tinta-500">Tendencia 30 días</dt>
          <dd
            className={cn(
              "font-mono text-xl font-medium tabular-nums",
              baja && "text-ahorro-600",
              sube && "text-oferta-600",
              !baja && !sube && "text-tinta-900"
            )}
          >
            {t === null
              ? "—"
              : `${baja ? "↓" : sube ? "↑" : "→"} ${Math.abs(t).toFixed(1)}%`}
          </dd>
        </div>
      </dl>

      {min != null && max != null && precioBarato != null && (
        <div className="mt-6">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-tinta-500">
            Más barato vs rango 90 días
          </p>
          <div className="relative h-2 rounded-full bg-fondo">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-ahorro-600/40 to-oferta-600/30"
              style={{ width: `${Math.max(thermo, 4)}%` }}
            />
            <span
              className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ahorro-600 shadow ring-2 ring-white"
              style={{ left: `${Math.max(thermo, 2)}%` }}
              title={formatARS(precioBarato)}
            />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-xs tabular-nums text-tinta-500">
            <span>{formatARS(min)}</span>
            <span>{formatARS(max)}</span>
          </div>
        </div>
      )}
    </aside>
  );
}
