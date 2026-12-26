import type { MetadataRoute } from "next";
import { buildSitemapEntries } from "@/lib/sitemap-entries";

/**
 * Sitemap dinámico vía datos cacheados (unstable_cache + tags precios/ofertas).
 * No usar `export const revalidate`: incompatible con cacheComponents.
 * Se refresca con POST /api/revalidate (tags + path /sitemap.xml).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemapEntries();
}
