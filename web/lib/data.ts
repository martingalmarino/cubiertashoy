import { unstable_cache } from "next/cache";
import { neon } from "@neondatabase/serverless";
import medidasJson from "@/data/medidas.json";
import ofertasJson from "@/data/ofertas-ejemplo.json";
import vehiclesJson from "@/data/vehicles.json";
import {
  allowExampleFallback,
  databaseUrl,
  mustUseDatabase,
} from "@/lib/data-mode";
import {
  isMarcaIndexable,
  isMedidaIndexable,
  isMedidaMarcaIndexable,
  isRodadoIndexable,
} from "@/lib/indexability";
import { displayMarcaNombre, marcaToSlug } from "@/lib/marca-nombre";
import {
  ACCESSORY_SQL_REGEX,
  filterInStock,
  filterTireOfertas,
  offersForAggregate,
} from "@/lib/oferta-tire";
import { percentile } from "@/lib/stats";
import type {
  AutoMedida,
  DiscountKind,
  HistorialPunto,
  Medida,
  Oferta,
  OfertaEnriquecida,
  Vehicle,
  VehicleSizeOption,
} from "@/lib/types";

export { marcaToSlug } from "@/lib/marca-nombre";
export { MIN_INDEXABLE_OFFERS } from "@/lib/indexability";

const medidas = medidasJson.medidas as Medida[];
const ofertasEjemplo = ofertasJson.ofertas as Oferta[];
const historialEjemplo = ofertasJson.historial as HistorialPunto[];
const vehiclesList = vehiclesJson.vehicles as Vehicle[];

/** ISR / cache de datos de precios: 12 h. */
export const DATA_REVALIDATE_SECONDS = 43_200;

const SNAPSHOT_MAX_AGE_HOURS = 36;
const DISCOUNT_MIN_HISTORY_DAYS = 14;

function hoursSince(date: Date): number {
  return Math.max(0, Math.round((Date.now() - date.getTime()) / 3_600_000));
}

function indiceLabel(
  carga: string | null | undefined,
  vel: string | null | undefined
): string {
  if (carga && vel) return `${carga}${vel}`;
  if (carga) return carga;
  if (vel) return vel;
  return "—";
}

function requireDatabaseUrl(): string {
  const url = databaseUrl();
  if (!url) {
    throw new Error(
      "DATABASE_URL no está definida (requerida en producción; no se publica el seed de ejemplo)"
    );
  }
  return url;
}

type DbOfferRow = {
  product_id: number;
  external_id: string;
  url: string;
  affiliate_url: string | null;
  marca: string;
  modelo: string;
  titulo_original: string | null;
  unidades_por_paquete: number | null;
  indice_carga: string | null;
  indice_velocidad: string | null;
  store_slug: string;
  store_nombre: string;
  size_slug: string;
  captured_at: string | Date;
  precio_unitario_efectivo: number;
  precio_unitario_tarjeta: number;
  precio_lista: number | null;
  cuotas_sin_interes: number | null;
  colocacion_incluida: boolean | null;
  en_stock: boolean | null;
};

type DbHistRow = {
  size_slug: string;
  dia: string | Date;
  mediana: number;
  min: number;
  max: number;
};

function rowToOferta(row: DbOfferRow): Oferta {
  const captured =
    row.captured_at instanceof Date
      ? row.captured_at
      : new Date(row.captured_at);
  const lista = row.precio_lista ?? undefined;
  const precioAnterior =
    lista != null && lista > row.precio_unitario_efectivo ? lista : undefined;
  const cuotas = row.cuotas_sin_interes ?? 0;

  return {
    id: `${row.store_slug}-${row.external_id}`,
    medidaSlug: row.size_slug,
    tiendaId: row.store_slug,
    tiendaNombre: row.store_nombre,
    marca: row.marca,
    modelo: row.modelo,
    indice: indiceLabel(row.indice_carga, row.indice_velocidad),
    precioEfectivo: row.precio_unitario_efectivo,
    precioTarjeta: row.precio_unitario_tarjeta,
    precioAnterior,
    cuotas,
    cuotasSinInteres: cuotas > 0,
    colocacionGratis: Boolean(row.colocacion_incluida),
    url: row.url,
    affiliateUrl: row.affiliate_url ?? undefined,
    actualizadoHaceHoras: hoursSince(captured),
    ejemplo: false,
    tituloOriginal: row.titulo_original ?? undefined,
    // Scrapers ya guardan precio unitario; no re-dividir en filterTireOfertas.
    unidadesPorPaquete: 1,
    kitUnits: row.unidades_por_paquete ?? 1,
    enStock: row.en_stock,
  };
}

