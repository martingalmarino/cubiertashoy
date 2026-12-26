import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PricesSourceBanner } from "@/components/PricesSourceBanner";
import {
  getIndexableMarcas,
  getOfertasByMarca,
  isExampleData,
} from "@/lib/data";
import { formatARS } from "@/lib/format";
import { getSiteUrl, SITE_NAME_SHORT } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    absolute: `Marcas de neumáticos: precios y medidas | ${SITE_NAME_SHORT}`,
  },
  description:
    "Compará precios de neumáticos por marca en Argentina. Ofertas por medida, precio desde y tiendas.",
  alternates: { canonical: "/marca" },
  openGraph: {
    title: `Marcas de neumáticos: precios y medidas | ${SITE_NAME_SHORT}`,
    description:
      "Índice de marcas con ofertas reales: cantidad y precio desde por unidad.",
    locale: "es_AR",
    type: "website",
  },
};

export default async function MarcasHubPage() {
  const marcas = await getIndexableMarcas();
  const base = getSiteUrl();
  const pageUrl = `${base}/marca`;

  let ejemplo = false;
  if (marcas[0]) {
    const sample = await getOfertasByMarca(marcas[0].slug);
    ejemplo = isExampleData(sample);
  }

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: base },
      { "@type": "ListItem", position: 2, name: "Marcas", item: pageUrl },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      <PricesSourceBanner ejemplo={ejemplo} />

      <div className="container-site py-8 sm:py-10">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Marcas" }]}
        />

        <header className="mt-6 max-w-2xl sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-tinta-900 sm:text-4xl">
            Marcas de neumáticos
          </h1>
          <p className="mt-2 text-tinta-500">
            Marcas con ofertas actuales. Mirás cantidad y el precio desde por
            unidad; después entrás a la medida.
          </p>
        </header>

        {marcas.length === 0 ? (
          <p className="mt-10 rounded-xl border border-borde bg-fondo px-4 py-6 text-sm text-tinta-500">
            Todavía no hay marcas con suficientes ofertas. Volvé más tarde.
          </p>
        ) : (
          <ul className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {marcas.map((m) => (
              <li key={m.slug}>
                <Link
                  href={`/marca/${m.slug}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-borde bg-superficie px-4 py-3 shadow-card transition-shadow hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-accion-600"
                >
                  <span>
                    <span className="block text-sm font-medium text-tinta-900">
                      {m.nombre}
                    </span>
                    <span className="mt-0.5 block text-xs text-tinta-500">
                      <span className="font-mono tabular-nums">
                        {m.ofertasCount}
                      </span>{" "}
                      {m.ofertasCount === 1 ? "oferta" : "ofertas"}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-tinta-500">
                    desde{" "}
                    <span className="font-mono tabular-nums text-tinta-800">
                      {formatARS(m.precioMin)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
