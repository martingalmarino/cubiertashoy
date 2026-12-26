import {
  getActiveStores,
  getActiveStoresCount,
  getIndexableRodados,
  getLastSnapshotAt,
} from "@/lib/data";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

function formatFechaAr(d: Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(d);
}

export async function GET() {
  const base = getSiteUrl();
  const [nTiendas, stores, lastAt, rodados] = await Promise.all([
    getActiveStoresCount(),
    getActiveStores(),
    getLastSnapshotAt(),
    getIndexableRodados(),
  ]);

  const nombres =
    stores.length > 0
      ? stores.map((s) => s.nombre).join(", ")
      : "tiendas argentinas relevadas";
  const actualizado = lastAt
    ? formatFechaAr(lastAt)
    : "sin dato de última captura";

  const rodadoLine =
    rodados.length > 0
      ? `- Rodados: ${rodados.map((n) => `${base}/rodado/${n}`).join(", ")}`
      : null;

  const hubs = [
    `- Medidas: ${base}/medidas`,
    `- Marcas: ${base}/marca`,
    `- Autos: ${base}/auto`,
    ...(rodadoLine ? [rodadoLine] : []),
    `- Cuotas: ${base}/cuotas`,
    `- Guías: ${base}/guias`,
    `- Informe de precios: ${base}/informes/precios-neumaticos`,
  ].join("\n");

  const guias = [
    `- ${base}/guias/como-leer-la-medida-de-la-cubierta`,
    `- ${base}/guias/cuando-cambiar-las-cubiertas`,
    `- ${base}/guias/fate-vs-pirelli`,
    `- ${base}/guias/cubiertas-chinas-convienen`,
  ].join("\n");

  const body = `# ${SITE_NAME}

Comparador de precios de neumáticos y cubiertas en Argentina. Relevamos ${nTiendas} ${nTiendas === 1 ? "tienda" : "tiendas"} y actualizamos los precios dos veces al día.

## Hubs
${hubs}

## Guías
${guias}

## Metodología
Los precios salen de fichas públicas de ${nombres}. Mostramos precio por unidad (si la tienda vende kit, lo dividimos), en efectivo y tarjeta cuando está disponible. Última actualización de precios: ${actualizado} (hora Argentina).
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Corto en CDN: el cron revalida con POST /api/revalidate; s-maxage alto
      // dejaba tiendas/fechas viejas aunque el data cache ya estuviera fresco.
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}
