import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { MedidaFaq } from "@/components/MedidaFaq";
import { SeoCopyRichText } from "@/components/SeoCopyRichText";
import { getInformePreciosCopy } from "@/content/informe-precios";
import { getInformeStats } from "@/lib/content-stats";
import { getMedida } from "@/lib/data";
import { displayMarcaNombre } from "@/lib/marca-nombre";
import { formatARS } from "@/lib/format";
import {
  articleJsonLd,
  faqPageJsonLd,
  resolveFaqs,
  resolveTemplate,
} from "@/lib/seo-copy";
import { getSiteUrl } from "@/lib/site";

const MARCA_COLS = [
  "175-65-r14",
  "185-65-r15",
  "185-70-r14",
  "205-55-r16",
] as const;

async function buildVars() {
  const stats = await getInformeStats();
  const vars: Record<string, string | null> = {
    mes_informe: stats.mesInforme,
    fecha_actualizacion: stats.fecha,
    fecha_publicacion: "25/12/2026",
    n_tiendas: String(stats.nTiendas),
    n_marcas: String(stats.nMarcas),
    n_medidas: String(stats.nMedidas),
    n_ofertas: String(stats.nOfertas),
    n_ofertas_cuotas: String(stats.nOfertasCuotas),
    cuotas_max:
      stats.cuotasMax != null ? String(stats.cuotasMax) : null,
    lista_tiendas: stats.listaTiendas || null,
  };

  for (const row of stats.medidaRows) {
    const key = row.slug.replace(/-/g, "_");
    vars[`precio_min_${key}`] = formatARS(row.precioMin);
    vars[`precio_mediana_${key}`] =
      row.mediana != null ? formatARS(row.mediana) : null;
    vars[`marca_mas_barata_${key}`] = row.marcaMasBarata;
  }

  return { stats, vars };
}

export async function generateMetadata(): Promise<Metadata> {
  const raw = getInformePreciosCopy();
  const { vars } = await buildVars();
  return {
    title: { absolute: resolveTemplate(raw.title, vars) },
    description: resolveTemplate(raw.metaDescription, vars),
    alternates: { canonical: "/informes/precios-neumaticos" },
    openGraph: {
      title: resolveTemplate(raw.title, vars),
      description: resolveTemplate(raw.metaDescription, vars),
      locale: "es_AR",
      type: "article",
    },
  };
}

