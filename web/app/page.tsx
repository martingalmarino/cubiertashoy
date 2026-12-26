import type { Metadata } from "next";
import { PricesSourceBanner } from "@/components/PricesSourceBanner";
import { HomeFaq } from "@/components/HomeFaq";
import { MedidaCard } from "@/components/MedidaCard";
import { MedidaSearch } from "@/components/MedidaSearch";
import { AutosPopulares } from "@/components/AutosPopulares";
import { OfertasHoyLine } from "@/components/OfertasHoyLine";
import { PopularesBand } from "@/components/PopularesBand";
import { SectionEyebrow } from "@/components/SectionEyebrow";
import { TiendasRow, type TiendaResumen } from "@/components/TiendasRow";
import { TrustRow } from "@/components/TrustRow";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion/FadeIn";
import { HoyUnderline } from "@/components/visual/HoyUnderline";
import {
  getActiveStores,
  getAutosPopulares,
  getHistorial,
  getMedidas,
  getMedidasMasBuscadas,
  getMedidasPopulares,
  getOfertasBasicas,
  getPrecioDesde,
  getVehicleSearchIndex,
  isExampleData,
} from "@/lib/data";
import { SITE_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const nTiendas = await getActiveStores().then((s) => s.length);
  const description =
    nTiendas > 0
      ? `Compará precios de neumáticos y cubiertas en ${nTiendas} ${nTiendas === 1 ? "tienda" : "tiendas"} de Argentina. Por medida o por auto, actualizado dos veces al día.`
      : "Compará precios de neumáticos y cubiertas en tiendas de Argentina. Por medida o por auto, actualizado dos veces al día.";
  return {
    title: {
      absolute: "Precio neumáticos Argentina | compará cubiertas por medida",
    },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      title: SITE_NAME,
      description,
      locale: "es_AR",
      type: "website",
      url: "/",
    },
  };
}

