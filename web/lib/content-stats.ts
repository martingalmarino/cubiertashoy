import {
  getActiveStores,
  getActiveStoresCount,
  getAllOfertas,
  getIndexableMarcas,
  getLastSnapshotAt,
  getLastSnapshotByMarca,
  getMarcaCatalog,
  getMedida,
  getMedidas,
  getOfertas,
  getOfertasByMarca,
  getOfertasConCuotas,
  getPrecioDesde,
} from "@/lib/data";
import { formatARS, median } from "@/lib/format";
import { fechaActualizacionCopy, mesInformeLabel } from "@/lib/fecha-copy";
import {
  displayMarcaNombre,
  displayModeloNombre,
} from "@/lib/marca-nombre";

/** Fallback estable en prerender cuando no hay snapshot (datos de ejemplo). */
const FECHA_FALLBACK = new Date("2026-12-25T15:00:00.000Z");

const FATE_PIRELLI_MEDIDAS = [
  "175-65-r14",
  "175-70-r14",
  "185-65-r14",
  "185-60-r15",
  "185-65-r15",
] as const;

const INFORME_MEDIDAS = [
  "175-65-r14",
  "175-70-r14",
  "185-65-r15",
  "185-70-r14",
  "195-55-r16",
  "205-55-r16",
  "205-65-r15",
  "245-65-r17",
  "265-65-r17",
] as const;

const INFORME_MARCAS = [
  "pirelli",
  "fate",
  "firestone",
  "xbri",
  "goodyear",
] as const;

const INFORME_MARCA_MEDIDAS = [
  "175-65-r14",
  "185-65-r15",
  "185-70-r14",
  "205-55-r16",
] as const;

export type FatePirelliRow = {
  slug: string;
  label: string;
  fateDesde: number | null;
  pirelliDesde: number | null;
  masBarata: string | null;
  diferencia: number | null;
};

export async function getFatePirelliRows(): Promise<FatePirelliRow[]> {
  const rows: FatePirelliRow[] = [];
  for (const slug of FATE_PIRELLI_MEDIDAS) {
    const ofertas = await getOfertas(slug);
    const fate = ofertas.filter((o) => o.marca.toLowerCase() === "fate");
    const pirelli = ofertas.filter((o) =>
      o.marca.toLowerCase().includes("pirelli")
    );
    const fateDesde =
      fate.length > 0
        ? Math.min(...fate.map((o) => o.precioEfectivo))
        : null;
    const pirelliDesde =
      pirelli.length > 0
        ? Math.min(...pirelli.map((o) => o.precioEfectivo))
        : null;
    if (fateDesde == null || pirelliDesde == null) continue;
    const masBarata =
      fateDesde === pirelliDesde
        ? "Empate"
        : fateDesde < pirelliDesde
          ? "Fate"
          : "Pirelli";
    rows.push({
      slug,
      label: getMedida(slug)?.label ?? slug,
      fateDesde,
      pirelliDesde,
      masBarata,
      diferencia: Math.abs(fateDesde - pirelliDesde),
    });
  }
  return rows;
}

export async function getCuotasResumen() {
  const [ofertas, lastSnap] = await Promise.all([
    getOfertasConCuotas(),
    getLastSnapshotAt(),
  ]);
  const cuotasMax =
    ofertas.length > 0 ? Math.max(...ofertas.map((o) => o.cuotas)) : null;
  return {
    nOfertas: ofertas.length,
    cuotasMax,
    fecha: fechaActualizacionCopy(lastSnap ?? FECHA_FALLBACK),
    ofertas,
  };
}

export type CuotasMedidaRow = {
  slug: string;
  label: string;
  nOfertas: number;
  cuotasMax: number;
  precioMin: number;
};

export async function getCuotasPorMedida(
  limit = 8
): Promise<CuotasMedidaRow[]> {
  const ofertas = await getOfertasConCuotas();
  const by = new Map<string, typeof ofertas>();
  for (const o of ofertas) {
    const list = by.get(o.medidaSlug) ?? [];
    list.push(o);
    by.set(o.medidaSlug, list);
  }
  return [...by.entries()]
    .map(([slug, list]) => ({
      slug,
      label: getMedida(slug)?.label ?? slug,
      nOfertas: list.length,
      cuotasMax: Math.max(...list.map((o) => o.cuotas)),
      precioMin: Math.min(...list.map((o) => o.precioEfectivo)),
    }))
    .sort((a, b) => b.nOfertas - a.nOfertas)
    .slice(0, limit);
}

