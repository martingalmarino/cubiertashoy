/**
 * Seed: sizes, stores, vehicles (+ vehicle_sizes).
 * Uso: npm run db:seed
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, sql } from "drizzle-orm";
import medidasJson from "@/data/medidas.json";
import vehiclesJson from "@/data/vehicles.json";
import {
  sizes,
  stores,
  vehicleSizes,
  vehicles,
} from "@/db/schema";

config({ path: ".env.local" });

const STORES = [
  {
    slug: "norauto",
    nombre: "Norauto",
    url: "https://www.norauto.com.ar",
    logoUrl: "/logos/norauto.svg",
    plataforma: "html" as const,
  },
  {
    slug: "neumaflores",
    nombre: "Neumaflores",
    url: "https://www.neumaflores.com.ar",
    logoUrl: "/logos/neumaflores.svg",
    plataforma: "woocommerce" as const,
  },
  {
    slug: "naldo",
    nombre: "Naldo",
    url: "https://www.naldo.com.ar",
    logoUrl: "/logos/naldo.svg",
    plataforma: "vtex" as const,
  },
  {
    slug: "360-neumaticos",
    nombre: "360 Neumáticos",
    url: "https://www.360neumaticos.com.ar",
    logoUrl: "/logos/360-neumaticos.svg",
    plataforma: "html" as const,
  },
  {
    slug: "fravega",
    nombre: "Frávega",
    url: "https://www.fravega.com",
    logoUrl: "/logos/fravega.png",
    plataforma: "vtex" as const,
  },
  {
    slug: "neumater",
    nombre: "Neumater",
    url: "https://neumater.com.ar",
    logoUrl: "/logos/neumater.svg",
    plataforma: "woocommerce" as const,
  },
  {
    slug: "calzetta",
    nombre: "Calzetta",
    url: "https://calzetta.com.ar",
    logoUrl: "/logos/calzetta.png",
    plataforma: "woocommerce" as const,
  },
  {
    slug: "mercadolibre",
    nombre: "Mercado Libre",
    url: "https://www.mercadolibre.com.ar",
    logoUrl: "/logos/mercadolibre.svg",
    plataforma: "api" as const,
  },
] as const;

async function main() {
  const url =
    process.env.DATABASE_URL ??
    process.env.DATABASE_POSTGRES_URL ??
    process.env.DATABASE_URL_UNPOOLED;
  if (!url) throw new Error("DATABASE_URL no definida");

  const db = drizzle(neon(url));

  const sizeRows = medidasJson.medidas.map((m) => ({
    slug: m.slug,
    ancho: m.ancho,
    perfil: m.perfil,
    rodado: m.rodado,
    label: m.label,
  }));

  await db
    .insert(sizes)
    .values(sizeRows)
    .onConflictDoNothing({ target: sizes.slug });

  await db
    .insert(stores)
    .values([...STORES])
    .onConflictDoNothing({ target: stores.slug });

  const sizeIdBySlug = new Map(
    (await db.select({ id: sizes.id, slug: sizes.slug }).from(sizes)).map(
      (r) => [r.slug, r.id] as const
    )
  );

  for (const v of vehiclesJson.vehicles) {
    await db
      .insert(vehicles)
      .values({ slug: v.slug, marca: v.marca, modelo: v.modelo })
      .onConflictDoNothing({ target: vehicles.slug });

    const [row] = await db
      .select({ id: vehicles.id })
      .from(vehicles)
      .where(eq(vehicles.slug, v.slug))
      .limit(1);
    if (!row) continue;

    await db
      .delete(vehicleSizes)
      .where(eq(vehicleSizes.vehicleId, row.id));

    const vsRows = v.sizes
      .map((s) => {
        const sizeId = sizeIdBySlug.get(s.medidaSlug);
        if (!sizeId) {
          console.warn(`size faltante: ${s.medidaSlug} (${v.slug})`);
          return null;
        }
        return {
          vehicleId: row.id,
          version: s.version,
          anioDesde: s.anioDesde,
          anioHasta: s.anioHasta,
          sizeId,
          original: s.original,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x != null);

    if (vsRows.length) {
      await db.insert(vehicleSizes).values(vsRows);
    }
  }

  const [{ sizesCount }] = await db
    .select({ sizesCount: sql<number>`count(*)::int` })
    .from(sizes);
  const [{ storesCount }] = await db
    .select({ storesCount: sql<number>`count(*)::int` })
    .from(stores);
  const [{ vehiclesCount }] = await db
    .select({ vehiclesCount: sql<number>`count(*)::int` })
    .from(vehicles);
  const [{ vehicleSizesCount }] = await db
    .select({ vehicleSizesCount: sql<number>`count(*)::int` })
    .from(vehicleSizes);

  console.log(`sizes: ${sizesCount}`);
  console.log(`stores: ${storesCount}`);
  console.log(`vehicles: ${vehiclesCount}`);
  console.log(`vehicle_sizes: ${vehicleSizesCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