/**
 * Una sola query para todas las ofertas recientes.
 * Evita el fan-out de N queries (home/rodado/sitemap) que satura Neon
 * y disparaba el fallback silencioso al JSON de ejemplo.
 */
async function fetchAllOfertasFromDb(): Promise<Oferta[]> {
  const url = requireDatabaseUrl();
  const sql = neon(url);
  const rows = (await sql`
    SELECT DISTINCT ON (p.id)
      p.id AS product_id,
      p.external_id,
      p.url,
      p.affiliate_url,
      p.marca,
      p.modelo,
      p.titulo_original,
      p.unidades_por_paquete,
      p.indice_carga,
      p.indice_velocidad,
      s.slug AS store_slug,
      s.nombre AS store_nombre,
      sz.slug AS size_slug,
      ps.captured_at,
      ps.precio_unitario_efectivo,
      ps.precio_unitario_tarjeta,
      ps.precio_lista,
      ps.cuotas_sin_interes,
      ps.colocacion_incluida,
      ps.en_stock
    FROM price_snapshots ps
    JOIN products p ON p.id = ps.product_id
    JOIN stores s ON s.id = p.store_id
    JOIN sizes sz ON sz.id = p.size_id
    WHERE p.activo = TRUE
      -- to_jsonb: seguro si 0003 aún no corrió (columna ausente → NULL → visible)
      AND (to_jsonb(p)->>'hidden_reason') IS NULL
      AND ps.captured_at > NOW() - (${SNAPSHOT_MAX_AGE_HOURS} * INTERVAL '1 hour')
    ORDER BY p.id, ps.captured_at DESC
  `) as DbOfferRow[];
  return rows.map(rowToOferta);
}

async function fetchHistorialFromDb(slug: string): Promise<HistorialPunto[]> {
  const url = requireDatabaseUrl();
  const sql = neon(url);
  // Historial desde snapshots, excluyendo accesorios (cadenas, etc.).
  // No usamos size_daily_stats acá: esa vista aún puede incluir accesorios
  // hasta el próximo refresh con el filtro en schema.sql.
  const accessoryRe = `(^|[^[:alnum:]])(${ACCESSORY_SQL_REGEX})([^[:alnum:]]|$)`;
  const rows = (await sql`
    SELECT
      sz.slug AS size_slug,
      (ps.captured_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS dia,
      MIN(ps.precio_unitario_efectivo) AS min,
      PERCENTILE_CONT(0.5) WITHIN GROUP (
        ORDER BY ps.precio_unitario_efectivo
      )::INTEGER AS mediana,
      MAX(ps.precio_unitario_efectivo) AS max
    FROM price_snapshots ps
    JOIN products p ON p.id = ps.product_id
    JOIN sizes sz ON sz.id = p.size_id
    WHERE p.activo = TRUE
      AND (to_jsonb(p)->>'hidden_reason') IS NULL
      AND sz.slug = ${slug}
      AND COALESCE(ps.en_stock, TRUE) = TRUE
      AND NOT (
        COALESCE(p.titulo_original, '') ~* ${accessoryRe}
        OR COALESCE(p.modelo, '') ~* ${accessoryRe}
        OR COALESCE(p.marca, '') ~* ${accessoryRe}
      )
    GROUP BY
      sz.slug,
      (ps.captured_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date
    ORDER BY dia ASC
  `) as DbHistRow[];

  return rows.map((r) => {
    const dia =
      r.dia instanceof Date
        ? r.dia.toISOString().slice(0, 10)
        : String(r.dia).slice(0, 10);
    return {
      medidaSlug: r.size_slug,
      fecha: dia,
      mediana: Number(r.mediana),
      min: Number(r.min),
      max: Number(r.max),
      ejemplo: false as const,
    };
  });
}

function allOfertasFromJson(): Oferta[] {
  return [...ofertasEjemplo];
}

