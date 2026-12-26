import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { MedidaBadge } from "@/components/MedidaBadge";
import { PriceCard } from "@/components/PriceCard";
import { PricesSourceBanner } from "@/components/PricesSourceBanner";
import { StoreTable } from "@/components/StoreTable";
import { getRodadoSeoCopy } from "@/content/rodados";
import {
  getIndexableMedidaMarcaPairs,
  getMarcaCatalog,
  getMedida,
  getOfertasByMedidaAndMarca,
  isExampleData,
} from "@/lib/data";
import {
  isMedidaMarcaIndexable,
  robotsIfNotIndexable,
} from "@/lib/indexability";
import { displayMarcaNombre } from "@/lib/marca-nombre";
import { formatARS } from "@/lib/format";
import { offersForAggregate } from "@/lib/oferta-tire";
import { getSiteUrl, SITE_NAME_SHORT } from "@/lib/site";

type PageProps = {
  params: Promise<{ slug: string; marca: string }>;
};

export async function generateStaticParams() {
  return getIndexableMedidaMarcaPairs();
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug, marca } = await params;
  const medida = getMedida(slug);
  if (!medida) return { title: "No encontrada", robots: { index: false, follow: false } };

  const ofertas = await getOfertasByMedidaAndMarca(slug, marca);
  const agg = offersForAggregate(ofertas);
  const indexable = isMedidaMarcaIndexable(agg.length);
  const nombre = displayMarcaNombre(marca, ofertas[0]?.marca);
  const desde = agg[0]?.precioEfectivo;
  const title =
    desde != null
      ? `Precio neumáticos ${nombre} ${medida.label} | desde ${formatARS(desde)} | ${SITE_NAME_SHORT}`
      : `Precio neumáticos ${nombre} ${medida.label} | ${SITE_NAME_SHORT}`;
  const description = `Compará precios de neumáticos ${nombre} ${medida.label} en Argentina. También: cubiertas ${nombre}. Efectivo, tarjeta y cuotas.`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/medida/${slug}/${marca}` },
    robots: robotsIfNotIndexable(indexable),
    openGraph: { title, description, locale: "es_AR", type: "website" },
  };
}

export default async function MedidaMarcaPage({ params }: PageProps) {
  const { slug, marca } = await params;
  const medida = getMedida(slug);
  if (!medida) notFound();

  const ofertas = await getOfertasByMedidaAndMarca(slug, marca);
  const agg = offersForAggregate(ofertas);
  const nombre = displayMarcaNombre(marca, ofertas[0]?.marca);
  const thin = !isMedidaMarcaIndexable(agg.length);
  const ejemplo = isExampleData(ofertas);
  const desde = agg[0]?.precioEfectivo ?? null;
  const hasta =
    agg.length > 0 ? Math.max(...agg.map((o) => o.precioEfectivo)) : null;
  const base = getSiteUrl();
  const pageUrl = `${base}/medida/${slug}/${marca}`;

  // Solo enlazar /marca/{slug} si la marca existe (tiene ofertas); si no, 404.
  const catalog = await getMarcaCatalog();
  const marcaExiste = catalog.some((m) => m.slug === marca);

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: base },
      {
        "@type": "ListItem",
        position: 2,
        name: medida.label,
        item: `${base}/medida/${slug}`,
      },
      { "@type": "ListItem", position: 3, name: nombre, item: pageUrl },
    ],
  };

  const productLd =
    desde != null && hasta != null
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: `Neumáticos ${nombre} ${medida.label}`,
          brand: { "@type": "Brand", name: nombre },
          category: "Cubiertas / Neumáticos",
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "ARS",
            lowPrice: desde,
            highPrice: hasta,
            offerCount: agg.length,
          },
        }
      : null;

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      {!thin && productLd ? <JsonLd data={productLd} /> : null}
      <PricesSourceBanner ejemplo={ejemplo} />

      <div className="container-site py-8 pb-16 sm:py-10">
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            { label: medida.label, href: `/medida/${slug}` },
            { label: nombre },
          ]}
        />

        <header className="mt-6 flex flex-col items-start gap-3 sm:mt-8">
          <MedidaBadge label={medida.label} />
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-tinta-900 sm:text-4xl">
            Precio de neumáticos {nombre} {medida.label}
          </h1>
          <p className="text-tinta-500">
            Cubiertas {nombre} en {medida.label}.{" "}
            <span className="font-mono tabular-nums">{agg.length}</span>{" "}
            {agg.length === 1 ? "oferta" : "ofertas"}
            {desde != null ? (
              <>
                {" "}
                · desde{" "}
                <span className="font-mono tabular-nums">
                  {formatARS(desde)}
                </span>
              </>
            ) : null}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/medida/${slug}`}
              className="inline-flex min-h-11 items-center rounded-full border border-borde bg-superficie px-4 text-sm font-medium text-tinta-700 hover:border-accion-600 focus-visible:ring-2 focus-visible:ring-accion-600"
            >
              Todas las marcas {medida.label}
            </Link>
            {marcaExiste ? (
              <Link
                href={`/marca/${marca}`}
                className="inline-flex min-h-11 items-center rounded-full border border-borde bg-superficie px-4 text-sm font-medium text-tinta-700 hover:border-accion-600 focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Más de {nombre}
              </Link>
            ) : null}
            {getRodadoSeoCopy(medida.rodado) ? (
              <Link
                href={`/rodado/${medida.rodado}`}
                className="inline-flex min-h-11 items-center rounded-full border border-borde bg-superficie px-4 text-sm font-medium text-tinta-700 hover:border-accion-600 focus-visible:ring-2 focus-visible:ring-accion-600"
              >
                Rodado R{medida.rodado}
              </Link>
            ) : (
              <span className="inline-flex min-h-11 items-center rounded-full border border-borde bg-superficie px-4 text-sm font-medium text-tinta-700">
                Rodado R{medida.rodado}
              </span>
            )}
          </div>
        </header>

        {thin ? (
          <p className="mt-6 rounded-xl border border-borde bg-fondo px-4 py-4 text-sm text-tinta-500">
            {agg.length === 0
              ? `No hay ofertas recientes de ${nombre} en ${medida.label}.`
              : `Hay pocas ofertas de ${nombre} en esta medida. Mostramos lo disponible.`}
          </p>
        ) : null}

        {ofertas.length > 0 ? (
          <>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {ofertas.slice(0, 3).map((o, i) => (
                <PriceCard key={o.id} oferta={o} destacada={i === 0} />
              ))}
            </div>
            <div className="my-10">
              <StoreTable ofertas={ofertas} />
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