export async function getInformeStats() {
  const [all, stores, marcas, cuotas, lastSnap] = await Promise.all([
    getAllOfertas(),
    getActiveStores(),
    getIndexableMarcas(),
    getOfertasConCuotas(),
    getLastSnapshotAt(),
  ]);
  // Mes del informe = último snapshot (estable en prerender; evita `new Date()`).
  const mesRef = lastSnap ?? FECHA_FALLBACK;
  // Sin mes anterior en datos → no hay variación mensual todavía.
  const tieneVariacionMensual = false;

  const medidaRows = [];
  for (const slug of INFORME_MEDIDAS) {
    const ofertas = await getOfertas(slug);
    if (ofertas.length === 0) continue;
    const precios = ofertas.map((o) => o.precioEfectivo);
    const byMarca = new Map<string, number>();
    for (const o of ofertas) {
      const cur = byMarca.get(o.marca) ?? Infinity;
      if (o.precioEfectivo < cur) byMarca.set(o.marca, o.precioEfectivo);
    }
    let marcaMasBarata: string | null = null;
    let min = Infinity;
    for (const [nombre, p] of byMarca) {
      if (p < min) {
        min = p;
        marcaMasBarata = displayMarcaNombre(nombre, nombre);
      }
    }
    medidaRows.push({
      slug,
      label: getMedida(slug)?.label ?? slug,
      precioMin: Math.min(...precios),
      mediana: median(precios),
      marcaMasBarata,
      variacionPct: null as string | null,
    });
  }

  const marcaMedida: Record<string, Record<string, number | null>> = {};
  for (const marca of INFORME_MARCAS) {
    marcaMedida[marca] = {};
    const ofMarca = await getOfertasByMarca(marca);
    for (const ms of INFORME_MARCA_MEDIDAS) {
      const list = ofMarca.filter((o) => o.medidaSlug === ms);
      marcaMedida[marca]![ms] =
        list.length > 0
          ? Math.min(...list.map((o) => o.precioEfectivo))
          : null;
    }
  }

  const autos = [
    {
      href: "/auto/volkswagen-gol-trend",
      label: "Volkswagen Gol Trend",
      medidaSlug: "175-70-r14",
    },
    {
      href: "/auto/fiat-cronos",
      label: "Fiat Cronos 1.3",
      medidaSlug: "185-65-r15",
    },
    {
      href: "/auto/ford-ecosport",
      label: "Ford EcoSport",
      medidaSlug: "205-65-r15",
    },
    {
      href: "/auto/toyota-hilux",
      label: "Toyota Hilux",
      medidaSlug: "265-65-r17",
    },
    {
      href: "/auto/fiat-siena",
      label: "Fiat Siena",
      medidaSlug: "175-65-r14",
    },
  ] as const;

  const autoRows = [];
  for (const a of autos) {
    const desde = await getPrecioDesde(a.medidaSlug);
    autoRows.push({
      ...a,
      medidaLabel: getMedida(a.medidaSlug)?.label ?? a.medidaSlug,
      precioMin: desde,
    });
  }

  return {
    mesInforme: mesInformeLabel(mesRef),
    fecha: fechaActualizacionCopy(lastSnap ?? FECHA_FALLBACK),
    nTiendas: stores.length,
    listaTiendas: stores.map((s) => s.nombre).join(", "),
    nMarcas: marcas.length,
    nMedidas: getMedidas().length,
    nOfertas: all.length,
    medidaRows,
    marcaMedida,
    autoRows,
    nOfertasCuotas: cuotas.length,
    cuotasMax:
      cuotas.length > 0 ? Math.max(...cuotas.map((o) => o.cuotas)) : null,
    tieneVariacionMensual,
  };
}

export async function marcaCopyVars(slug: string) {
  const [catalog, nTiendas, indexables, byMarcaSnap, lastSnap] =
    await Promise.all([
      getMarcaCatalog(),
      getActiveStoresCount(),
      getIndexableMarcas(),
      getLastSnapshotByMarca(),
      getLastSnapshotAt(),
    ]);
  const sorted = [...catalog].sort((a, b) => b.ofertasCount - a.ofertasCount);
  const marca = catalog.find((m) => m.slug === slug);
  if (!marca) return null;

  const rank = sorted.findIndex((m) => m.slug === slug);
  const snap = byMarcaSnap.get(slug) ?? lastSnap ?? FECHA_FALLBACK;

  const vars: Record<string, string | null> = {
    precio_min_marca: formatARS(marca.precioMin),
    precio_max_marca: formatARS(marca.precioMax),
    n_ofertas_marca: String(marca.ofertasCount),
    n_medidas_marca: String(marca.medidas.length),
    n_tiendas: String(nTiendas),
    n_tiendas_marca: String(nTiendas),
    n_marcas: String(indexables.length),
    fecha_actualizacion: fechaActualizacionCopy(snap),
    modelos_marca:
      marca.modelos.length > 0
        ? marca.modelos
            .slice(0, 12)
            .map((m) => displayModeloNombre(marca.nombre, m))
            .join(", ")
        : null,
    mas_ofertas: rank === 0 ? "1" : "0",
    segunda_mas_ofertas: rank === 1 ? "1" : "0",
  };

  // Precios por medida popular de la marca
  for (const m of marca.medidas.slice(0, 12)) {
    const key = m.slug.replace(/-/g, "_");
    vars[`precio_min_${slug}_${key}`] = formatARS(m.precioDesde);
    const globalDesde = await getPrecioDesde(m.slug);
    vars[`precio_min_${key}`] =
      globalDesde != null ? formatARS(globalDesde) : null;
  }

  return { marca, vars, rank };
}

export async function hubMarcaCopyVars() {
  const [marcas, nTiendas, lastSnap] = await Promise.all([
    getIndexableMarcas(),
    getActiveStoresCount(),
    getLastSnapshotAt(),
  ]);
  return {
    vars: {
      n_marcas: String(marcas.length),
      n_tiendas: String(nTiendas),
      fecha_actualizacion: fechaActualizacionCopy(lastSnap ?? FECHA_FALLBACK),
    } as Record<string, string | null>,
    marcas,
  };
}
