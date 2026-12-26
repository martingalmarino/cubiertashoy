"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { PriceCard } from "@/components/PriceCard";
import { CuotasChip } from "@/components/CuotasChip";
import { DiscountBadge } from "@/components/DiscountBadge";
import { StoreLogo } from "@/components/StoreLogo";
import { trackClickTienda } from "@/lib/analytics";
import { formatARS } from "@/lib/format";
import { isKitOffer, kitLabel, kitUnitsFromTitle } from "@/lib/kit";
import {
  displayMarcaModelo,
  displayMarcaNombre,
} from "@/lib/marca-nombre";
import { outboundHref, outboundRel } from "@/lib/outbound";
import { cn } from "@/lib/utils";
import type { OfertaEnriquecida } from "@/lib/types";

type SortKey = "efectivo" | "tarjeta" | "cuotas";

type StoreTableProps = {
  ofertas: OfertaEnriquecida[];
};

const INITIAL_ROWS = 15;

export function StoreTable({ ofertas }: StoreTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("efectivo");
  const [tiendaId, setTiendaId] = useState<string>("todas");
  const [marca, setMarca] = useState<string>("");
  const [soloCuotas, setSoloCuotas] = useState(false);
  const [ocultarKits, setOcultarKits] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const tiendaCounts = useMemo(() => {
    const map = new Map<string, { id: string; nombre: string; n: number }>();
    for (const o of ofertas) {
      const prev = map.get(o.tiendaId);
      if (prev) prev.n += 1;
      else map.set(o.tiendaId, { id: o.tiendaId, nombre: o.tiendaNombre, n: 1 });
    }
    return [...map.values()].sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, "es"));
  }, [ofertas]);

  const marcas = useMemo(() => {
    const set = new Set(ofertas.map((o) => o.marca).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, "es"));
  }, [ofertas]);

  const filtered = useMemo(() => {
    return ofertas.filter((o) => {
      if (tiendaId !== "todas" && o.tiendaId !== tiendaId) return false;
      if (marca && o.marca !== marca) return false;
      if (soloCuotas && !(o.cuotas > 0 && o.cuotasSinInteres)) return false;
      if (ocultarKits && isKitOffer(o.marca, o.modelo)) return false;
      return true;
    });
  }, [ofertas, tiendaId, marca, soloCuotas, ocultarKits]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    list.sort((a, b) => {
      if (sortKey === "cuotas") return b.cuotas - a.cuotas;
      const av = sortKey === "efectivo" ? a.precioEfectivo : a.precioTarjeta;
      const bv = sortKey === "efectivo" ? b.precioEfectivo : b.precioTarjeta;
      return av - bv;
    });
    return list;
  }, [filtered, sortKey]);

  const cheapestId =
    [...ofertas].sort((a, b) => a.precioEfectivo - b.precioEfectivo)[0]?.id ??
    null;

  const visible = expanded ? sorted : sorted.slice(0, INITIAL_ROWS);
  const remaining = Math.max(0, sorted.length - INITIAL_ROWS);

  const sorts: { key: SortKey; label: string }[] = [
    { key: "efectivo", label: "Menor precio" },
    { key: "tarjeta", label: "Tarjeta" },
    { key: "cuotas", label: "Más cuotas" },
  ];

  const tiendasUnicas = tiendaCounts.length;

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-tinta-900">
            Todas las ofertas
          </h2>
          <p className="mt-1 text-sm text-tinta-500">
            <span className="font-mono tabular-nums">{ofertas.length}</span>{" "}
            ofertas en{" "}
            <span className="font-mono tabular-nums">{tiendasUnicas}</span>{" "}
            tiendas · precios por unidad
          </p>
        </div>
      </div>

      {/* Filtros desktop: solo botones / estado cliente (SEO-safe) */}
      <div className="mb-4 hidden flex-col gap-3 rounded-xl border border-borde bg-superficie p-3 shadow-card md:flex">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTiendaId("todas")}
            aria-pressed={tiendaId === "todas"}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2",
              tiendaId === "todas"
                ? "border-tinta-900 bg-tinta-900 text-white"
                : "border-borde bg-superficie text-tinta-700 hover:border-borde-fuerte"
            )}
          >
            Todas
            <span className="font-mono text-xs tabular-nums opacity-75">
              {ofertas.length}
            </span>
          </button>
          {tiendaCounts.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTiendaId(t.id)}
              aria-pressed={tiendaId === t.id}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2",
                tiendaId === t.id
                  ? "border-tinta-900 bg-tinta-900 text-white"
                  : "border-borde bg-superficie text-tinta-700 hover:border-borde-fuerte"
              )}
            >
              {t.nombre}
              <span className="font-mono text-xs tabular-nums opacity-75">
                {t.n}
              </span>
            </button>
          ))}

          <span
            aria-hidden
            className="mx-1 hidden h-6 w-px bg-borde lg:inline-block"
          />

          <label className="relative inline-flex h-9 items-center">
            <span className="sr-only">Filtrar por marca</span>
            <select
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              className="h-9 appearance-none rounded-full border border-borde bg-superficie py-0 pl-3 pr-8 text-sm font-medium text-tinta-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2"
            >
              <option value="">Marca</option>
              {marcas.map((m) => (
                <option key={m} value={m}>
                  {displayMarcaNombre(m)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 size-3.5 text-tinta-500"
              aria-hidden
            />
          </label>

          <button
            type="button"
            onClick={() => setSoloCuotas((v) => !v)}
            aria-pressed={soloCuotas}
            className={cn(
              "inline-flex h-9 items-center rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2",
              soloCuotas
                ? "border-tinta-900 bg-tinta-900 text-white"
                : "border-borde bg-superficie text-tinta-700 hover:border-borde-fuerte"
            )}
          >
            Cuotas sin interés
          </button>

          <button
            type="button"
            onClick={() => setOcultarKits((v) => !v)}
            aria-pressed={ocultarKits}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2",
              ocultarKits
                ? "border-tinta-900 bg-tinta-900 text-white"
                : "border-borde bg-superficie text-tinta-700 hover:border-borde-fuerte"
            )}
          >
            <span
              aria-hidden
              className={cn(
                "relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
                ocultarKits ? "bg-ahorro-600" : "bg-borde-fuerte"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-4 rounded-full bg-white shadow-card transition-transform",
                  ocultarKits ? "translate-x-4" : "translate-x-0.5"
                )}
              />
            </span>
            Ocultar kits
          </button>

          <div
            role="group"
            aria-label="Ordenar ofertas"
            className="ml-auto inline-flex rounded-full border border-borde bg-fondo p-1"
          >
            {sorts.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSortKey(s.key)}
                aria-pressed={sortKey === s.key}
                className={cn(
                  "min-h-8 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600",
                  sortKey === s.key
                    ? "bg-superficie text-tinta-900 shadow-card"
                    : "text-tinta-500 hover:text-tinta-900"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Orden mobile (sin filtros extra: mobile se mantiene) */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 md:hidden">
        <div
          role="group"
          aria-label="Ordenar ofertas"
          className="grid h-10 w-full grid-cols-3 rounded-xl border border-borde bg-fondo p-1"
        >
          {(
            [
              { key: "efectivo" as const, label: "Efectivo" },
              { key: "tarjeta" as const, label: "Tarjeta" },
              { key: "cuotas" as const, label: "Cuotas" },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSortKey(s.key)}
              aria-pressed={sortKey === s.key}
              className={cn(
                "min-h-8 rounded-lg px-3 text-sm font-medium transition-colors",
                sortKey === s.key
                  ? "bg-superficie text-tinta-900 shadow-card"
                  : "text-tinta-500 hover:text-tinta-900"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid min-w-0 gap-3 md:hidden">
        {sorted.map((o) => (
          <li key={o.id} className="min-w-0">
            <PriceCard oferta={o} destacada={o.id === cheapestId} />
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-borde bg-superficie shadow-card md:block">
        <table className="w-full min-w-[56rem] table-fixed border-collapse text-sm">
          <colgroup>
            <col style={{ width: "7.5rem" }} />
            <col />
            <col className="hidden lg:table-column" style={{ width: "4rem" }} />
            <col style={{ width: "6.75rem" }} />
            <col style={{ width: "6.75rem" }} />
            <col style={{ width: "7.25rem" }} />
            <col
              className="hidden lg:table-column"
              style={{ width: "5.75rem" }}
            />
            <col style={{ width: "14.5rem" }} />
          </colgroup>
          <thead>
            <tr className="border-b border-borde bg-fondo text-left text-[11px] uppercase tracking-[0.08em] text-tinta-500">
              <th scope="col" className="px-3 py-3 align-middle font-medium">
                Tienda
              </th>
              <th scope="col" className="px-3 py-3 align-middle font-medium">
                Marca / Modelo
              </th>
              <th
                scope="col"
                className="hidden px-3 py-3 align-middle font-medium lg:table-cell"
              >
                Índice
              </th>
              <th
                scope="col"
                className="px-3 py-3 text-right align-middle font-medium"
              >
                Efectivo
              </th>
              <th
                scope="col"
                className="px-3 py-3 text-right align-middle font-medium"
              >
                Tarjeta
              </th>
              <th scope="col" className="px-3 py-3 align-middle font-medium">
                Cuotas
              </th>
              <th
                scope="col"
                className="hidden px-3 py-3 align-middle font-medium lg:table-cell"
              >
                Coloc.
              </th>
              <th
                scope="col"
                className="px-3 py-3 text-right align-middle font-medium"
              >
                Ir a la tienda
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-sm text-tinta-500"
                >
                  No hay ofertas con esos filtros. Probá otra combinación.
                </td>
              </tr>
            ) : (
              visible.map((o) => {
                const barata = o.id === cheapestId;
                const units = kitUnitsFromTitle(o.marca, o.modelo);
                const kitTag = kitLabel(units);
                return (
                  <tr
                    key={o.id}
                    tabIndex={0}
                    className={cn(
                      "group border-b border-borde transition-colors last:border-0",
                      "hover:bg-accion-50/60 focus-visible:bg-accion-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accion-600",
                      barata &&
                        "bg-ahorro-50/70 shadow-[inset_4px_0_0_var(--ahorro-600)] hover:bg-ahorro-50 focus-visible:bg-ahorro-50"
                    )}
                  >
                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex h-8 items-center rounded-md bg-white px-1.5">
                        <StoreLogo
                          storeId={o.tiendaId}
                          nombre={o.tiendaNombre}
                          size="sm"
                        />
                        <span className="sr-only">{o.tiendaNombre}</span>
                      </div>
                    </td>
                    <td className="min-w-0 px-3 py-2.5 align-middle text-tinta-900">
                      <p
                        className="truncate font-medium"
                        title={displayMarcaModelo(o.marca, o.modelo)}
                      >
                        {displayMarcaModelo(o.marca, o.modelo)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {barata ? (
                          <span className="inline-flex items-center rounded-md bg-ahorro-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                            Mejor precio
                          </span>
                        ) : null}
                        {kitTag ? (
                          <span className="inline-flex items-center rounded-md border border-borde bg-fondo px-1.5 py-0.5 text-[11px] font-semibold text-tinta-700">
                            {kitTag}
                          </span>
                        ) : null}
                        {o.descuento ? (
                          <DiscountBadge kind={o.descuento} />
                        ) : null}
                      </div>
                    </td>
                    <td className="hidden px-3 py-2.5 align-middle font-mono tabular-nums text-tinta-500 lg:table-cell">
                      {o.indice}
                    </td>
                    <td className="px-3 py-2.5 text-right align-middle font-mono font-semibold tabular-nums whitespace-nowrap text-tinta-900">
                      {formatARS(o.precioEfectivo)}
                    </td>
                    <td className="px-3 py-2.5 text-right align-middle font-mono tabular-nums whitespace-nowrap text-tinta-500">
                      {formatARS(o.precioTarjeta)}
                    </td>
                    <td className="px-3 py-2.5 align-middle">
                      <CuotasChip
                        cuotas={o.cuotas}
                        sinInteres={o.cuotasSinInteres}
                        compact
                      />
                    </td>
                    <td className="hidden px-3 py-2.5 align-middle text-tinta-500 lg:table-cell">
                      {o.colocacionGratis ? (
                        <CuotasChip variant="colocacion" compact />
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right align-middle">
                      <a
                        href={outboundHref(o)}
                        target="_blank"
                        rel={outboundRel(o)}
                        onClick={() => trackClickTienda(o)}
                        aria-label={`Ver en ${o.tiendaNombre}`}
                        title={`Ver en ${o.tiendaNombre}`}
                        className={cn(
                          "inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-white transition-colors",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2",
                          barata
                            ? "bg-ahorro-600 hover:brightness-95"
                            : "bg-accion-600 hover:bg-accion-700"
                        )}
                      >
                        <span className="min-w-0 truncate">
                          Ver en {o.tiendaNombre}
                        </span>
                        <ArrowUpRight className="size-4 shrink-0" aria-hidden />
                      </a>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!expanded && remaining > 0 ? (
        <div className="mt-4 hidden justify-center md:flex">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-borde bg-superficie px-5 text-sm font-semibold text-tinta-900 transition-colors hover:border-borde-fuerte hover:bg-fondo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accion-600 focus-visible:ring-offset-2"
          >
            Ver más ofertas (
            <span className="font-mono tabular-nums">{remaining}</span>)
          </button>
        </div>
      ) : null}
    </div>
  );
}
