import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { MedidaFaq } from "@/components/MedidaFaq";
import { SeoCopyArticle } from "@/components/SeoCopyArticle";
import { getGuia, listGuias } from "@/content/guias";
import {
  getActiveStoresCount,
  getLastSnapshotAt,
  getOfertasByMarca,
  getPrecioDesde,
} from "@/lib/data";
import { getFatePirelliRows } from "@/lib/content-stats";
import { fechaActualizacionCopy } from "@/lib/fecha-copy";
import { formatARS } from "@/lib/format";
import {
  articleJsonLd,
  faqPageJsonLd,
  resolveSeoCopy,
  resolveTemplate,
} from "@/lib/seo-copy";
import { getSiteUrl } from "@/lib/site";

const FECHA_FALLBACK = new Date("2026-12-25T15:00:00.000Z");

const GUIA_PRECIO_MEDIDAS = [
  "175-65-r14",
  "175-70-r14",
  "185-65-r15",
  "185-70-r14",
  "205-55-r16",
] as const;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return listGuias().map((g) => ({ slug: g.slug }));
}

async function guiaVars(slug: string) {
  const [nTiendas, lastSnap, fate] = await Promise.all([
    getActiveStoresCount(),
    getLastSnapshotAt(),
    getOfertasByMarca("fate"),
  ]);

  const vars: Record<string, string | null> = {
    n_tiendas: String(nTiendas),
    fecha_actualizacion: fechaActualizacionCopy(lastSnap ?? FECHA_FALLBACK),
    fecha_publicacion: "25/12/2026",
    n_ofertas_fate: String(fate.length),
  };

  for (const ms of GUIA_PRECIO_MEDIDAS) {
    const desde = await getPrecioDesde(ms);
    const key = ms.replace(/-/g, "_");
    vars[`precio_min_${key}`] = desde != null ? formatARS(desde) : null;
  }

  if (slug === "fate-vs-pirelli") {
    const rows = await getFatePirelliRows();
    if (rows.length > 0) {
      const pcts = rows.map((r) => {
        const base = Math.min(r.fateDesde!, r.pirelliDesde!);
        return base > 0 ? (r.diferencia! / base) * 100 : 0;
      });
      vars.diferencia_min_pct = `${Math.round(Math.min(...pcts))}\u00A0%`;
      vars.diferencia_max_pct = `${Math.round(Math.max(...pcts))}\u00A0%`;
      for (const r of rows) {
        const key = r.slug.replace(/-/g, "_");
        vars[`precio_min_fate_${key}`] = formatARS(r.fateDesde!);
        vars[`precio_min_pirelli_${key}`] = formatARS(r.pirelliDesde!);
        vars[`marca_mas_barata_${key}`] = r.masBarata;
        vars[`diferencia_${key}`] = formatARS(r.diferencia!);
      }
    }
  }

  return vars;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const guia = getGuia(slug);
  if (!guia) return { title: "Guía no encontrada" };
  const vars = await guiaVars(slug);
  const copy = resolveSeoCopy(guia, vars);
  return {
    title: { absolute: copy.title },
    description: copy.metaDescription,
    alternates: { canonical: `/guias/${slug}` },
    openGraph: {
      title: copy.title,
      description: copy.metaDescription,
      locale: "es_AR",
      type: "article",
    },
  };
}

