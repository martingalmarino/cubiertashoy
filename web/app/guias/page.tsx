import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { GUIAS_HUB, listGuias } from "@/content/guias";
import { getActiveStoresCount, getLastSnapshotAt } from "@/lib/data";
import { fechaActualizacionCopy } from "@/lib/fecha-copy";
import { resolveTemplate } from "@/lib/seo-copy";
import { getSiteUrl } from "@/lib/site";

const FECHA_FALLBACK = new Date("2026-12-25T15:00:00.000Z");

async function hubFechaVars() {
  const [nTiendas, lastSnap] = await Promise.all([
    getActiveStoresCount(),
    getLastSnapshotAt(),
  ]);
  return {
    n_tiendas: String(nTiendas),
    fecha_actualizacion: fechaActualizacionCopy(lastSnap ?? FECHA_FALLBACK),
  };
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: GUIAS_HUB.title },
    description: GUIAS_HUB.metaDescription,
    alternates: { canonical: "/guias" },
    openGraph: {
      title: GUIAS_HUB.title,
      description: GUIAS_HUB.metaDescription,
      locale: "es_AR",
      type: "website",
    },
  };
}

export default async function GuiasHubPage() {
  const guias = listGuias();
  const base = getSiteUrl();
  const pageUrl = `${base}/guias`;
  const vars = await hubFechaVars();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: base },
      { "@type": "ListItem", position: 2, name: "Guías", item: pageUrl },
    ],
  };

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Guías de cubiertas y neumáticos",
    itemListElement: guias.map((g, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: g.h1,
      url: `${base}${g.path}`,
    })),
  };

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      <JsonLd data={itemListLd} />

      <div className="container-site py-8 sm:py-10">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Guías" }]}
        />

        <header className="mt-6 max-w-2xl sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-tinta-900 sm:text-4xl">
            {GUIAS_HUB.h1}
          </h1>
          <p className="mt-2 text-tinta-500">{GUIAS_HUB.lead}</p>
        </header>

        <ul className="mt-10 grid gap-3 sm:grid-cols-2">
          {guias.map((g) => {
            const blurb = resolveTemplate(g.metaDescription, vars);
            return (
              <li key={g.slug}>
                <Link
                  href={g.path}
                  className="flex min-h-14 flex-col justify-center rounded-xl border border-borde bg-superficie px-4 py-4 shadow-card transition-shadow hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-accion-600"
                >
                  <span className="text-sm font-medium text-tinta-900">
                    {g.h1}
                  </span>
                  <span className="mt-1 line-clamp-2 text-xs text-tinta-500">
                    {blurb}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
