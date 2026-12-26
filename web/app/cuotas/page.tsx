import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CuotasFilter } from "@/components/CuotasFilter";
import { JsonLd } from "@/components/JsonLd";
import { MedidaFaq } from "@/components/MedidaFaq";
import { PricesSourceBanner } from "@/components/PricesSourceBanner";
import { SeoCopyArticle } from "@/components/SeoCopyArticle";
import { getCuotasCopy } from "@/content/cuotas";
import {
  getMedidas,
  isExampleData,
} from "@/lib/data";
import {
  getCuotasPorMedida,
  getCuotasResumen,
} from "@/lib/content-stats";
import { formatARS } from "@/lib/format";
import {
  isCuotasIndexable,
  robotsIfNotIndexable,
} from "@/lib/indexability";
import { faqPageJsonLd, resolveSeoCopy } from "@/lib/seo-copy";
import { getSiteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const resumen = await getCuotasResumen();
  const indexable = isCuotasIndexable(resumen.nOfertas);
  const raw = getCuotasCopy();
  const copy = resolveSeoCopy(raw, {
    n_ofertas_cuotas: String(resumen.nOfertas),
    cuotas_max: resumen.cuotasMax != null ? String(resumen.cuotasMax) : null,
    fecha_actualizacion: resumen.fecha,
  });
  return {
    title: { absolute: copy.title },
    description: copy.metaDescription,
    alternates: { canonical: "/cuotas" },
    robots: robotsIfNotIndexable(indexable),
    openGraph: {
      title: copy.title,
      description: copy.metaDescription,
      locale: "es_AR",
      type: "website",
    },
  };
}

export default async function CuotasPage() {
  const resumen = await getCuotasResumen();
  const { ofertas } = resumen;
  const ejemplo = isExampleData(ofertas);
  const porMedida = await getCuotasPorMedida(8);
  const medidasConCuotas = [
    ...new Map(
      ofertas.map((o) => {
        const m = getMedidas().find((x) => x.slug === o.medidaSlug);
        return [
          o.medidaSlug,
          { slug: o.medidaSlug, label: m?.label ?? o.medidaSlug },
        ] as const;
      })
    ).values(),
  ].sort((a, b) => a.label.localeCompare(b.label, "es"));

  const raw = getCuotasCopy();
  const copy = resolveSeoCopy(raw, {
    n_ofertas_cuotas: String(resumen.nOfertas),
    cuotas_max: resumen.cuotasMax != null ? String(resumen.cuotasMax) : null,
    fecha_actualizacion: resumen.fecha,
  });

  const base = getSiteUrl();
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: base },
      {
        "@type": "ListItem",
        position: 2,
        name: "Cuotas",
        item: `${base}/cuotas`,
      },
    ],
  };
  const faqLd =
    copy.faqs.length > 0 ? faqPageJsonLd(copy.faqs) : null;

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      {faqLd ? <JsonLd data={faqLd} /> : null}
      <PricesSourceBanner ejemplo={ejemplo} />

      <div className="container-site py-8 sm:py-10">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Cuotas" }]}
        />

        <header className="mt-6 max-w-2xl sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-tinta-900 sm:text-4xl">
            {copy.h1}
          </h1>
        </header>

        {copy.lead ? (
          <div className="mt-4 max-w-3xl">
            <SeoCopyArticle
              copy={{ ...copy, secciones: [], faqs: [] }}
            />
          </div>
        ) : null}

        <div
          role="note"
          className="mt-6 rounded-xl border border-ambar-200 bg-ambar-100/60 px-4 py-3 text-sm text-asfalto-950"
        >
          Las cuotas sin interés dependen del banco, la tarjeta y la promoción
          del momento. El número que ves es el máximo publicado al scrapear; en
          el checkout puede variar.
        </div>

        {porMedida.length > 0 ? (
          <section className="mt-10" aria-labelledby="cuotas-medida">
            <h2
              id="cuotas-medida"
              className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
            >
              Cuotas sin interés por medida
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-borde bg-superficie">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="border-b border-borde bg-fondo text-tinta-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Medida</th>
                    <th className="px-4 py-3 font-medium">Ofertas</th>
                    <th className="px-4 py-3 font-medium">Máx. cuotas</th>
                    <th className="px-4 py-3 font-medium">Desde</th>
                  </tr>
                </thead>
                <tbody>
                  {porMedida.map((row) => (
                    <tr
                      key={row.slug}
                      className="border-b border-borde last:border-0"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/medida/${row.slug}`}
                          className="font-mono tabular-nums text-accion-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-accion-600"
                        >
                          {row.label}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-tinta-800">
                        {row.nOfertas}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-tinta-800">
                        {row.cuotasMax}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-tinta-800">
                        {formatARS(row.precioMin)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {copy.secciones.length > 0 ? (
          <SeoCopyArticle
            copy={{ ...copy, lead: "", faqs: [] }}
          />
        ) : null}

        <div className="mt-8">
          <CuotasFilter ofertas={ofertas} medidas={medidasConCuotas} />
        </div>

        <p className="mt-8 text-sm text-tinta-500">
          También podés mirar{" "}
          <Link
            href="/medidas"
            className="font-medium text-accion-600 underline-offset-2 hover:underline"
          >
            todas las medidas
          </Link>
          ,{" "}
          <Link
            href="/marca"
            className="font-medium text-accion-600 underline-offset-2 hover:underline"
          >
            marcas
          </Link>{" "}
          o el{" "}
          <Link
            href="/informes/precios-neumaticos"
            className="font-medium text-accion-600 underline-offset-2 hover:underline"
          >
            informe de precios
          </Link>
          .
        </p>

        {copy.faqs.length > 0 ? (
          <section className="mt-12 max-w-3xl">
            <MedidaFaq medidaLabel="cuotas" items={copy.faqs} />
          </section>
        ) : null}
      </div>
    </>
  );
}