export default async function GuiaPage({ params }: PageProps) {
  const { slug } = await params;
  const guia = getGuia(slug);
  if (!guia) notFound();

  const vars = await guiaVars(slug);
  const copy = resolveSeoCopy(guia, vars);
  const base = getSiteUrl();
  const pageUrl = `${base}/guias/${slug}`;

  // Sin clasificación de origen: ocultar tabla de chinas y usar alt.
  const hasOrigenClassification = false;
  let secciones = copy.secciones;
  const faqs = copy.faqs;
  if (guia.requiresOrigenClassification && !hasOrigenClassification) {
    secciones = secciones.map((s) => {
      if (s.title.toLowerCase().includes("cuánto más baratas")) {
        return {
          title: s.title,
          body: resolveTemplate(guia.altH2Baratas ?? s.body, vars),
        };
      }
      // Sacá tablas de comparación por origen si quedaron en el cuerpo
      if (s.body.includes("| Marca") || s.body.includes("| marca")) {
        return {
          title: s.title,
          body: resolveTemplate(guia.altH2Baratas ?? s.body, vars),
        };
      }
      return s;
    });
  }

  const fateRows =
    slug === "fate-vs-pirelli" ? await getFatePirelliRows() : [];

  // Breadcrumb: hub /guias existe → 3 niveles
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: base },
      { "@type": "ListItem", position: 2, name: "Guías", item: `${base}/guias` },
      { "@type": "ListItem", position: 3, name: copy.h1, item: pageUrl },
    ],
  };

  const articleLd = articleJsonLd({
    headline: copy.h1,
    url: pageUrl,
    datePublished: guia.datePublished,
    dateModified: guia.datePublished,
    description: copy.metaDescription,
  });

  const faqLd = faqs.length > 0 ? faqPageJsonLd(faqs) : null;

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      <JsonLd data={articleLd} />
      {faqLd ? <JsonLd data={faqLd} /> : null}

      <div className="container-site py-8 sm:py-10">
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            { label: "Guías", href: "/guias" },
            { label: copy.h1 },
          ]}
        />

        <header className="mt-6 max-w-3xl sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-tinta-900 sm:text-4xl">
            {copy.h1}
          </h1>
          {vars.fecha_actualizacion ? (
            <p className="mt-2 text-sm text-tinta-500">
              Actualizado {vars.fecha_actualizacion}
            </p>
          ) : null}
        </header>

        <SeoCopyArticle
          copy={{ ...copy, secciones: [], faqs: [], lead: copy.lead }}
        />

        {fateRows.length > 0 ? (
          <section className="mt-10" aria-labelledby="tabla-fate-pirelli">
            <h2
              id="tabla-fate-pirelli"
              className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
            >
              Precio de Fate y Pirelli por medida
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-borde bg-superficie">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b border-borde bg-fondo text-tinta-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Medida</th>
                    <th className="px-4 py-3 font-medium">Fate desde</th>
                    <th className="px-4 py-3 font-medium">Pirelli desde</th>
                    <th className="px-4 py-3 font-medium">Más barata</th>
                    <th className="px-4 py-3 font-medium">Diferencia</th>
                  </tr>
                </thead>
                <tbody>
                  {fateRows.map((r) => (
                    <tr
                      key={r.slug}
                      className="border-b border-borde last:border-0"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/medida/${r.slug}`}
                          className="font-mono tabular-nums text-accion-600 underline-offset-2 hover:underline"
                        >
                          {r.label}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {formatARS(r.fateDesde!)}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {formatARS(r.pirelliDesde!)}
                      </td>
                      <td className="px-4 py-3">{r.masBarata}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {formatARS(r.diferencia!)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-tinta-500">
              Fuente: Precio Neumáticos, precios por unidad en{" "}
              {vars.n_tiendas} tiendas
              {vars.fecha_actualizacion
                ? ` al ${vars.fecha_actualizacion}`
                : ""}
              .
            </p>
          </section>
        ) : null}

        <SeoCopyArticle
          copy={{
            ...copy,
            lead: "",
            secciones: secciones.filter(
              (s) =>
                !s.title.toLowerCase().includes("precio de fate y pirelli")
            ),
            faqs: [],
          }}
        />

        {faqs.length > 0 ? (
          <section className="mt-12 max-w-3xl">
            <MedidaFaq medidaLabel={copy.h1} items={faqs} />
          </section>
        ) : null}

        <p className="mt-10 text-sm text-tinta-500">
          <Link
            href="/guias"
            className="font-medium text-accion-600 underline-offset-2 hover:underline"
          >
            Todas las guías
          </Link>
        </p>
      </div>
    </>
  );
}