export default async function Home() {
  const medidas = getMedidas();
  const vehicles = getVehicleSearchIndex();
  const populares = getMedidasPopulares(12);
  const [masBuscadas, activeStores] = await Promise.all([
    getMedidasMasBuscadas(8),
    getActiveStores(),
  ]);
  const nTiendasActivas = activeStores.length;
  const autosPopularesBase = getAutosPopulares(12);
  const autosPopulares = await Promise.all(
    autosPopularesBase.map(async (a) => ({
      ...a,
      precioDesde: await getPrecioDesde(a.medidaSlug),
    }))
  );

  // Misma fuente/filtro que /medida (neumáticos, sin accesorios), vía cache bulk.
  const ofertasBySlug = await Promise.all(
    medidas.map(async (m) => ({
      slug: m.slug,
      ofertas: await getOfertasBasicas(m.slug),
    }))
  );
  const historialBySlug = await Promise.all(
    masBuscadas.map(async (m) => ({
      slug: m.slug,
      hist: await getHistorial(m.slug),
    }))
  );
  const histMap = new Map(historialBySlug.map((h) => [h.slug, h.hist]));
  const ofertasMap = new Map(ofertasBySlug.map((o) => [o.slug, o.ofertas]));

  const tiendaMap = new Map<string, TiendaResumen>();
  let nOfertas = 0;
  let anyReal = false;
  let actualizadoHaceHoras: number | null = null;
  for (const { ofertas } of ofertasBySlug) {
    if (!isExampleData(ofertas) && ofertas.length > 0) anyReal = true;
    nOfertas += ofertas.length;
    for (const o of ofertas) {
      const prev = tiendaMap.get(o.tiendaId);
      if (prev) prev.ofertas += 1;
      else
        tiendaMap.set(o.tiendaId, {
          id: o.tiendaId,
          nombre: o.tiendaNombre,
          ofertas: 1,
        });
      if (
        actualizadoHaceHoras == null ||
        o.actualizadoHaceHoras < actualizadoHaceHoras
      ) {
        actualizadoHaceHoras = o.actualizadoHaceHoras;
      }
    }
  }
  const tiendas = [...tiendaMap.values()].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es")
  );
  // Conteo global de tiendas activas (no el subset con oferta en una medida).
  const nTiendas = nTiendasActivas > 0 ? nTiendasActivas : tiendas.length;

  return (
    <>
      <PricesSourceBanner ejemplo={!anyReal} />

      <section id="hero" className="grad-suave">
        <div className="mx-auto max-w-3xl px-4 pb-10 pt-10 text-center sm:pb-14 sm:pt-16 md:pb-16 md:pt-20">
          <SectionEyebrow className="justify-center">
            Comparador Argentina
          </SectionEyebrow>
          <h1 className="mt-4 font-heading text-[34px] font-extrabold leading-[1.08] tracking-[-0.03em] text-tinta-900 sm:text-[40px] md:text-[56px] md:leading-[1.05]">
            Compará el precio de tus neumáticos <HoyUnderline />
          </h1>
          <p className="mt-4 text-base text-tinta-500 md:text-lg">
            Cubiertas por medida, en las{" "}
            <strong className="font-semibold text-tinta-900">
              {nTiendas}
            </strong>{" "}
            tiendas que monitoreamos.
          </p>

          {/* MedidaSearch: no tocar markup ni estilos del componente */}
          <div id="medidas" className="scroll-mt-24">
            <MedidaSearch medidas={medidas} vehicles={vehicles} />
          </div>

          <div className="mt-4 flex justify-center sm:mt-5">
            <OfertasHoyLine
              nOfertas={nOfertas}
              nTiendas={nTiendas}
              actualizadoHaceHoras={actualizadoHaceHoras}
            />
          </div>

          <div className="mt-8 sm:mt-10">
            <TrustRow
              tiendas={nTiendas}
              ofertas={nOfertas}
              actualizadoHaceHoras={actualizadoHaceHoras}
            />
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-12 md:py-16">
        <div className="container-site">
          <PopularesBand
            medidas={populares.map((m) => ({
              slug: m.slug,
              label: m.label,
              precioDesde:
                ofertasMap.get(m.slug)?.[0]?.precioEfectivo ?? null,
            }))}
          />
        </div>
      </section>

      <section
        id="autos-populares"
        className="scroll-mt-24 py-8 sm:py-12 md:py-16"
      >
        <div className="container-site">
          <AutosPopulares autos={autosPopulares} />
        </div>
      </section>

      <section id="buscadas" className="scroll-mt-24 py-8 sm:py-12 md:py-16">
        <div className="container-site">
          <div className="max-w-2xl">
            <SectionEyebrow>Tendencias</SectionEyebrow>
            <h2 className="mt-2 font-heading text-xl font-bold tracking-[-0.025em] text-tinta-900 md:text-2xl">
              Medidas más buscadas
            </h2>
            <p className="mt-2 text-tinta-500">
              Precio desde por unidad, con la variación de la última semana.
            </p>
          </div>
          <Stagger className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {masBuscadas.map((m) => {
              const spark = (histMap.get(m.slug) ?? [])
                .slice(-30)
                .map((h) => h.mediana);
              const tiendasCount = new Set(
                (ofertasMap.get(m.slug) ?? []).map((o) => o.tiendaId)
              ).size;
              return (
                <StaggerItem key={m.slug}>
                  <MedidaCard
                    medida={m}
                    sparkline={spark}
                    tiendasCount={tiendasCount}
                  />
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      <section id="tiendas" className="scroll-mt-24 py-8 sm:py-12 md:py-16">
        <div className="container-site">
          <div className="max-w-xl">
            <SectionEyebrow>Tiendas</SectionEyebrow>
            <h2 className="mt-2 font-heading text-xl font-bold tracking-[-0.025em] text-tinta-900 md:text-2xl">
              Tiendas que comparamos
            </h2>
            <p className="mt-2 text-tinta-500">
              Solo las que ya tienen ofertas en nuestros datos.
            </p>
          </div>
          <div className="mt-6">
            <TiendasRow tiendas={tiendas} />
          </div>
        </div>
      </section>

      <section
        id="autos"
        className="scroll-mt-24 border-t border-borde py-8 sm:py-12 md:py-16"
      >
        <div className="container-site max-w-3xl">
          <FadeIn>
            <SectionEyebrow>FAQ</SectionEyebrow>
            <h2 className="mt-2 font-heading text-xl font-bold tracking-[-0.025em] text-tinta-900 md:text-2xl">
              Preguntas frecuentes
            </h2>
            <div className="mt-6">
              <HomeFaq
                nTiendas={nTiendas}
                tiendaNombres={activeStores.map((s) => s.nombre)}
              />
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}
