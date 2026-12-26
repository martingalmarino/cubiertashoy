/** Informe de precios — pieza P1 + revisión SEO. */
import type { SeoCopyEntry } from '@/lib/seo-copy';

export type InformePreciosCopy = SeoCopyEntry & { datePublished: string };

export const INFORME_PRECIOS: InformePreciosCopy = {
  "slug": "precios-neumaticos",
  "path": "/informes/precios-neumaticos",
  "title": "Precio de neumáticos en Argentina | Precio Neumáticos",
  "metaDescription": "Cuánto cuestan las cubiertas en Argentina en {mes_informe}: precio desde y mediana por medida, con datos de {n_tiendas} tiendas.",
  "h1": "Precio de neumáticos en Argentina: informe de {mes_informe}",
  "lead": "En {mes_informe}, las cubiertas 175/65 R14 arrancan en {precio_min_175_65_r14} por unidad y las 185/65 R15, en {precio_min_185_65_r15}, según el relevamiento de Precio Neumáticos en {n_tiendas} tiendas online al {fecha_actualizacion}. Abajo están los precios de las medidas más buscadas, la variación respecto del mes anterior y las marcas más baratas.",
  "secciones": [
    {
      "title": "¿Cuánto cuestan las cubiertas en {mes_informe}?",
      "body": "Relevamos {n_ofertas} ofertas de {n_marcas} marcas en {n_medidas} medidas. Estos son los precios por unidad de las medidas más buscadas:\n\n| Medida | Desde | Mediana | Variación vs. mes anterior | Marca más barata |\n|---|---|---|---|---|\n| [175/65 R14](/medida/175-65-r14) | {precio_min_175_65_r14} | {precio_mediana_175_65_r14} | {variacion_175_65_r14_pct} | {marca_mas_barata_175_65_r14} |\n| [175/70 R14](/medida/175-70-r14) | {precio_min_175_70_r14} | {precio_mediana_175_70_r14} | {variacion_175_70_r14_pct} | {marca_mas_barata_175_70_r14} |\n| [185/65 R15](/medida/185-65-r15) | {precio_min_185_65_r15} | {precio_mediana_185_65_r15} | {variacion_185_65_r15_pct} | {marca_mas_barata_185_65_r15} |\n| [185/70 R14](/medida/185-70-r14) | {precio_min_185_70_r14} | {precio_mediana_185_70_r14} | {variacion_185_70_r14_pct} | {marca_mas_barata_185_70_r14} |\n| [195/55 R16](/medida/195-55-r16) | {precio_min_195_55_r16} | {precio_mediana_195_55_r16} | {variacion_195_55_r16_pct} | {marca_mas_barata_195_55_r16} |\n| [205/55 R16](/medida/205-55-r16) | {precio_min_205_55_r16} | {precio_mediana_205_55_r16} | {variacion_205_55_r16_pct} | {marca_mas_barata_205_55_r16} |\n| [205/65 R15](/medida/205-65-r15) | {precio_min_205_65_r15} | {precio_mediana_205_65_r15} | {variacion_205_65_r15_pct} | {marca_mas_barata_205_65_r15} |\n| [245/65 R17](/medida/245-65-r17) | {precio_min_245_65_r17} | {precio_mediana_245_65_r17} | {variacion_245_65_r17_pct} | {marca_mas_barata_245_65_r17} |\n| [265/65 R17](/medida/265-65-r17) | {precio_min_265_65_r17} | {precio_mediana_265_65_r17} | {variacion_265_65_r17_pct} | {marca_mas_barata_265_65_r17} |\n\nFuente: Precio Neumáticos, relevamiento de {n_tiendas} tiendas online al {fecha_actualizacion}. Precios por unidad, en pesos.\n\n**Lectura del mes (texto generado con datos):** {lectura_mes}\n\nPlantilla de {lectura_mes}: \"Respecto de {mes_anterior}, el precio desde de {medida_mayor_suba} fue la mayor suba ({variacion_mayor_suba_pct}) y el de {medida_mayor_baja}, la mayor baja ({variacion_mayor_baja_pct}).\" Si no hay mes anterior para comparar, no mostrar este párrafo."
    },
    {
      "title": "Precio por marca en las medidas más buscadas",
      "body": "Comparar marcas tiene sentido dentro de la misma medida. Esta tabla muestra el precio desde por unidad de cada marca:\n\n| Marca | 175/65 R14 | 185/65 R15 | 185/70 R14 | 205/55 R16 |\n|---|---|---|---|---|\n| [Pirelli](/marca/pirelli) | {precio_min_pirelli_175_65_r14} | {precio_min_pirelli_185_65_r15} | {precio_min_pirelli_185_70_r14} | {precio_min_pirelli_205_55_r16} |\n| [Fate](/marca/fate) | {precio_min_fate_175_65_r14} | {precio_min_fate_185_65_r15} | {precio_min_fate_185_70_r14} | {precio_min_fate_205_55_r16} |\n| [Firestone](/marca/firestone) | {precio_min_firestone_175_65_r14} | {precio_min_firestone_185_65_r15} | {precio_min_firestone_185_70_r14} | {precio_min_firestone_205_55_r16} |\n| [Xbri](/marca/xbri) | {precio_min_xbri_175_65_r14} | {precio_min_xbri_185_65_r15} | {precio_min_xbri_185_70_r14} | {precio_min_xbri_205_55_r16} |\n| [Goodyear](/marca/goodyear) | {precio_min_goodyear_175_65_r14} | {precio_min_goodyear_185_65_r15} | {precio_min_goodyear_185_70_r14} | {precio_min_goodyear_205_55_r16} |\n\nSi una marca no tiene oferta en una medida, la celda queda vacía con un guion. Ver todas las marcas en [marcas de neumáticos](/marca). Para comparar dos marcas en detalle, leé [Fate vs Pirelli](/guias/fate-vs-pirelli)."
    },
    {
      "title": "Cubiertas para los autos más buscados",
      "body": "Si no sabés tu medida, estas son las medidas habituales de algunos autos de nuestro catálogo y su precio desde:\n\n| Auto | Medida habitual | Desde (por unidad) |\n|---|---|---|\n| [Volkswagen Gol Trend](/auto/volkswagen-gol-trend) | 175/70 R14 | {precio_min_175_70_r14} |\n| [Fiat Cronos](/auto/fiat-cronos) 1.3 | 185/65 R15 | {precio_min_185_65_r15} |\n| [Ford EcoSport](/auto/ford-ecosport) | 205/65 R15 | {precio_min_205_65_r15} |\n| [Toyota Hilux](/auto/toyota-hilux) | 265/65 R17 | {precio_min_265_65_r17} |\n| [Fiat Siena](/auto/fiat-siena) | 175/65 R14 | {precio_min_175_65_r14} |\n\nLa medida puede cambiar según la versión: confirmala en el flanco de la cubierta."
    },
    {
      "title": "Cuotas sin interés en {mes_informe}",
      "body": "Al {fecha_actualizacion}, {n_ofertas_cuotas} ofertas tienen cuotas sin interés, con hasta {cuotas_max} cuotas. El detalle por medida está en [cubiertas en cuotas sin interés](/cuotas)."
    },
    {
      "title": "Evolución de precios",
      "body": "{bloque_historico}\n\n**Para implementación:** mientras haya menos de 3 meses de datos, este bloque muestra solo la comparación con el mes anterior, si existe. Desde el tercer mes, muestra una tabla o gráfico con el precio desde mensual de las medidas principales, en esta misma URL. No crear páginas /informes/precios-neumaticos/{aaaa-mm} antes de ese momento."
    },
    {
      "title": "Metodología",
      "body": "- **Fuente:** precios publicados en {n_tiendas} tiendas online argentinas: {lista_tiendas}.\n- **Unidad:** todos los precios son por cubierta. Si una tienda publica un kit de 2 o 4, dividimos el precio por la cantidad.\n- **Qué se excluye:** accesorios como cadenas y productos que no son neumáticos.\n- **Precio desde:** el precio más bajo por unidad encontrado para esa medida o marca en el relevamiento.\n- **Mediana:** el valor central de los precios por unidad de esa medida.\n- **Variación:** cambio porcentual del precio desde respecto del relevamiento del mes anterior.\n- **Frecuencia:** el informe se actualiza una vez por mes en esta misma URL. Los precios de cada medida se actualizan con más frecuencia en su página.\n- **Límites:** refleja los precios online de las tiendas relevadas, no todo el mercado. No incluye costos de colocación ni de envío, salvo que la tienda los incluya en el precio."
    },
    {
      "title": "Cómo citar este informe",
      "body": "Precio Neumáticos, \"Precio de neumáticos en Argentina: informe de {mes_informe}\", https://www.precioneumaticos.com.ar/informes/precios-neumaticos, actualizado el {fecha_actualizacion}.\n\n{enlace_csv}\n\n**Para implementación:** {enlace_csv} se reemplaza por \"Descargar los datos (CSV)\" enlazado a {csv_url} solo si existe el archivo. Si no, se borra."
    }
  ],
  "faqs": [
    {
      "q": "¿Cuánto cuestan las cubiertas en Argentina en {mes_informe}?",
      "a": "Depende de la medida y la marca. Por ejemplo, al {fecha_actualizacion} las cubiertas 175/65 R14 arrancan en {precio_min_175_65_r14} por unidad y las 185/65 R15, en {precio_min_185_65_r15}. En la tabla de este informe están las medidas más buscadas."
    },
    {
      "q": "¿Los precios del informe son por cubierta o por el juego?",
      "a": "Son por unidad. Si una tienda publica un kit de 2 o 4 cubiertas, dividimos el precio para que todas las ofertas se comparen igual."
    },
    {
      "q": "¿Cada cuánto se actualiza el informe de precios?",
      "a": "Una vez por mes, siempre en esta misma URL. La fecha del último relevamiento figura arriba del informe."
    },
    {
      "q": "¿De dónde salen los precios?",
      "a": "De los precios publicados en {n_tiendas} tiendas online argentinas que releva Precio Neumáticos. No incluyen todo el mercado, y pueden no incluir colocación ni envío."
    },
    {
      "q": "¿Qué medida de cubierta es más barata?",
      "a": "En general, las medidas de autos chicos, como las de rodado 13 y 14, tienen precios desde más bajos que las de pickups, como 265/65 R17. Para tu auto, compará siempre dentro de tu medida."
    }
  ],
  "datePublished": "2026-12-25"
};

export function getInformePreciosCopy(): InformePreciosCopy {
  return INFORME_PRECIOS;
}
