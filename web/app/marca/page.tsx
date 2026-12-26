import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { MedidaFaq } from "@/components/MedidaFaq";
import { PricesSourceBanner } from "@/components/PricesSourceBanner";
import { SeoCopyArticle } from "@/components/SeoCopyArticle";
import { getMarcaHubCopy } from "@/content/marcas";
import { getOfertasByMarca, isExampleData } from "@/lib/data";
import { hubMarcaCopyVars } from "@/lib/content-stats";
import { formatARS } from "@/lib/format";
import { faqPageJsonLd, resolveSeoCopy } from "@/lib/seo-copy";
import { getSiteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const raw = getMarcaHubCopy();
  const { vars } = await hubMarcaCopyVars();
  const copy = resolveSeoCopy(raw, vars);
  return {
    title: { absolute: copy.title },
    description: copy.metaDescription,
    alternates: { canonical: "/marca" },
    openGraph: {
      title: copy.title,
      description: copy.metaDescription,
      locale: "es_AR",
      type: "website",
    },
  };
}

export default async function MarcasHubPage() {
  const { vars, marcas } = await hubMarcaCopyVars();
  const raw = getMarcaHubCopy();
  const copy = resolveSeoCopy(raw, vars);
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

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Marcas de neumáticos en Precio Neumáticos",
    itemListElement: marcas.map((m, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: m.nombre,
      url: `${base}/marca/${m.slug}`,
    })),
  };

  const faqLd =
    copy.faqs.length > 0 ? faqPageJsonLd(copy.faqs) : null;

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      <JsonLd data={itemListLd} />
      {faqLd ? <JsonLd data={faqLd} /> : null}
      <PricesSourceBanner ejemplo={ejemplo} />

      <div className="container-site py-8 sm:py-10">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Marcas" }]}
        />

        <header className="mt-6 max-w-2xl sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-tinta-900 sm:text-4xl">
            {copy.h1}
          </h1>
        </header>

        {copy.lead || copy.secciones.length > 0 ? (
          <SeoCopyArticle copy={{ ...copy, secciones: copy.secciones.filter(
            (s) => !s.title.toLowerCase().includes("comparativas")
          ) }} />
        ) : null}

        {/* Enlaces a guías / informe (existen en este PR) */}
        <section className="mt-8 max-w-3xl" aria-labelledby="comparativas">
          <h2
            id="comparativas"
            className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
          >
            Comparativas y guías
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-tinta-700">
            <li>
              <Link
                href="/guias/fate-vs-pirelli"
                className="font-medium text-accion-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Fate vs Pirelli: cuál conviene según el precio
              </Link>
            </li>
            <li>
              <Link
                href="/guias/cubiertas-chinas-convienen"
                className="font-medium text-accion-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                ¿Convienen las cubiertas chinas?
              </Link>
            </li>
            <li>
              <Link
                href="/guias/como-leer-la-medida-de-la-cubierta"
                className="font-medium text-accion-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Cómo leer la medida de la cubierta
              </Link>
            </li>
            <li>
              <Link
                href="/informes/precios-neumaticos"
                className="font-medium text-accion-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Informe de precios de neumáticos
              </Link>
            </li>
          </ul>
        </section>

        {marcas.length === 0 ? (
          <p className="mt-10 rounded-xl border border-borde bg-fondo px-4 py-6 text-sm text-tinta-500">
            Todavía no hay marcas con suficientes ofertas. Volvé más tarde.
          </p>
        ) : (
          <section className="mt-10" aria-labelledby="lista-marcas">
            <h2
              id="lista-marcas"
              className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
            >
              Marcas de neumáticos y cubiertas que comparamos
            </h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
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
          </section>
        )}

        {copy.faqs.length > 0 ? (
          <section className="mt-12 max-w-3xl">
            <MedidaFaq medidaLabel="marcas" items={copy.faqs} />
          </section>
        ) : null}
      </div>
    </>
  );
}
