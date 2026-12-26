/** Copy /cuotas — pieza P1 + revisión SEO. */
import type { SeoCopyEntry } from '@/lib/seo-copy';

export const CUOTAS_COPY: SeoCopyEntry = {
  "slug": "cuotas",
  "path": "/cuotas",
  "title": "Neumáticos en cuotas sin interés | Precio Neumáticos",
  "metaDescription": "Ofertas de cubiertas en cuotas sin interés, ordenadas por cantidad de cuotas y precio. Filtrá por medida y compará el precio por unidad y el valor de cada cuota.",
  "h1": "Cubiertas en cuotas sin interés",
  "lead": "En esta página están las ofertas de neumáticos con cuotas sin interés que publican las tiendas que comparamos: {n_ofertas_cuotas} ofertas al {fecha_actualizacion}, con hasta {cuotas_max} cuotas sin interés. También se buscan como neumáticos en cuotas. Filtrá por medida para ver solo las cubiertas de tu auto.",
  "secciones": [
    {
      "title": "Cómo comparar cubiertas en cuotas",
      "body": "- **Mirá el precio total, no solo la cuota.** Una oferta en más cuotas puede tener un precio total más alto que otra en menos cuotas o de contado.\n- **Compará por unidad.** Si la tienda vende un kit de 2 o 4, dividimos el precio para que la comparación sea justa.\n- **Revisá si el descuento es real.** Marcamos como \"descuento inflado\" cuando el precio \"antes\" tachado está por encima del historial de 90 días.\n- **Confirmá en la tienda.** Las cuotas sin interés dependen del banco, la tarjeta y la promoción del momento. El número que mostramos es el máximo publicado por la tienda; en el pago puede cambiar."
    },
    {
      "title": "¿Cuotas o contado?",
      "body": "Si podés pagar de contado, fijate si la tienda tiene un precio en efectivo distinto del precio con tarjeta. Cuando la tienda separa los dos precios, los mostramos en cada oferta. Si la diferencia es chica, las cuotas sin interés te permiten pagar lo mismo a lo largo del tiempo; si es grande, el contado puede convenir más."
    }
  ],
  "faqs": [
    {
      "q": "¿Qué significa que las cuotas sean sin interés?",
      "a": "Significa que el total que pagás en cuotas es igual al precio publicado: no se suma interés. Igual conviene comparar el precio total con el de otras ofertas, porque una tienda puede tener un precio de lista más alto."
    },
    {
      "q": "¿Cuántas cuotas sin interés hay para comprar cubiertas?",
      "a": "Depende de la tienda, el banco y la promoción. Al {fecha_actualizacion}, las ofertas de esta página llegan hasta {cuotas_max} cuotas sin interés. El listado está ordenado por cantidad de cuotas y precio."
    },
    {
      "q": "¿Las cuotas sin interés son iguales para todas las tarjetas?",
      "a": "No. Cada tienda acuerda las promociones con bancos y tarjetas, y pueden cambiar de un mes a otro. Antes de comprar, revisá en la tienda qué tarjetas entran en la promoción."
    },
    {
      "q": "¿Conviene pagar las cubiertas en cuotas o en efectivo?",
      "a": "Compará el precio en efectivo con el precio en cuotas de la misma oferta. Si son iguales, las cuotas sin interés no te cuestan más. Si el efectivo es más barato, hacé la cuenta según cuánto te importa pagar en el momento."
    },
    {
      "q": "¿El precio en cuotas es por cubierta o por el juego?",
      "a": "Es por unidad. Si la tienda publica un kit de 2 o 4 cubiertas, mostramos el precio dividido por la cantidad."
    },
    {
      "q": "¿Puedo ver las cuotas de una medida en particular?",
      "a": "Sí. Usá el filtro por medida de esta página o entrá a la página de tu medida, por ejemplo [175/65 R14](/medida/175-65-r14), donde cada oferta muestra las cuotas informadas."
    }
  ]
};

export function getCuotasCopy(): SeoCopyEntry {
  return CUOTAS_COPY;
}
