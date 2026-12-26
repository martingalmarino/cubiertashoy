import type { MetadataRoute } from "next";
import { listGuias } from "@/content/guias";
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
  MIN_INDEXABLE_OFFERS,
} from "@/lib/data";
import { getSiteUrl } from "@/lib/site";

/** Google recomienda ≤50k; partimos antes para margen. */
export const SITEMAP_CHUNK_SIZE = 4500;

export async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const vehicles = getVehicles();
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
    // Solo medidas con ≥1 oferta (0 ofertas → 200 + noindex, fuera del sitemap).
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
    // Solo marcas con ≥ MIN_INDEXABLE_OFFERS (sin ofertas → no hay página 200 indexable).
    ...marcaSlugs.map((slug) => ({
      url: `${base}/marca/${slug}`,
      lastModified: lastForMarca(slug),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...medidaMarca.map(({ slug, marca }) => ({
      url: `${base}/medida/${slug}/${marca}`,
      lastModified: lastForMedida(slug),
      changeFrequency: "daily" as const,
      priority: 0.75,
    })),
    ...rodados.map((n) => ({
      url: `${base}/rodado/${n}`,
      lastModified: fallback,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];

  if (cuotas.length >= MIN_INDEXABLE_OFFERS) {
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