export default async function InformePreciosPage() {
  const raw = getInformePreciosCopy();
  const { stats, vars } = await buildVars();
  const h1 = resolveTemplate(raw.h1, vars);
  const lead = resolveTemplate(raw.lead, vars);
  const faqs = resolveFaqs(raw.faqs, vars);
  const base = getSiteUrl();
  const pageUrl = `${base}/informes/precios-neumaticos`;

  // Sin hub /informes → breadcrumb de 2 niveles (revisión SEO).
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: base },
      { "@type": "ListItem", position: 2, name: h1, item: pageUrl },
    ],
  };

  const articleLd = articleJsonLd({
    headline: h1,
    url: pageUrl,
    datePublished: raw.datePublished,
    dateModified: raw.datePublished,
    description: resolveTemplate(raw.metaDescription, vars),
  });

  const datasetLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: h1,
    description: resolveTemplate(raw.metaDescription, vars),
    url: pageUrl,
    creator: {
      "@type": "Organization",
      name: "Precio Neumáticos",
    },
    temporalCoverage: stats.mesInforme,
    variableMeasured: "Precio por unidad de neumático (ARS)",
  };

  const faqLd = faqs.length > 0 ? faqPageJsonLd(faqs) : null;

  const metodologia = raw.secciones.find((s) =>
    s.title.toLowerCase().includes("metodología")
  );
  const citar = raw.secciones.find((s) =>
    s.title.toLowerCase().includes("cómo citar")
  );
  const cuotasSec = raw.secciones.find((s) =>
    s.title.toLowerCase().includes("cuotas")
  );

  return (
    <>
      <JsonLd data={breadcrumbLd} />
      <JsonLd data={articleLd} />
      <JsonLd data={datasetLd} />
      {faqLd ? <JsonLd data={faqLd} /> : null}

      <div className="container-site py-8 sm:py-10">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: h1 }]}
        />

        <header className="mt-6 max-w-3xl sm:mt-8">
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-tinta-900 sm:text-4xl">
            {h1}
          </h1>
          {vars.fecha_actualizacion ? (
            <p className="mt-2 text-sm text-tinta-500">
              Actualizado {vars.fecha_actualizacion}
            </p>
          ) : null}
        </header>

        {lead ? (
          <div className="mt-4 max-w-3xl">
            <SeoCopyRichText
              text={lead}
              className="text-base leading-relaxed text-tinta-700"
            />
          </div>
        ) : null}

        <section className="mt-10" aria-labelledby="precios-medidas">
          <h2
            id="precios-medidas"
            className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
          >
            ¿Cuánto cuestan las cubiertas en {stats.mesInforme}?
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-tinta-500">
            Relevamos{" "}
            <span className="font-mono tabular-nums">{stats.nOfertas}</span>{" "}
            ofertas de{" "}
            <span className="font-mono tabular-nums">{stats.nMarcas}</span>{" "}
            marcas en{" "}
            <span className="font-mono tabular-nums">{stats.nMedidas}</span>{" "}
            medidas. Precios por unidad.
          </p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-borde bg-superficie">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="border-b border-borde bg-fondo text-tinta-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Medida</th>
                  <th className="px-4 py-3 font-medium">Desde</th>
                  <th className="px-4 py-3 font-medium">Mediana</th>
                  <th className="px-4 py-3 font-medium">Marca más barata</th>
                </tr>
              </thead>
              <tbody>
                {stats.medidaRows.map((row) => (
                  <tr
                    key={row.slug}
                    className="border-b border-borde last:border-0"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/medida/${row.slug}`}
                        className="font-mono tabular-nums text-accion-600 underline-offset-2 hover:underline"
                      >
                        {row.label}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {formatARS(row.precioMin)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {row.mediana != null ? formatARS(row.mediana) : "—"}
                    </td>
                    <td className="px-4 py-3 text-tinta-800">
                      {row.marcaMasBarata ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!stats.tieneVariacionMensual ? (
            <p className="mt-2 text-xs text-tinta-500">
              Todavía no hay un mes anterior con datos propios para mostrar
              variación mensual.
            </p>
          ) : null}
        </section>

        <section className="mt-10" aria-labelledby="precios-marca">
          <h2
            id="precios-marca"
            className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
          >
            Precio por marca en las medidas más buscadas
          </h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-borde bg-superficie">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-borde bg-fondo text-tinta-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Marca</th>
                  {MARCA_COLS.map((slug) => (
                    <th key={slug} className="px-4 py-3 font-medium font-mono">
                      {getMedida(slug)?.label ?? slug}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(["pirelli", "fate", "firestone", "xbri", "goodyear"] as const).map(
                  (marca) => (
                    <tr
                      key={marca}
                      className="border-b border-borde last:border-0"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/marca/${marca}`}
                          className="font-medium text-accion-600 underline-offset-2 hover:underline"
                        >
                          {displayMarcaNombre(marca, marca)}
                        </Link>
                      </td>
                      {MARCA_COLS.map((ms) => {
                        const p = stats.marcaMedida[marca]?.[ms] ?? null;
                        return (
                          <td
                            key={ms}
                            className="px-4 py-3 font-mono tabular-nums"
                          >
                            {p != null ? formatARS(p) : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-tinta-500">
            Ver todas las marcas en{" "}
            <Link
              href="/marca"
              className="font-medium text-accion-600 underline-offset-2 hover:underline"
            >
              marcas de neumáticos
            </Link>
            . Para comparar dos marcas:{" "}
            <Link
              href="/guias/fate-vs-pirelli"
              className="font-medium text-accion-600 underline-offset-2 hover:underline"
            >
              Fate vs Pirelli
            </Link>
            .
          </p>
        </section>

        <section className="mt-10" aria-labelledby="autos-informe">
          <h2
            id="autos-informe"
            className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
          >
            Cubiertas para los autos más buscados
          </h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-borde bg-superficie">
            <table className="w-full min-w-[400px] text-left text-sm">
              <thead className="border-b border-borde bg-fondo text-tinta-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Auto</th>
                  <th className="px-4 py-3 font-medium">Medida habitual</th>
                  <th className="px-4 py-3 font-medium">Desde</th>
                </tr>
              </thead>
              <tbody>
                {stats.autoRows.map((row) => (
                  <tr
                    key={row.href}
                    className="border-b border-borde last:border-0"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={row.href}
                        className="font-medium text-accion-600 underline-offset-2 hover:underline"
                      >
                        {row.label}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {row.medidaLabel}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {row.precioMin != null
                        ? formatARS(row.precioMin)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {cuotasSec ? (
          <section className="mt-10 max-w-3xl" aria-labelledby="cuotas-inf">
            <h2
              id="cuotas-inf"
              className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
            >
              {resolveTemplate(cuotasSec.title, vars)}
            </h2>
            <SeoCopyRichText
              text={resolveTemplate(cuotasSec.body, vars)}
              className="mt-2 text-base leading-relaxed text-tinta-700"
            />
          </section>
        ) : null}

        <section className="mt-10 max-w-3xl" aria-labelledby="evolucion">
          <h2
            id="evolucion"
            className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
          >
            Evolución de precios
          </h2>
          <p className="mt-2 text-base leading-relaxed text-tinta-700">
            Todavía no hay tres meses de datos propios para armar el archivo
            mensual. Cuando los haya, esta sección muestra la evolución del
            precio desde en las medidas principales.
          </p>
        </section>

        {metodologia ? (
          <section className="mt-10 max-w-3xl" aria-labelledby="metodologia">
            <h2
              id="metodologia"
              className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
            >
              Metodología
            </h2>
            <SeoCopyRichText
              text={resolveTemplate(metodologia.body, vars)}
              className="mt-2 text-base leading-relaxed text-tinta-700"
            />
          </section>
        ) : null}

        {citar ? (
          <section className="mt-10 max-w-3xl" aria-labelledby="citar">
            <h2
              id="citar"
              className="text-xl font-semibold tracking-[-0.02em] text-tinta-900"
            >
              Cómo citar este informe
            </h2>
            <SeoCopyRichText
              text={resolveTemplate(
                citar.body
                  .replace(/\{enlace_csv\}/g, "")
                  .replace(/\n{2,}/g, "\n"),
                vars
              )}
              className="mt-2 text-base leading-relaxed text-tinta-700"
            />
          </section>
        ) : null}

        {faqs.length > 0 ? (
          <section className="mt-12 max-w-3xl">
            <MedidaFaq medidaLabel="informe" items={faqs} />
          </section>
        ) : null}
      </div>
    </>
  );
}
