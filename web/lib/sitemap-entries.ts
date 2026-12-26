import type { MetadataRoute } from "next";
import { listGuias } from "@/content/guias";
import { getAutoCopy } from "@/content/autos";
import {
  getIndexableMarcaSlugs,
  getIndexableMedidaMarcaPairs,
  getIndexableMedidaSlugs,
  getIndexableRodados,
  getLastSnapshotAt,
  getLastSnapshotByMarca,
  getLastSnapshotByMedida,
  getOfertasConCuotas,
  getVehicles,
} from "@/lib/data";
import { isAutoIndexable, isCuotasIndexable } from "@/lib/indexability";
import { getSiteUrl } from "@/lib/site";

/** Google recomienda ≤50k; partimos antes para margen. */
export const SITEMAP_CHUNK_SIZE = 4500;

/**
 * Entradas del sitemap. Las reglas viven en `lib/indexability.ts` y las usan
 * también las páginas (robots): si es noindex, no entra acá.
 */
export async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const vehicles = getVehicles().filter((v) =>
    isAutoIndexable(getAutoCopy(v.slug) != null)
  );
  const [
    medidaSlugs,
    marcaSlugs,
    medidaMarca,
    rodados,
    cuotas,
    lastGlobal,
    lastByMedida,
    lastByMarca,
  ] = await Promise.all([
    getIndexableMedidaSlugs(),
    getIndexableMarcaSlugs(),
    getIndexableMedidaMarcaPairs(),
    getIndexableRodados(),
    getOfertasConCuotas(),
    getLastSnapshotAt(),
    getLastSnapshotByMedida(),
    getLastSnapshotByMarca(),
  ]);

  const fallback = lastGlobal ?? new Date();

  const lastForMedida = (slug: string) => lastByMedida.get(slug) ?? fallback;
  const lastForMarca = (slug: string) => lastByMarca.get(slug) ?? fallback;

  const entries: MetadataRoute.Sitemap = [
    {
      url: base,
      lastModified: fallback,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${base}/medidas`,
      lastModified: fallback,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${base}/marca`,
      lastModified: fallback,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${base}/auto`,
      lastModified: fallback,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${base}/para-gomerias`,
      lastModified: fallback,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${base}/como-ganamos-plata`,
      lastModified: fallback,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    // isMedidaIndexable: ≥1 oferta
    ...medidaSlugs.map((slug) => ({
      url: `${base}/medida/${slug}`,
      lastModified: lastForMedida(slug),
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...vehicles.map((v) => ({
      url: `${base}/auto/${v.slug}`,
      lastModified: fallback,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    // Solo marcas indexables (isMarcaIndexable).
    ...marcaSlugs.map((slug) => ({
      url: `${base}/marca/${slug}`,
      lastModified: lastForMarca(slug),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    // Pares medida+marca con conteo deduplicado (isMedidaMarcaIndexable).
    ...medidaMarca.map(({ slug, marca }) => ({
      url: `${base}/medida/${slug}/${marca}`,
      lastModified: lastForMedida(slug),
      changeFrequency: "daily" as const,
      priority: 0.75,
    })),
    // isRodadoIndexable — no incluir rodados noindex
    ...rodados.map((n) => ({
      url: `${base}/rodado/${n}`,
      lastModified: fallback,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];

  if (isCuotasIndexable(cuotas.length)) {
    entries.push({
      url: `${base}/cuotas`,
      lastModified: fallback,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  entries.push({
    url: `${base}/guias`,
    lastModified: fallback,
    changeFrequency: "weekly",
    priority: 0.65,
  });

  for (const g of listGuias()) {
    entries.push({
      url: `${base}${g.path}`,
      lastModified: fallback,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  entries.push({
    url: `${base}/informes/precios-neumaticos`,
    lastModified: fallback,
    changeFrequency: "monthly",
    priority: 0.7,
  });

  return entries;
}
