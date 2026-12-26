/** Guías P1 + revisión SEO. */
import type { SeoCopyEntry, SeoCopyFaq, SeoCopySection } from '@/lib/seo-copy';

export type GuiaEntry = SeoCopyEntry & {
  requiresOrigenClassification?: boolean;
  altH2Baratas?: string | null;
  datePublished: string;
};

export const GUIAS_HUB = {
  "title": "Guías de cubiertas y neumáticos | Precio Neumáticos",
  "metaDescription": "Guías para elegir cubiertas: medir el flanco, cuándo cambiarlas, Fate vs Pirelli y si convienen las cubiertas chinas.",
  "h1": "Guías de cubiertas y neumáticos",
  "lead": "Textos cortos para comprar cubiertas con datos del comparador: medida del flanco, cuándo cambiarlas y cruces de marca frecuentes."
} as const;

export const GUIAS: Record<string, GuiaEntry> = {
  "fate-vs-pirelli": {
    "slug": "fate-vs-pirelli",
    "path": "/guias/fate-vs-pirelli",
    "title": "Fate vs Pirelli: precios por medida | Precio Neumáticos",
    "metaDescription": "¿Fate o Pirelli? Compará el precio desde de cada marca en las mismas medidas, con datos de tiendas argentinas actualizados al {fecha_actualizacion}.",
    "h1": "Fate vs Pirelli: ¿cuál conviene según el precio?",
    "lead": "No hay una ganadora única: depende de la medida, el modelo y el precio del día. Al {fecha_actualizacion}, en las medidas donde relevamos las dos marcas, la diferencia de precio desde entre Fate y Pirelli va de {diferencia_min_pct} a {diferencia_max_pct}. Abajo tenés la comparación medida por medida.",
    "secciones": [
      {
        "title": "¿Fate o Pirelli, cuál es mejor?",
        "body": "En precio, mirá la tabla: comparamos el precio desde por unidad de cada marca en la misma medida. En prestaciones no hacemos pruebas propias, así que no armamos un ranking de calidad. Para elegir, además del precio, revisá los índices de carga y velocidad, la fecha de fabricación (DOT), la garantía y el uso que le das al auto."
      },
      {
        "title": "Precio de Fate y Pirelli por medida",
        "body": "| Medida | Fate desde | Pirelli desde | Más barata | Diferencia |\n|---|---|---|---|---|\n| [175/65 R14](/medida/175-65-r14) | {precio_min_fate_175_65_r14} | {precio_min_pirelli_175_65_r14} | {marca_mas_barata_175_65_r14} | {diferencia_175_65_r14} |\n| [175/70 R14](/medida/175-70-r14) | {precio_min_fate_175_70_r14} | {precio_min_pirelli_175_70_r14} | {marca_mas_barata_175_70_r14} | {diferencia_175_70_r14} |\n| [185/65 R14](/medida/185-65-r14) | {precio_min_fate_185_65_r14} | {precio_min_pirelli_185_65_r14} | {marca_mas_barata_185_65_r14} | {diferencia_185_65_r14} |\n| [185/60 R15](/medida/185-60-r15) | {precio_min_fate_185_60_r15} | {precio_min_pirelli_185_60_r15} | {marca_mas_barata_185_60_r15} | {diferencia_185_60_r15} |\n| [185/65 R15](/medida/185-65-r15) | {precio_min_fate_185_65_r15} | {precio_min_pirelli_185_65_r15} | {marca_mas_barata_185_65_r15} | {diferencia_185_65_r15} |\n\nFuente: Precio Neumáticos, precios por unidad relevados en {n_tiendas} tiendas online al {fecha_actualizacion}. Si una marca no tiene oferta en una medida, se saca esa fila."
      },
      {
        "title": "¿Qué modelos se comparan?",
        "body": "En las búsquedas aparecen cruces puntuales, como Fate Sentiva contra Pirelli Cinturato P1. Dentro de cada marca hay modelos de distinta gama, así que dos cubiertas de la misma marca pueden tener precios muy distintos. Compará modelo contra modelo cuando puedas. Los modelos de cada marca están en [Neumáticos Fate](/marca/fate) y [Neumáticos Pirelli](/marca/pirelli)."
      },
      {
        "title": "¿Fate sigue siendo una opción después del cierre de la fábrica?",
        "body": "Fate cerró su planta de San Fernando el 18 de febrero de 2026, pero sigue habiendo ofertas de Fate en tiendas online: {n_ofertas_fate} al {fecha_actualizacion}. Si el stock baja, es probable que la diferencia de precio con otras marcas cambie. Por eso esta comparación se actualiza con los datos del sitio."
      },
      {
        "title": "Otras alternativas en la misma medida",
        "body": "Si buscás cuidar el presupuesto, mirá también [Firestone](/marca/firestone) y las marcas económicas que aparecen en tu medida, como [Xbri](/marca/xbri). Cada página de medida muestra todas las marcas ordenadas por precio: [175/65 R14](/medida/175-65-r14), [185/65 R15](/medida/185-65-r15) y [175/70 R14](/medida/175-70-r14). Si dudás entre marcas económicas y de primera marca, leé [¿Convienen las cubiertas chinas?](/guias/cubiertas-chinas-convienen)."
      }
    ],
    "faqs": [
      {
        "q": "¿Fate o Pirelli, cuál es más barata?",
        "a": "Depende de la medida. En la tabla de esta página ves el precio desde de cada marca por medida, actualizado al {fecha_actualizacion}."
      },
      {
        "q": "¿Pirelli dura más que Fate?",
        "a": "No tenemos pruebas propias de duración y no publicamos rankings de calidad. La duración depende del modelo, la presión, la alineación y el uso. Compará la garantía de cada fabricante."
      },
      {
        "q": "¿Pirelli Formula es lo mismo que Pirelli?",
        "a": "Formula es una segunda marca del grupo Pirelli, orientada a un precio más accesible. En el sitio puede aparecer dentro de las ofertas de Pirelli; fijate el modelo en cada oferta."
      },
      {
        "q": "¿Conviene comprar Fate o Pirelli en cuotas?",
        "a": "Mirá el precio final y la cantidad de cuotas sin interés de cada oferta. A veces una marca más cara en efectivo termina siendo conveniente por la financiación, o al revés. Las ofertas con cuotas están en [cubiertas en cuotas](/cuotas)."
      },
      {
        "q": "¿Dónde veo todas las ofertas de cada marca?",
        "a": "En las páginas de Neumáticos Fate y Neumáticos Pirelli, con medidas y precios desde."
      }
    ],
    "requiresOrigenClassification": false,
    "altH2Baratas": null,
    "datePublished": "2026-12-25"
  },
  "cubiertas-chinas-convienen": {
    "slug": "cubiertas-chinas-convienen",
    "path": "/guias/cubiertas-chinas-convienen",
    "title": "¿Convienen las cubiertas chinas? | Precio Neumáticos",
    "metaDescription": "¿Las cubiertas chinas son buenas? Compará su precio con el de otras marcas en la misma medida y mirá qué revisar antes de comprar.",
    "h1": "¿Convienen las cubiertas chinas?",
    "lead": "Pueden convenir si la diferencia de precio es grande y la cubierta cumple con los índices de carga y velocidad que pide tu auto. No todas las marcas chinas son iguales, y no hacemos pruebas propias de calidad. Lo que sí podemos mostrarte es cuánto cuestan frente a otras marcas en la misma medida, con datos al {fecha_actualizacion}.",
    "secciones": [
      {
        "title": "¿Qué se entiende por \"cubiertas chinas\"?",
        "body": "En las búsquedas, \"cubiertas chinas\" suele agrupar a las marcas de origen chino y, a veces, a cualquier marca asiática económica. No es lo mismo: hay marcas asiáticas de otros países, como [Yokohama](/marca/yokohama), que es japonesa. Además, el país de la marca no siempre es el país donde se fabricó esa cubierta: eso figura en el flanco. Por eso conviene mirar la marca y el modelo puntuales, no solo la etiqueta de \"china\"."
      },
      {
        "title": "¿Cuánto más baratas son?",
        "body": "La diferencia cambia según la medida. En la tabla comparamos, para cada medida, el precio desde de las marcas chinas con oferta en el sitio contra el precio desde de la medida y contra una marca de referencia.\n\n| Medida | Más barata de marca china | Marca | Desde de la medida | {marca_referencia} desde |\n|---|---|---|---|---|\n| [175/65 R14](/medida/175-65-r14) | {precio_min_china_175_65_r14} | {marca_china_175_65_r14} | {precio_min_175_65_r14} | {precio_min_referencia_175_65_r14} |\n| [185/65 R15](/medida/185-65-r15) | {precio_min_china_185_65_r15} | {marca_china_185_65_r15} | {precio_min_185_65_r15} | {precio_min_referencia_185_65_r15} |\n| [185/70 R14](/medida/185-70-r14) | {precio_min_china_185_70_r14} | {marca_china_185_70_r14} | {precio_min_185_70_r14} | {precio_min_referencia_185_70_r14} |\n| [175/70 R14](/medida/175-70-r14) | {precio_min_china_175_70_r14} | {marca_china_175_70_r14} | {precio_min_175_70_r14} | {precio_min_referencia_175_70_r14} |\n\nFuente: Precio Neumáticos, precios por unidad relevados en {n_tiendas} tiendas online al {fecha_actualizacion}.\n\n**Para implementación:** la lista de marcas que cuentan como \"chinas\" en esta tabla tiene que salir de una clasificación con fuente (país de origen de la marca), cargada por marca en los datos. Si no hay esa clasificación, no mostrar la tabla y dejar solo el texto. {marca_referencia} es una marca de primera línea con oferta en esas medidas, por ejemplo Pirelli. Si una medida no tiene oferta de marcas chinas, se saca la fila."
      },
      {
        "title": "¿Las cubiertas chinas son buenas?",
        "body": "No hay una respuesta única, porque depende de la marca y del modelo. Hay fabricantes chinos grandes y marcas propias de distribuidores que encargan la producción a distintas fábricas. Por ejemplo, [Xbri](/marca/xbri) es una marca comercializada en Brasil que hoy encarga su producción a fabricantes de Asia. No hacemos pruebas propias, así que no ordenamos marcas por calidad. Lo que podés hacer es comparar datos concretos de la cubierta que vas a comprar."
      },
      {
        "title": "Qué mirar antes de comprar una cubierta china",
        "body": "- **Medida exacta:** tiene que ser la del flanco de tu cubierta actual. Si no sabés leerla, mirá [cómo leer la medida de la cubierta](/guias/como-leer-la-medida-de-la-cubierta).\n- **Índices de carga y velocidad:** iguales o mayores a los que indica el fabricante del auto. Nunca menores.\n- **Fecha de fabricación (DOT):** los últimos cuatro dígitos indican la semana y el año. Preferí cubiertas recientes.\n- **Garantía:** preguntá qué cubre y quién la hace valer en Argentina.\n- **Precio final:** compará efectivo, cuotas y si incluye colocación y balanceo."
      },
      {
        "title": "¿Cuándo conviene una marca de primera línea?",
        "body": "Si hacés muchos kilómetros por ruta, viajás con el auto cargado o priorizás el frenado en mojado, puede tener sentido pagar más por una marca con más trayectoria, siempre comparando el modelo puntual. Si el uso es mayormente urbano y la diferencia de precio es grande, una marca económica que cumpla los índices puede ser una opción razonable. En los dos casos, compará dentro de tu medida."
      }
    ],
    "faqs": [
      {
        "q": "¿Las cubiertas chinas son buenas?",
        "a": "Depende de la marca y del modelo. No hacemos pruebas propias de calidad. Antes de comprar, revisá que la medida y los índices de carga y velocidad sean los correctos, la fecha de fabricación y la garantía."
      },
      {
        "q": "¿Cuánto más baratas son las cubiertas chinas?",
        "a": "Depende de la medida y de la marca. Compará las ofertas ordenadas por precio en la página de tu medida, al {fecha_actualizacion}."
      },
      {
        "q": "¿Todas las marcas asiáticas son chinas?",
        "a": "No. Hay marcas asiáticas de otros países, como Yokohama, que es japonesa. Además, una marca puede fabricar en un país distinto al de su origen; el país de fabricación figura en el flanco de la cubierta."
      },
      {
        "q": "¿Qué marcas chinas hay en Argentina?",
        "a": "La oferta cambió mucho: en 2026 entraron al país muchas marcas asiáticas nuevas, según datos de importación publicados por Infobae (09/06/2026). En [marcas de neumáticos](/marca) ves las marcas que hoy tienen ofertas en las tiendas que comparamos."
      },
      {
        "q": "¿Las cubiertas chinas tienen garantía?",
        "a": "Depende de la marca y de quien la vende. Antes de comprar, preguntá en la tienda qué cubre la garantía, por cuánto tiempo y dónde se hace el reclamo."
      }
    ],
    "requiresOrigenClassification": true,
    "altH2Baratas": "La diferencia de precio cambia según la medida. Para comparar, mirá las ofertas ordenadas por precio en la página de tu medida, por ejemplo [175/65 R14](/medida/175-65-r14) o [185/65 R15](/medida/185-65-r15).",
    "datePublished": "2026-12-25"
  },
  "cuando-cambiar-las-cubiertas": {
    "slug": "cuando-cambiar-las-cubiertas",
    "path": "/guias/cuando-cambiar-las-cubiertas",
    "title": "Cuándo cambiar las cubiertas del auto | Precio Neumáticos",
    "metaDescription": "Cuándo cambiar las cubiertas: si el dibujo llega a 1,6 mm, el mínimo legal en Argentina, o si ves cortes, deformaciones o desgaste irregular.",
    "h1": "Cuándo cambiar las cubiertas del auto",
    "lead": "Tenés que cambiar las cubiertas cuando la profundidad del dibujo llega a 1,6 mm, que es el mínimo legal en Argentina, o antes si tienen cortes, deformaciones, desgaste irregular o pierden presión seguido. Los indicadores de desgaste que trae la cubierta te muestran cuándo estás cerca de ese límite.",
    "secciones": [
      {
        "title": "¿Cuál es la profundidad mínima legal del dibujo?",
        "body": "En Argentina, la Ley Nacional de Tránsito 24.449 prohíbe circular con cubiertas con fallas o sin la profundidad legal de los canales en la banda de rodamiento. Su reglamentación fija esa profundidad mínima en 1,6 mm para autos. Por debajo de ese valor, la cubierta no cumple y además pierde capacidad para evacuar agua."
      },
      {
        "title": "¿Cómo sé si mis cubiertas llegaron al límite?",
        "body": "- **Indicadores de desgaste:** son pequeños tacos de goma dentro de los canales principales, de 1,6 mm de altura. Cuando el dibujo queda al mismo nivel que esos tacos, llegó al mínimo.\n- **Profundímetro o calibre:** mide la profundidad en milímetros. Medí en varios puntos, porque el desgaste puede no ser parejo.\n- **Una moneda:** sirve como referencia casera, pero no reemplaza una medición. Si tenés dudas, pedí que la revisen en una gomería.\n\nNo esperes a llegar justo a 1,6 mm si notás que el auto frena peor o pierde agarre en piso mojado."
      },
      {
        "title": "Otras señales de que hay que cambiar las cubiertas",
        "body": "- Cortes, grietas o rajaduras en el flanco o en la banda de rodamiento.\n- Deformaciones, como un bulto o una \"hernia\" en el costado.\n- Desgaste irregular: más gastada de un lado, en el centro o en los bordes. Puede indicar problemas de presión, alineación o suspensión.\n- Pérdida de presión frecuente.\n- Vibraciones nuevas al andar, después de descartar el balanceo.\n\nSi ves un bulto o un corte profundo, no sigas usando esa cubierta hasta que la revise un profesional."
      },
      {
        "title": "¿Y la antigüedad de la cubierta?",
        "body": "Aunque tenga dibujo, una cubierta muy vieja puede tener la goma endurecida o agrietada. Revisá la fecha de fabricación en el flanco: son cuatro dígitos, los dos primeros indican la semana y los dos últimos el año. Por ejemplo, 2322 es la semana 23 de 2022. Si la cubierta tiene muchos años o muestra grietas, hacela revisar aunque el dibujo esté bien."
      },
      {
        "title": "¿Cambio 2 o las 4 cubiertas?",
        "body": "Si cambiás solo dos, lo habitual es poner las nuevas en el eje trasero, para mantener la estabilidad atrás, y pasar las mejores de las que quedan adelante. Si las cuatro están gastadas o dañadas, conviene cambiarlas todas. En un mismo eje, las dos cubiertas tienen que ser de la misma medida."
      },
      {
        "title": "Cuánto salen las cubiertas nuevas",
        "body": "Cuando decidas cambiarlas, compará precios por medida. Algunas de las más buscadas:\n\n| Medida | Desde (por unidad) | Autos del catálogo |\n|---|---|---|\n| [175/65 R14](/medida/175-65-r14) | {precio_min_175_65_r14} | [Fiat Siena](/auto/fiat-siena), [Citroën Berlingo](/auto/citroen-berlingo) |\n| [175/70 R14](/medida/175-70-r14) | {precio_min_175_70_r14} | [Volkswagen Gol Trend](/auto/volkswagen-gol-trend) |\n| [185/65 R15](/medida/185-65-r15) | {precio_min_185_65_r15} | [Chevrolet Onix](/auto/chevrolet-onix) LT, [Fiat Cronos](/auto/fiat-cronos) 1.3 |\n| [185/70 R14](/medida/185-70-r14) | {precio_min_185_70_r14} | Onix Joy, [Prisma](/auto/chevrolet-prisma), [Logan](/auto/renault-logan), [Sandero](/auto/renault-sandero) |\n| [205/55 R16](/medida/205-55-r16) | {precio_min_205_55_r16} | Fiat Cronos 1.8 |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}. Si querés pagar en cuotas, mirá [cubiertas en cuotas sin interés](/cuotas)."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuándo hay que cambiar las cubiertas del auto?",
        "a": "Cuando la profundidad del dibujo llega a 1,6 mm, el mínimo legal en Argentina, o antes si tienen cortes, deformaciones, desgaste irregular o pierden presión seguido. Los indicadores de desgaste de la cubierta muestran cuándo estás cerca del límite."
      },
      {
        "q": "¿Cuál es la profundidad mínima legal de las cubiertas en Argentina?",
        "a": "Es de 1,6 mm para autos, según la reglamentación de la Ley Nacional de Tránsito 24.449. Por debajo de ese valor, la cubierta no cumple con la norma."
      },
      {
        "q": "¿Cómo sé si mis cubiertas están gastadas?",
        "a": "Mirá los indicadores de desgaste, unos tacos de 1,6 mm dentro de los canales principales. Si el dibujo quedó al mismo nivel que esos tacos, la cubierta llegó al mínimo. También podés medir con un profundímetro."
      },
      {
        "q": "¿Hay que cambiar las cubiertas por antigüedad aunque tengan dibujo?",
        "a": "Una cubierta muy vieja puede tener la goma endurecida o agrietada aunque conserve dibujo. Revisá la fecha de fabricación en el flanco y, si tiene muchos años o grietas, hacela revisar en una gomería."
      },
      {
        "q": "¿Conviene cambiar 2 o las 4 cubiertas?",
        "a": "Si cambiás solo dos, lo habitual es poner las nuevas atrás. Si las cuatro están gastadas o dañadas, conviene cambiarlas todas. En un mismo eje, las dos cubiertas tienen que ser de la misma medida."
      }
    ],
    "requiresOrigenClassification": false,
    "altH2Baratas": null,
    "datePublished": "2026-12-25"
  },
  "como-leer-la-medida-de-la-cubierta": {
    "slug": "como-leer-la-medida-de-la-cubierta",
    "path": "/guias/como-leer-la-medida-de-la-cubierta",
    "title": "Cómo leer la medida de la cubierta | Precio Neumáticos",
    "metaDescription": "Cómo leer la medida del flanco, como 175/65 R14 82T: ancho, perfil, rodado, índice de carga e índice de velocidad.",
    "h1": "Cómo leer la medida de la cubierta",
    "lead": "La medida está escrita en el flanco de la cubierta. En 175/65 R14 82T, el 175 es el ancho en milímetros, el 65 es el perfil (la altura del flanco como porcentaje del ancho), la R indica que es radial, el 14 es el diámetro de la llanta en pulgadas, el 82 es el índice de carga y la T, el índice de velocidad.",
    "secciones": [
      {
        "title": "Dónde está la medida de la cubierta",
        "body": "En el costado de la cubierta, que se llama flanco. Buscá una combinación de números y letras como 175/65 R14. Si no podés leerla, también suele figurar en la etiqueta de la puerta del conductor o en el manual del auto."
      },
      {
        "title": "Qué significa cada parte de 175/65 R14",
        "body": "| Parte | Qué indica | En 175/65 R14 |\n|---|---|---|\n| 175 | Ancho de la cubierta, en milímetros | 175 mm de ancho |\n| 65 | Perfil: altura del flanco como porcentaje del ancho | El flanco mide el 65 % de 175 mm |\n| R | Construcción radial | Radial |\n| 14 | Diámetro de la llanta, en pulgadas (el rodado) | Llanta de 14 pulgadas |\n| 82 | Índice de carga | Código de la carga máxima que soporta |\n| T | Índice de velocidad | Código de la velocidad máxima admitida |\n\nVer precios de [cubiertas 175/65 R14](/medida/175-65-r14)."
      },
      {
        "title": "¿Qué es el perfil de la cubierta?",
        "body": "El perfil es la altura del flanco expresada como porcentaje del ancho. En una 175/65, el flanco mide el 65 % de 175 mm. Un número más bajo indica un flanco más bajo: una 185/55 R15 tiene menos flanco que una [185/65 R15](/medida/185-65-r15). Por eso dos cubiertas con el mismo ancho y la misma llanta pueden tener distinta altura total."
      },
      {
        "title": "¿Qué son el índice de carga y el índice de velocidad?",
        "body": "Son los códigos que siguen a la medida. El índice de carga indica la carga máxima que soporta la cubierta y el índice de velocidad, la velocidad máxima para la que está diseñada. Cada número y cada letra corresponden a un valor en una tabla del fabricante. Al cambiar las cubiertas, usá índices iguales o mayores a los que indica el fabricante del auto, nunca menores."
      },
      {
        "title": "¿Por qué importa leer bien la medida?",
        "body": "Porque medidas parecidas no son intercambiables. Por ejemplo:\n- [175/70 R13](/medida/175-70-r13) y [175/70 R14](/medida/175-70-r14) cambian el rodado. La primera es la del [Volkswagen Gol Power](/auto/volkswagen-gol-power) y la segunda, la del [Gol Trend](/auto/volkswagen-gol-trend).\n- [195/55 R15](/medida/195-55-r15) y [195/55 R16](/medida/195-55-r16) también cambian el rodado.\n- 185/60 R15 y 185/65 R15 tienen distinto perfil.\n\nUn mismo modelo puede usar medidas distintas según la versión. El [Chevrolet Onix](/auto/chevrolet-onix), por ejemplo, usa 185/70 R14 en la versión Joy y 185/65 R15 en la LT, según nuestro catálogo."
      },
      {
        "title": "Otros datos que aparecen en el flanco",
        "body": "- **Fecha de fabricación:** cuatro dígitos; los dos primeros son la semana y los dos últimos, el año.\n- **Marca y modelo:** por ejemplo, Pirelli Cinturato P1.\n- **Indicadores de desgaste:** marcas en el borde que señalan dónde están los tacos de desgaste.\n- **País de fabricación.**"
      },
      {
        "title": "Ya sé mi medida, ¿dónde comparo precios?",
        "body": "Buscá tu medida en el [listado de medidas](/medidas) o entrá directo, por ejemplo a [175/65 R14](/medida/175-65-r14), [185/65 R15](/medida/185-65-r15) o [205/55 R16](/medida/205-55-r16). Si sabés qué auto tenés, mirá también las páginas por auto, como [cubiertas para Gol Trend](/auto/volkswagen-gol-trend). Para saber si llegó el momento de cambiarlas, leé [cuándo cambiar las cubiertas](/guias/cuando-cambiar-las-cubiertas)."
      }
    ],
    "faqs": [
      {
        "q": "¿Cómo sé qué medida de cubierta tiene mi auto?",
        "a": "Leé el flanco de la cubierta: vas a ver una combinación como 175/65 R14. También suele figurar en la etiqueta de la puerta del conductor o en el manual del auto."
      },
      {
        "q": "¿Qué significa 175/65 R14?",
        "a": "El 175 es el ancho en milímetros, el 65 es el perfil (la altura del flanco como porcentaje del ancho), la R indica construcción radial y el 14 es el diámetro de la llanta en pulgadas."
      },
      {
        "q": "¿Qué significan los números y letras después de la medida, como 82T?",
        "a": "El 82 es el índice de carga y la T es el índice de velocidad. Al cambiar las cubiertas, usá índices iguales o mayores a los que indica el fabricante del auto."
      },
      {
        "q": "¿Es lo mismo 175/70 R13 que 175/70 R14?",
        "a": "No. Tienen el mismo ancho y perfil, pero distinto diámetro de llanta: 13 contra 14 pulgadas. No se pueden intercambiar sin cambiar la llanta."
      },
      {
        "q": "¿Puedo poner una medida distinta a la original?",
        "a": "Solo si es una equivalencia válida para tu auto y se respetan los índices de carga y velocidad. Antes de cambiar de medida, consultalo en una gomería."
      }
    ],
    "requiresOrigenClassification": false,
    "altH2Baratas": null,
    "datePublished": "2026-12-25"
  }
};

export function getGuia(slug: string): GuiaEntry | null {
  return GUIAS[slug] ?? null;
}

export function listGuias(): GuiaEntry[] {
  return Object.values(GUIAS);
}