function historialFromJson(slug: string): HistorialPunto[] {
  return historialEjemplo
    .filter((h) => h.medidaSlug === slug)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Carga ofertas: DB obligatoria en prod; ejemplo solo en local sin modo estricto. */
async function loadAllOfertas(): Promise<Oferta[]> {
  if (mustUseDatabase() && !databaseUrl()) {
    requireDatabaseUrl();
  }
  if (databaseUrl()) {
    try {
      return await fetchAllOfertasFromDb();
    } catch (err) {
      console.error("[data] fetchAllOfertasFromDb falló", err);
      if (!allowExampleFallback()) throw err;
    }
  }
  if (!allowExampleFallback()) {
    throw new Error("Sin DATABASE_URL en producción: no se publica el ejemplo");
  }
  return allOfertasFromJson();
}

async function loadOfertasForSlug(slug: string): Promise<Oferta[]> {
  // Preferir el cache bulk (una query) para no saturar Neon.
  const all = await cachedAllOfertas();
  return all.filter((o) => o.medidaSlug === slug);
}

async function loadHistorial(slug: string): Promise<HistorialPunto[]> {
  if (mustUseDatabase() && !databaseUrl()) {
    requireDatabaseUrl();
  }
  if (databaseUrl()) {
    try {
      return await fetchHistorialFromDb(slug);
    } catch (err) {
      console.error("[data] fetchHistorialFromDb falló", err);
      if (!allowExampleFallback()) throw err;
    }
  }
  if (!allowExampleFallback()) {
    throw new Error("Sin DATABASE_URL en producción: no se publica el ejemplo");
  }
  return historialFromJson(slug);
}

const cachedAllOfertas = () =>
  unstable_cache(
    loadAllOfertas,
    ["ofertas-all"],
    {
      revalidate: DATA_REVALIDATE_SECONDS,
      tags: ["ofertas", "precios"],
    }
  )();

const cachedHistorial = (slug: string) =>
  unstable_cache(
    async () => loadHistorial(slug),
    ["historial", slug],
    {
      revalidate: DATA_REVALIDATE_SECONDS,
      tags: ["historial", `medida:${slug}`, "precios"],
    }
  )();

function toOfertasEnriquecidas(
  raw: Oferta[],
  hist90: HistorialPunto[] = []
): OfertaEnriquecida[] {
  return filterTireOfertas(raw)
    .map((o) => ({
      ...o,
      descuento:
        hist90.length > 0
          ? classifyDiscount(o.precioAnterior, hist90)
          : (null as DiscountKind),
    }))
    .sort((a, b) => a.precioEfectivo - b.precioEfectivo);
}

export function getMedidas(): Medida[] {
  return [...medidas].sort((a, b) => a.prioridad - b.prioridad);
}

export function getMedida(slug: string): Medida | undefined {
  return medidas.find((m) => m.slug === slug);
}

export async function getHistorial(slug: string): Promise<HistorialPunto[]> {
  return cachedHistorial(slug);
}

/**
 * Inflado si precio_anterior > p75 del historial de 90 días.
 * Sin badge si hay menos de 14 días de historial.
 */
export function classifyDiscount(
  precioAnterior: number | undefined,
  historial90: HistorialPunto[]
): DiscountKind {
  if (precioAnterior == null) return null;
  if (historial90.length < DISCOUNT_MIN_HISTORY_DAYS) return null;
  const p75 = percentile(
    historial90.map((h) => h.mediana),
    0.75
  );
  if (p75 == null) return null;
  return precioAnterior > p75 ? "inflado" : "real";
}

/**
 * Ofertas de neumático para una medida, sin historial (descuento=null).
 * Misma fuente/filtro que /medida: usar en home, rodado, índices y sitemap.
 */
export async function getOfertasBasicas(
  slug: string
): Promise<OfertaEnriquecida[]> {
  const raw = await loadOfertasForSlug(slug);
  return toOfertasEnriquecidas(raw);
}

/**
 * Ofertas con clasificación de descuento (necesita historial).
 * Para páginas de detalle (/medida, /auto) donde se muestra el badge.
 */
export async function getOfertas(slug: string): Promise<OfertaEnriquecida[]> {
  const [raw, hist] = await Promise.all([
    loadOfertasForSlug(slug),
    cachedHistorial(slug),
  ]);
  return toOfertasEnriquecidas(raw, hist.slice(-90));
}

export async function getPrecioDesde(slug: string): Promise<number | null> {
  const list = filterInStock(await getOfertasBasicas(slug));
  if (list.length === 0) return null;
  return Math.min(...list.map((o) => o.precioEfectivo));
}

/** Variación semanal aproximada vs mediana de hace 7 días. */
export async function getVariacionSemanal(slug: string): Promise<number | null> {
  const hist = await getHistorial(slug);
  if (hist.length < 8) return null;
  const hoy = hist[hist.length - 1]!;
  const hace7 = hist[hist.length - 8]!;
  if (hace7.mediana === 0) return null;
  return ((hoy.mediana - hace7.mediana) / hace7.mediana) * 100;
}

export function getMedidasPopulares(limit = 6): Medida[] {
  return getMedidas().slice(0, limit);
}

export type MedidaCardData = Medida & {
  precioDesde: number | null;
  variacionSemanal: number | null;
};

export async function getMedidasMasBuscadas(
  limit = 8
): Promise<MedidaCardData[]> {
  const base = getMedidas().slice(0, limit);
  return Promise.all(
    base.map(async (m) => ({
      ...m,
      precioDesde: await getPrecioDesde(m.slug),
      variacionSemanal: await getVariacionSemanal(m.slug),
    }))
  );
}

export type MedidaResumen = {
  medianaHoy: number | null;
  minimo90d: number | null;
  tendencia30d: number | null;
  ofertasCount: number;
  tiendasCount: number;
  actualizadoHaceHoras: number | null;
};

export async function getMedidaResumen(slug: string): Promise<MedidaResumen> {
  const [of, hist] = await Promise.all([
    getOfertasBasicas(slug),
    getHistorial(slug),
  ]);
  const hoy = hist[hist.length - 1] ?? null;
  const hist90 = hist.slice(-90);
  const hist30 = hist.slice(-30);
  const hace30 = hist30[0] ?? null;

  let tendencia30d: number | null = null;
  if (hoy && hace30 && hace30.mediana > 0) {
    tendencia30d = ((hoy.mediana - hace30.mediana) / hace30.mediana) * 100;
  }

  const minimo90d =
    hist90.length > 0 ? Math.min(...hist90.map((h) => h.min)) : null;

  const forCounts = offersForAggregate(of);
  const tiendas = new Set(forCounts.map((o) => o.tiendaId));
  const actualizadoHaceHoras =
    of.length > 0
      ? Math.min(...of.map((o) => o.actualizadoHaceHoras))
      : null;

  return {
    medianaHoy: hoy?.mediana ?? null,
    minimo90d,
    tendencia30d,
    ofertasCount: forCounts.length,
    tiendasCount: tiendas.size,
    actualizadoHaceHoras,
  };
}

/** Mismo rodado, ±10 ancho o ±5 perfil (excluye la actual). */
export function getMedidasParecidas(slug: string, limit = 6): Medida[] {
  const actual = getMedida(slug);
  if (!actual) return [];
  return getMedidas()
    .filter((m) => {
      if (m.slug === slug) return false;
      if (m.rodado !== actual.rodado) return false;
      const dAncho = Math.abs(m.ancho - actual.ancho);
      const dPerfil = Math.abs(m.perfil - actual.perfil);
      return dAncho <= 10 || dPerfil <= 5;
    })
    .slice(0, limit);
}

export function getVehicles(): Vehicle[] {
  return [...vehiclesList].sort((a, b) => {
    const m = a.marca.localeCompare(b.marca, "es");
    if (m !== 0) return m;
    return a.modelo.localeCompare(b.modelo, "es");
  });
}

export function getVehicle(slug: string): Vehicle | undefined {
  return vehiclesList.find((v) => v.slug === slug);
}

/** Orden editorial de modelos frecuentes en AR (solo si existen en vehicles.json). */
const AUTOS_POPULARES_SLUGS = [
  "chevrolet-onix",
  "fiat-cronos",
  "volkswagen-gol-trend",
  "toyota-hilux",
  "volkswagen-amarok",
  "ford-ecosport",
  "renault-sandero",
  "peugeot-208",
  "chevrolet-s10",
  "ford-ranger",
  "chevrolet-prisma",
  "renault-logan",
] as const;

export type AutoPopular = {
  slug: string;
  marca: string;
  modelo: string;
  medidaSlug: string;
  medidaLabel: string;
};

/** 8–12 autos del seed, con su medida original/habitual. */
export function getAutosPopulares(limit = 12): AutoPopular[] {
  const bySlug = new Map(vehiclesList.map((v) => [v.slug, v]));
  const out: AutoPopular[] = [];
  for (const slug of AUTOS_POPULARES_SLUGS) {
    if (out.length >= limit) break;
    const v = bySlug.get(slug);
    if (!v || v.sizes.length === 0) continue;
    const size = pickDefaultVehicleSize(v, null, null);
    out.push({
      slug: v.slug,
      marca: v.marca,
      modelo: v.modelo,
      medidaSlug: size.medidaSlug,
      medidaLabel: size.medidaLabel,
    });
  }
  return out;
}

export function getVehiclesByMarca(): { marca: string; vehicles: Vehicle[] }[] {
  const map = new Map<string, Vehicle[]>();
  for (const v of getVehicles()) {
    const list = map.get(v.marca) ?? [];
    list.push(v);
    map.set(v.marca, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "es"))
    .map(([marca, vs]) => ({ marca, vehicles: vs }));
}

/** Opciones de marca/modelo para el combobox "Por auto". */
export function getVehicleSearchIndex(): {
  slug: string;
  marca: string;
  modelo: string;
  label: string;
}[] {
  return getVehicles().map((v) => ({
    slug: v.slug,
    marca: v.marca,
    modelo: v.modelo,
    label: `${v.marca} ${v.modelo}`,
  }));
}

export function pickDefaultVehicleSize(
  vehicle: Vehicle,
  version?: string | null,
  anio?: number | null
): VehicleSizeOption {
  let candidates = vehicle.sizes;
  if (version) {
    const byVersion = candidates.filter(
      (s) => (s.version ?? "").toLowerCase() === version.toLowerCase()
    );
    if (byVersion.length) candidates = byVersion;
  }
  if (anio != null) {
    const byYear = candidates.filter((s) => {
      const from = s.anioDesde ?? 0;
      const to = s.anioHasta ?? 9999;
      return anio >= from && anio <= to;
    });
    if (byYear.length) candidates = byYear;
  }
  return (
    candidates.find((s) => s.original) ??
    candidates[0] ??
    vehicle.sizes[0]!
  );
}

export function getAutosPorMedida(slug: string): AutoMedida[] {
  const out: AutoMedida[] = [];
  for (const v of vehiclesList) {
    for (const s of v.sizes) {
      if (s.medidaSlug !== slug) continue;
      out.push({
        marca: v.marca,
        modelo: v.modelo,
        version: s.version,
        anioDesde: s.anioDesde,
        anioHasta: s.anioHasta,
        medidaLabel: s.medidaLabel,
        medidaSlug: s.medidaSlug,
        fuente: s.fuente,
        estado: s.estado,
        vehicleSlug: v.slug,
      });
    }
  }
  return out;
}

/** true si las ofertas vienen del seed JSON de ejemplo. */
export function isExampleData(ofertas: Oferta[]): boolean {
  return ofertas.length > 0 && ofertas.every((o) => o.ejemplo === true);
}

export function ofertaMarcaSlug(o: Oferta): string {
  return marcaToSlug(o.marca);
}

export async function getAllOfertas(): Promise<OfertaEnriquecida[]> {
  const all = await cachedAllOfertas();
  return toOfertasEnriquecidas(all);
}

export async function getOfertasByMarca(
  marcaSlug: string
): Promise<OfertaEnriquecida[]> {
  const all = await getAllOfertas();
  return all
    .filter((o) => ofertaMarcaSlug(o) === marcaSlug)
    .sort((a, b) => a.precioEfectivo - b.precioEfectivo);
}

export async function getOfertasByMedidaAndMarca(
  medidaSlug: string,
  marcaSlug: string
): Promise<OfertaEnriquecida[]> {
  const ofertas = await getOfertas(medidaSlug);
  return ofertas.filter((o) => ofertaMarcaSlug(o) === marcaSlug);
}

export async function getMarcaCatalog(): Promise<
  {
    slug: string;
    nombre: string;
    ofertasCount: number;
    modelos: string[];
    medidas: { slug: string; label: string; precioDesde: number; count: number }[];
    precioMin: number;
    precioMax: number;
  }[]
> {
  const all = await getAllOfertas();
  const byMarca = new Map<string, OfertaEnriquecida[]>();
  for (const o of all) {
    const slug = ofertaMarcaSlug(o);
    if (!slug) continue;
    const list = byMarca.get(slug) ?? [];
    list.push(o);
    byMarca.set(slug, list);
  }

  const out = [];
  for (const [slug, ofertas] of byMarca) {
    const agg = offersForAggregate(ofertas);
    const modelos = [
      ...new Set(ofertas.map((o) => o.modelo).filter((m) => m && m !== "—")),
    ].sort((a, b) => a.localeCompare(b, "es"));
    const byMedida = new Map<string, OfertaEnriquecida[]>();
    for (const o of ofertas) {
      const list = byMedida.get(o.medidaSlug) ?? [];
      list.push(o);
      byMedida.set(o.medidaSlug, list);
    }
    const medidas = [...byMedida.entries()]
      .map(([mslug, list]) => {
        const medida = getMedida(mslug);
        const stock = filterInStock(list);
        const priced = stock.length > 0 ? stock : list;
        return {
          slug: mslug,
          label: medida?.label ?? mslug,
          precioDesde: Math.min(...priced.map((o) => o.precioEfectivo)),
          count: offersForAggregate(list).length,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label, "es"));

    const pricedAgg = agg.length > 0 ? agg : ofertas;
    out.push({
      slug,
      nombre: displayMarcaNombre(slug, ofertas[0]!.marca),
      // Conteo deduplicado (misma fuente que /marca y el sitemap).
      ofertasCount: agg.length,
      modelos,
      medidas,
      precioMin: Math.min(...pricedAgg.map((o) => o.precioEfectivo)),
      precioMax: Math.max(...pricedAgg.map((o) => o.precioEfectivo)),
    });
  }
  return out.sort((a, b) => b.ofertasCount - a.ofertasCount);
}

/**
 * Medidas con al menos 1 oferta de neumático (conteo deduplicado).
 * Sin ofertas → página 200 + noindex y fuera del sitemap.
 */
export async function getIndexableMedidaSlugs(): Promise<string[]> {
  const all = await getAllOfertas();
  const bySlug = new Map<string, OfertaEnriquecida[]>();
  for (const o of all) {
    const list = bySlug.get(o.medidaSlug) ?? [];
    list.push(o);
    bySlug.set(o.medidaSlug, list);
  }
  return getMedidas()
    .filter((m) =>
      isMedidaIndexable(offersForAggregate(bySlug.get(m.slug) ?? []).length)
    )
    .map((m) => m.slug);
}

export type ActiveStore = { slug: string; nombre: string };

async function fetchActiveStoresFromDb(): Promise<ActiveStore[]> {
  const url = requireDatabaseUrl();
  const sql = neon(url);
  const rows = (await sql`
    SELECT DISTINCT s.slug, s.nombre
    FROM stores s
    JOIN products p ON p.store_id = s.id
    JOIN price_snapshots ps ON ps.product_id = p.id
    WHERE s.activo = TRUE
      AND p.activo = TRUE
      AND (to_jsonb(p)->>'hidden_reason') IS NULL
      AND ps.captured_at > NOW() - (${SNAPSHOT_MAX_AGE_HOURS} * INTERVAL '1 hour')
    ORDER BY s.nombre ASC
  `) as { slug: string; nombre: string }[];
  return rows.map((r) => ({ slug: r.slug, nombre: r.nombre }));
}

/** Tiendas activas con oferta reciente (fuente de verdad para “N tiendas”). */
export async function getActiveStores(): Promise<ActiveStore[]> {
  const cached = unstable_cache(
    async () => {
      if (mustUseDatabase() || databaseUrl()) {
        try {
          const fromDb = await fetchActiveStoresFromDb();
          if (fromDb.length > 0) return fromDb;
        } catch (err) {
          console.error("[data] fetchActiveStoresFromDb falló", err);
          if (!allowExampleFallback()) throw err;
        }
      } else if (mustUseDatabase()) {
        requireDatabaseUrl();
      }
      // Fallback local: tiendas que aparecen en ofertas (JSON de ejemplo).
      const all = await getAllOfertas();
      const map = new Map<string, string>();
      for (const o of all) {
        if (!map.has(o.tiendaId)) map.set(o.tiendaId, o.tiendaNombre);
      }
      return [...map.entries()]
        .map(([slug, nombre]) => ({ slug, nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    },
    ["active-stores"],
    { revalidate: DATA_REVALIDATE_SECONDS, tags: ["precios", "ofertas"] }
  );
  return cached();
}

export async function getActiveStoresCount(): Promise<number> {
  return (await getActiveStores()).length;
}

/** Marcas indexables (misma regla que /marca/[slug] y el sitemap). */
export async function getIndexableMarcas(): Promise<
  Awaited<ReturnType<typeof getMarcaCatalog>>
> {
  const catalog = await getMarcaCatalog();
  return catalog.filter((m) => isMarcaIndexable(m.ofertasCount));
}

export async function getIndexableMarcaSlugs(): Promise<string[]> {
  const marcas = await getIndexableMarcas();
  return marcas.map((m) => m.slug);
}

/**
 * Pares medida+marca indexables.
 * El conteo es siempre el deduplicado (`offersForAggregate`): misma fuente
 * que `isMedidaMarcaIndexable` en la página y el sitemap.
 */
export async function getIndexableMedidaMarcaPairs(): Promise<
  { slug: string; marca: string }[]
> {
  const pairs: { slug: string; marca: string }[] = [];
  const all = await getAllOfertas();
  const byMedida = new Map<string, OfertaEnriquecida[]>();
  for (const o of all) {
    const list = byMedida.get(o.medidaSlug) ?? [];
    list.push(o);
    byMedida.set(o.medidaSlug, list);
  }
  for (const m of getMedidas()) {
    const ofertas = byMedida.get(m.slug) ?? [];
    const byMarca = new Map<string, OfertaEnriquecida[]>();
    for (const o of ofertas) {
      const ms = ofertaMarcaSlug(o);
      const list = byMarca.get(ms) ?? [];
      list.push(o);
      byMarca.set(ms, list);
    }
    for (const [marca, list] of byMarca) {
      if (isMedidaMarcaIndexable(offersForAggregate(list).length)) {
        pairs.push({ slug: m.slug, marca });
      }
    }
  }
  return pairs;
}

export async function getMarcasEnMedida(
  medidaSlug: string
): Promise<{ slug: string; nombre: string; count: number; precioDesde: number }[]> {
  const ofertas = await getOfertasBasicas(medidaSlug);
  const map = new Map<string, OfertaEnriquecida[]>();
  for (const o of ofertas) {
    const s = ofertaMarcaSlug(o);
    const list = map.get(s) ?? [];
    list.push(o);
    map.set(s, list);
  }
  return [...map.entries()]
    .map(([slug, list]) => {
      const agg = offersForAggregate(list);
      const priced = agg.length > 0 ? agg : list;
      return {
        slug,
        nombre: displayMarcaNombre(slug, list[0]!.marca),
        count: agg.length || list.length,
        precioDesde: Math.min(...priced.map((o) => o.precioEfectivo)),
      };
    })
    .sort((a, b) => a.precioDesde - b.precioDesde);
}

export const RODADOS = [13, 14, 15, 16, 17, 18] as const;

export async function getMedidasPorRodado(
  rodado: number
): Promise<(MedidaCardData & { ofertasCount: number })[]> {
  const list = getMedidas().filter((m) => m.rodado === rodado);
  const all = await getAllOfertas();
  const bySlug = new Map<string, OfertaEnriquecida[]>();
  for (const o of all) {
    const bucket = bySlug.get(o.medidaSlug) ?? [];
    bucket.push(o);
    bySlug.set(o.medidaSlug, bucket);
  }
  return Promise.all(
    list.map(async (m) => {
      const ofertas = bySlug.get(m.slug) ?? [];
      const agg = offersForAggregate(ofertas);
      return {
        ...m,
        precioDesde: agg[0]?.precioEfectivo ?? null,
        variacionSemanal: null,
        ofertasCount: agg.length,
      };
    })
  );
}

export async function getIndexableRodados(): Promise<number[]> {
  const out: number[] = [];
  for (const n of RODADOS) {
    const medidasRodado = await getMedidasPorRodado(n);
    const total = medidasRodado.reduce((acc, m) => acc + m.ofertasCount, 0);
    if (isRodadoIndexable(total)) out.push(n);
  }
  return out;
}

export async function getOfertasConCuotas(
  medidaSlug?: string
): Promise<OfertaEnriquecida[]> {
  const source = medidaSlug
    ? await getOfertasBasicas(medidaSlug)
    : await getAllOfertas();
  return source
    .filter((o) => o.cuotasSinInteres && o.cuotas >= 3)
    .sort((a, b) => {
      if (b.cuotas !== a.cuotas) return b.cuotas - a.cuotas;
      return a.precioEfectivo - b.precioEfectivo;
    });
}

async function fetchLastSnapshotAt(): Promise<string | null> {
  if (!databaseUrl()) {
    if (mustUseDatabase()) requireDatabaseUrl();
    return null;
  }
  try {
    const sql = neon(requireDatabaseUrl());
    const rows = (await sql`
      SELECT MAX(captured_at) AS last_at FROM price_snapshots
    `) as { last_at: string | Date | null }[];
    const raw = rows[0]?.last_at;
    if (!raw) return null;
    const d = raw instanceof Date ? raw : new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  } catch (err) {
    console.error("[data] getLastSnapshotAt falló", err);
    if (!allowExampleFallback()) throw err;
    return null;
  }
}

/** Último snapshot global (para sitemap lastModified). */
export async function getLastSnapshotAt(): Promise<Date | null> {
  const cached = unstable_cache(
    fetchLastSnapshotAt,
    ["last-snapshot-at"],
    { revalidate: DATA_REVALIDATE_SECONDS, tags: ["precios"] }
  );
  const iso = await cached();
  return iso ? new Date(iso) : null;
}

async function fetchLastSnapshotByMedida(): Promise<[string, string][]> {
  if (!databaseUrl()) {
    if (mustUseDatabase()) requireDatabaseUrl();
    return [];
  }
  try {
    const sql = neon(requireDatabaseUrl());
    const rows = (await sql`
      SELECT sz.slug, MAX(ps.captured_at) AS last_at
      FROM price_snapshots ps
      JOIN products p ON p.id = ps.product_id
      JOIN sizes sz ON sz.id = p.size_id
      WHERE p.activo = TRUE
        AND (to_jsonb(p)->>'hidden_reason') IS NULL
      GROUP BY sz.slug
    `) as { slug: string; last_at: string | Date }[];
    const out: [string, string][] = [];
    for (const r of rows) {
      const d = r.last_at instanceof Date ? r.last_at : new Date(r.last_at);
      if (!Number.isNaN(d.getTime())) out.push([r.slug, d.toISOString()]);
    }
    return out;
  } catch (err) {
    console.error("[data] getLastSnapshotByMedida falló", err);
    if (!allowExampleFallback()) throw err;
    return [];
  }
}

/** lastModified por medida (slug → Date). */
export async function getLastSnapshotByMedida(): Promise<Map<string, Date>> {
  const cached = unstable_cache(
    fetchLastSnapshotByMedida,
    ["last-snapshot-by-medida"],
    { revalidate: DATA_REVALIDATE_SECONDS, tags: ["precios"] }
  );
  const pairs = await cached();
  return new Map(pairs.map(([slug, iso]) => [slug, new Date(iso)]));
}

async function fetchLastSnapshotByMarca(): Promise<[string, string][]> {
  if (!databaseUrl()) {
    if (mustUseDatabase()) requireDatabaseUrl();
    return [];
  }
  try {
    const sql = neon(requireDatabaseUrl());
    const rows = (await sql`
      SELECT p.marca, MAX(ps.captured_at) AS last_at
      FROM price_snapshots ps
      JOIN products p ON p.id = ps.product_id
      WHERE p.activo = TRUE
        AND (to_jsonb(p)->>'hidden_reason') IS NULL
      GROUP BY p.marca
    `) as { marca: string; last_at: string | Date }[];
    const bySlug = new Map<string, number>();
    for (const r of rows) {
      const slug = marcaToSlug(r.marca);
      if (!slug) continue;
      const d = r.last_at instanceof Date ? r.last_at : new Date(r.last_at);
      if (Number.isNaN(d.getTime())) continue;
      const prev = bySlug.get(slug) ?? 0;
      if (d.getTime() > prev) bySlug.set(slug, d.getTime());
    }
    return [...bySlug.entries()].map(([slug, ms]) => [
      slug,
      new Date(ms).toISOString(),
    ]);
  } catch (err) {
    console.error("[data] getLastSnapshotByMarca falló", err);
    if (!allowExampleFallback()) throw err;
    return [];
  }
}

/** lastModified por marca (slug → Date). */
export async function getLastSnapshotByMarca(): Promise<Map<string, Date>> {
  const cached = unstable_cache(
    fetchLastSnapshotByMarca,
    ["last-snapshot-by-marca"],
    { revalidate: DATA_REVALIDATE_SECONDS, tags: ["precios"] }
  );
  const pairs = await cached();
  return new Map(pairs.map(([slug, iso]) => [slug, new Date(iso)]));
}
