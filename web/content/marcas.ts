/** Copy marcas — pieza P1 + revisión SEO. */
import type { SeoCopyEntry } from '@/lib/seo-copy';

export const MARCA_HUB_COPY: SeoCopyEntry = {
  "slug": "hub",
  "path": "/marca",
  "title": "Marcas de neumáticos: precios por marca | Precio Neumáticos",
  "metaDescription": "Compará marcas de neumáticos y cubiertas por precio: Pirelli, Fate, Firestone, Xbri, Yokohama, Michelin, Goodyear y más.",
  "h1": "Marcas de neumáticos: precios y medidas",
  "lead": "Acá están todas las marcas de neumáticos que tienen ofertas en las tiendas que comparamos: {n_marcas} marcas en {n_tiendas} tiendas, actualizado al {fecha_actualizacion}. Si buscás \"marcas de cubiertas\", es lo mismo: elegí una marca para ver sus medidas, sus modelos y el precio desde por unidad.",
  "secciones": [
    {
      "title": "Cómo comparar marcas sin equivocarte",
      "body": "Compará siempre dentro de la misma medida: una cubierta 265/65 R17 de pickup cuesta bastante más que una 175/65 R14 de auto chico, sea cual sea la marca. Dentro de una medida, mirá el modelo, los índices de carga y velocidad y la fecha de fabricación, además del precio. Si una marca tiene pocas ofertas, el precio desde puede cambiar rápido."
    }
  ],
  "faqs": [
    {
      "q": "¿Qué marcas de neumáticos hay en Argentina?",
      "a": "En Precio Neumáticos relevamos {n_marcas} marcas con ofertas activas, entre ellas Pirelli, Fate, Firestone, Xbri, Yokohama, Bridgestone, Michelin, Goodyear y Continental. La lista de esta página se actualiza con las ofertas de las tiendas."
    },
    {
      "q": "¿Cuál es la marca de cubiertas más barata?",
      "a": "Depende de la medida. En cada página de medida mostramos las ofertas ordenadas por precio y agrupadas por marca, así ves cuál es la más barata para tu medida hoy."
    },
    {
      "q": "¿Las marcas chinas son buenas?",
      "a": "No todas son iguales: cambia mucho entre marcas y modelos. En la guía ¿Convienen las cubiertas chinas? explicamos qué mirar antes de comprar y cómo comparar precios en tu medida."
    },
    {
      "q": "¿Los precios son por unidad o por kit?",
      "a": "Todos los precios son por unidad. Si una tienda publica un kit de 2 o 4 cubiertas, dividimos el precio para que la comparación sea justa."
    }
  ]
};

export const MARCAS_COPY: Record<string, SeoCopyEntry> = {
  "pirelli": {
    "slug": "pirelli",
    "path": "/marca/pirelli",
    "title": "Neumáticos Pirelli: precios y medidas | Precio Neumáticos",
    "metaDescription": "Precio de neumáticos Pirelli en Argentina desde {precio_min_marca} por unidad. Modelos, medidas y tiendas. También buscadas como cubiertas Pirelli.",
    "h1": "Neumáticos Pirelli: precios y medidas",
    "lead": "Los neumáticos Pirelli arrancan en {precio_min_marca} por unidad en Argentina, según {n_ofertas_marca} ofertas en {n_medidas_marca} medidas relevadas al {fecha_actualizacion}. También se buscan como cubiertas Pirelli. {si_mas_ofertas}Es la marca con más ofertas de nuestro comparador.{/si_mas_ofertas}",
    "secciones": [
      {
        "title": "¿Cuánto salen las cubiertas Pirelli hoy?",
        "body": "El precio cambia según la medida y el modelo. Hoy las Pirelli van de {precio_min_marca} a {precio_max_marca} por unidad. Algunos precios desde por medida:\n\n| Medida | Pirelli desde | Más barata de la medida | Ver |\n|---|---|---|---|\n| 175/65 R14 | {precio_min_pirelli_175_65_r14} | {precio_min_175_65_r14} | [175/65 R14](/medida/175-65-r14) |\n| 185/65 R15 | {precio_min_pirelli_185_65_r15} | {precio_min_185_65_r15} | [185/65 R15](/medida/185-65-r15) |\n| 205/55 R16 | {precio_min_pirelli_205_55_r16} | {precio_min_205_55_r16} | [205/55 R16](/medida/205-55-r16) |\n| 265/65 R17 | {precio_min_pirelli_265_65_r17} | {precio_min_265_65_r17} | [265/65 R17](/medida/265-65-r17) |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}. La tabla completa de medidas está más arriba en esta página."
      },
      {
        "title": "Pirelli en Argentina: origen y fábrica",
        "body": "Pirelli es una marca italiana, fundada en Milán en 1872. En Argentina produce en su planta de Merlo (Buenos Aires), que funciona desde 1951. Después del cierre de Fate en febrero de 2026, Merlo y la planta de Bridgestone en Llavallol quedaron como los dos centros de producción de neumáticos que siguen operando en el país. Ojo: que la marca fabrique en Argentina no significa que todas las Pirelli que se venden acá sean nacionales; hay modelos importados."
      },
      {
        "title": "Modelos de Pirelli que aparecen en las tiendas",
        "body": "Entre las ofertas relevadas figuran {modelos_marca}. Las líneas que más se repiten:\n- **Cinturato (P1, P7):** uso urbano y ruta, en medidas de autos compactos y medianos.\n- **Scorpion:** SUV y camionetas, con versiones AT y ATR.\n- **Chrono:** utilitarios y furgones.\n- **Formula (Energy, Evo):** es la segunda marca de Pirelli, pensada para un precio más accesible. En el sitio puede aparecer dentro de las ofertas de Pirelli."
      },
      {
        "title": "Pirelli frente a otras marcas",
        "body": "Si estás dudando entre Pirelli y Fate, mirá la comparativa [Fate vs Pirelli](/guias/fate-vs-pirelli), con precios desde de las dos marcas en las mismas medidas."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuánto salen las cubiertas Pirelli?",
        "a": "Desde {precio_min_marca} por unidad, según las ofertas relevadas al {fecha_actualizacion}. El precio depende de la medida y del modelo: una Pirelli para pickup cuesta más que una para auto chico."
      },
      {
        "q": "¿Los neumáticos Pirelli se fabrican en Argentina?",
        "a": "Pirelli tiene una planta en Merlo, Buenos Aires, que produce desde 1951. Algunas Pirelli que se venden en el país son importadas, así que si te importa el origen, revisá el flanco o consultá en la tienda."
      },
      {
        "q": "¿Qué es Pirelli Formula?",
        "a": "Formula es la segunda marca de Pirelli, con modelos como Formula Energy orientados a un precio más bajo. Compará el modelo, no solo la marca."
      },
      {
        "q": "¿Pirelli o Fate?",
        "a": "Depende de la medida y del precio del día. En [Fate vs Pirelli](/guias/fate-vs-pirelli) están los precios desde de cada marca, medida por medida."
      },
      {
        "q": "¿Hay Pirelli en cuotas?",
        "a": "Cuando la tienda informa cuotas sin interés, las mostramos en cada oferta. Las condiciones dependen del banco y la promoción: confirmalas al pagar."
      }
    ]
  },
  "fate": {
    "slug": "fate",
    "path": "/marca/fate",
    "title": "Neumáticos Fate: precios y medidas | Precio Neumáticos",
    "metaDescription": "Precio de neumáticos Fate en Argentina desde {precio_min_marca} por unidad. Modelos, medidas y tiendas. También buscadas como cubiertas Fate.",
    "h1": "Neumáticos Fate: precios y medidas",
    "lead": "Los neumáticos Fate arrancan en {precio_min_marca} por unidad en Argentina, según {n_ofertas_marca} ofertas en {n_medidas_marca} medidas relevadas al {fecha_actualizacion}. También se buscan como cubiertas Fate. Fate cerró su planta en febrero de 2026, pero todavía hay cubiertas Fate a la venta en tiendas online.",
    "secciones": [
      {
        "title": "¿Cuánto salen las cubiertas Fate hoy?",
        "body": "Las Fate relevadas van de {precio_min_marca} a {precio_max_marca} por unidad. Algunos precios desde por medida:\n\n| Medida | Fate desde | Más barata de la medida | Ver |\n|---|---|---|---|\n| 175/65 R14 | {precio_min_fate_175_65_r14} | {precio_min_175_65_r14} | [175/65 R14](/medida/175-65-r14) |\n| 175/70 R14 | {precio_min_fate_175_70_r14} | {precio_min_175_70_r14} | [175/70 R14](/medida/175-70-r14) |\n| 185/60 R14 | {precio_min_fate_185_60_r14} | {precio_min_185_60_r14} | [185/60 R14](/medida/185-60-r14) |\n| 165/70 R13 | {precio_min_fate_165_70_r13} | {precio_min_165_70_r13} | [165/70 R13](/medida/165-70-r13) |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}."
      },
      {
        "title": "Fate: una marca argentina que dejó de producir",
        "body": "Fate es la sigla de Fábrica Argentina de Tejidos Engomados. Se fundó en 1940 con capitales argentinos y empezó a fabricar neumáticos en 1945. En 1969 produjo el primer neumático radial para autos hecho en el país. Su planta estaba en San Fernando (Buenos Aires). La empresa dejó de operar el 18 de febrero de 2026. Las cubiertas Fate que hoy están a la venta salen del stock que quedó en distribuidores y tiendas."
      },
      {
        "title": "Modelos de Fate que aparecen en las tiendas",
        "body": "Entre las ofertas relevadas figuran {modelos_marca}. Algunos modelos que aparecen:\n- **Prestiva** y **Sentiva AR-360:** medidas de autos chicos y compactos.\n- **Eximia / Pininfarina Eximia:** gama superior de la marca.\n- **Range Runner:** camionetas y uso mixto."
      },
      {
        "title": "¿Fate o Pirelli?",
        "body": "Es una comparación frecuente al elegir cubiertas. En [Fate vs Pirelli](/guias/fate-vs-pirelli) ponemos lado a lado el precio desde de cada marca en las medidas donde aparecen las dos."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuánto sale una cubierta Fate?",
        "a": "Desde {precio_min_marca} por unidad, según las ofertas relevadas al {fecha_actualizacion}. El precio cambia según la medida y el modelo."
      },
      {
        "q": "¿Se siguen vendiendo cubiertas Fate después del cierre de la fábrica?",
        "a": "Sí. Al {fecha_actualizacion} relevamos {n_ofertas_marca} ofertas de Fate en {n_tiendas_marca} tiendas. Como ya no se fabrican, el stock puede ir bajando: confirmá disponibilidad en la tienda antes de comprar."
      },
      {
        "q": "¿Los neumáticos Fate son buenos?",
        "a": "Fate fabricó neumáticos en Argentina desde 1945 hasta 2026. No hacemos pruebas propias: para decidir, compará precio, índices de carga y velocidad, fecha de fabricación y garantía frente a otras marcas en tu medida."
      },
      {
        "q": "¿Fate es una marca argentina?",
        "a": "Sí. Fate se fundó en 1940 con capitales argentinos y fabricó en San Fernando hasta 2026."
      },
      {
        "q": "¿Qué medidas de Fate hay?",
        "a": "Relevamos Fate en {n_medidas_marca} medidas. El listado completo, con precio desde, está en esta página."
      }
    ]
  },
  "yokohama": {
    "slug": "yokohama",
    "path": "/marca/yokohama",
    "title": "Neumáticos Yokohama: precios y medidas | Precio Neumáticos",
    "metaDescription": "Precio de neumáticos Yokohama en Argentina desde {precio_min_marca} por unidad. Modelos, medidas y tiendas. También buscadas como cubiertas Yokohama.",
    "h1": "Neumáticos Yokohama: precios y medidas",
    "lead": "Los neumáticos Yokohama arrancan en {precio_min_marca} por unidad en Argentina, según {n_ofertas_marca} ofertas en {n_medidas_marca} medidas relevadas al {fecha_actualizacion}. También se buscan como cubiertas Yokohama. En las tiendas que comparamos aparecen sobre todo modelos BluEarth para autos y Geolandar para camionetas.",
    "secciones": [
      {
        "title": "¿Cuánto salen las cubiertas Yokohama hoy?",
        "body": "Las Yokohama relevadas van de {precio_min_marca} a {precio_max_marca} por unidad. Algunos precios desde por medida:\n\n| Medida | Yokohama desde | Más barata de la medida | Ver |\n|---|---|---|---|\n| 175/65 R14 | {precio_min_yokohama_175_65_r14} | {precio_min_175_65_r14} | [175/65 R14](/medida/175-65-r14) |\n| 205/55 R16 | {precio_min_yokohama_205_55_r16} | {precio_min_205_55_r16} | [205/55 R16](/medida/205-55-r16) |\n| 225/45 R18 | {precio_min_yokohama_225_45_r18} | {precio_min_225_45_r18} | [225/45 R18](/medida/225-45-r18) |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}. Si la marca no tiene oferta en una medida, se saca la fila."
      },
      {
        "title": "Yokohama: origen japonés",
        "body": "Yokohama Rubber es una empresa japonesa fundada el 13 de octubre de 1917, como una sociedad entre Yokohama Cable Manufacturing y la estadounidense BFGoodrich. Tiene su sede en Hiratsuka, Japón. No tiene fábrica en Argentina: las Yokohama que se venden en el país son importadas."
      },
      {
        "title": "Líneas de Yokohama en las tiendas",
        "body": "Entre las ofertas relevadas figuran {modelos_marca}. Las familias principales:\n- **BluEarth (ES32, AE51):** uso diario, confort y bajo consumo.\n- **ADVAN (V105, V107 y otras):** perfil deportivo; varias versiones son run flat (RFT).\n- **Geolandar (G015, G058):** SUV y camionetas, con versiones all terrain."
      },
      {
        "title": "Dónde se consiguen",
        "body": "Las ofertas de Yokohama que relevamos están en {tiendas_marca}."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuánto salen las cubiertas Yokohama?",
        "a": "Desde {precio_min_marca} por unidad, según las ofertas relevadas al {fecha_actualizacion}. El precio depende de la medida y de la línea: un ADVAN deportivo cuesta más que un BluEarth de uso diario."
      },
      {
        "q": "¿De dónde son los neumáticos Yokohama?",
        "a": "Yokohama es una marca japonesa, fundada en 1917. Las Yokohama que se venden en Argentina son importadas."
      },
      {
        "q": "¿Qué significa RFT en una Yokohama ADVAN?",
        "a": "RFT quiere decir run flat: una cubierta que permite seguir andando un tramo después de perder presión. Usala solo si tu auto vino con run flat de fábrica o si el fabricante lo admite."
      },
      {
        "q": "¿Yokohama tiene cuotas sin interés?",
        "a": "Algunas ofertas de Yokohama informan hasta {cuotas_max_marca} cuotas sin interés. Lo mostramos en cada oferta; confirmá las condiciones al pagar."
      }
    ]
  },
  "michelin": {
    "slug": "michelin",
    "path": "/marca/michelin",
    "title": "Neumáticos Michelin: precios y medidas | Precio Neumáticos",
    "metaDescription": "Precio de neumáticos Michelin en Argentina desde {precio_min_marca} por unidad. Modelos, medidas y tiendas. También buscadas como cubiertas Michelin.",
    "h1": "Neumáticos Michelin: precios y medidas",
    "lead": "Los neumáticos Michelin arrancan en {precio_min_marca} por unidad en Argentina, según {n_ofertas_marca} ofertas en {n_medidas_marca} medidas relevadas al {fecha_actualizacion}. También se buscan como cubiertas Michelin. Al {fecha_actualizacion} relevamos {n_ofertas_marca} ofertas de Michelin.",
    "secciones": [
      {
        "title": "¿Cuánto salen las cubiertas Michelin hoy?",
        "body": "Las Michelin relevadas van de {precio_min_marca} a {precio_max_marca} por unidad. Medidas con oferta hoy:\n\n| Medida | Michelin desde | Más barata de la medida | Ver |\n|---|---|---|---|\n| 185/65 R15 | {precio_min_michelin_185_65_r15} | {precio_min_185_65_r15} | [185/65 R15](/medida/185-65-r15) |\n| 195/55 R15 | {precio_min_michelin_195_55_r15} | {precio_min_195_55_r15} | [195/55 R15](/medida/195-55-r15) |\n| {medida} | {precio_min_michelin_medida} | {precio_min_medida} | /medida/{slug} |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}."
      },
      {
        "title": "Michelin: origen francés",
        "body": "Michelin es una empresa francesa fundada el 28 de mayo de 1889 por los hermanos Édouard y André Michelin, con sede en Clermont-Ferrand. Es uno de los mayores fabricantes de neumáticos del mundo. En Argentina no fabrica cubiertas nuevas para autos: tiene plantas de recapado, la primera inaugurada en 2011 en Morteros, Córdoba, orientadas sobre todo a camiones."
      },
      {
        "title": "Modelos de Michelin en las tiendas",
        "body": "Entre las ofertas relevadas figuran {modelos_marca}. Por ejemplo:\n- **Energy XM2+:** uso diario en autos compactos.\n- **Primacy:** confort y ruta en autos medianos.\n- **Pilot Sport:** perfil deportivo.\n- **Latitude:** SUV."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuánto sale una cubierta Michelin?",
        "a": "Desde {precio_min_marca} por unidad, según las ofertas relevadas al {fecha_actualizacion}. Michelin suele estar en la gama premium, pero el precio cambia mucho según la medida y el modelo."
      },
      {
        "q": "¿De dónde son los neumáticos Michelin?",
        "a": "Michelin es una marca francesa, fundada en 1889 en Clermont-Ferrand. Fabrica en varios países; el país de fabricación de cada cubierta figura en el flanco."
      },
      {
        "q": "¿Michelin fabrica en Argentina?",
        "a": "No fabrica cubiertas nuevas para autos en el país. Tiene plantas de recapado en Argentina, orientadas sobre todo a neumáticos de camión."
      },
      {
        "q": "¿Por qué hay pocas ofertas de Michelin?",
        "a": "Depende de lo que tengan publicado las {n_tiendas} tiendas que comparamos. Al {fecha_actualizacion} relevamos {n_ofertas_marca} ofertas de Michelin."
      }
    ]
  },
  "goodyear": {
    "slug": "goodyear",
    "path": "/marca/goodyear",
    "title": "Neumáticos Goodyear: precios y medidas | Precio Neumáticos",
    "metaDescription": "Precio de neumáticos Goodyear en Argentina desde {precio_min_marca} por unidad. Modelos, medidas y tiendas. También buscadas como cubiertas Goodyear.",
    "h1": "Neumáticos Goodyear: precios y medidas",
    "lead": "Los neumáticos Goodyear arrancan en {precio_min_marca} por unidad en Argentina, según {n_ofertas_marca} ofertas en {n_medidas_marca} medidas relevadas al {fecha_actualizacion}. También se buscan como cubiertas Goodyear. Las ofertas actuales se concentran en medidas de rodado 13 a 16.",
    "secciones": [
      {
        "title": "¿Cuánto salen las cubiertas Goodyear hoy?",
        "body": "Las Goodyear relevadas van de {precio_min_marca} a {precio_max_marca} por unidad. Algunos precios desde por medida:\n\n| Medida | Goodyear desde | Más barata de la medida | Ver |\n|---|---|---|---|\n| 175/65 R14 | {precio_min_goodyear_175_65_r14} | {precio_min_175_65_r14} | [175/65 R14](/medida/175-65-r14) |\n| 175/70 R14 | {precio_min_goodyear_175_70_r14} | {precio_min_175_70_r14} | [175/70 R14](/medida/175-70-r14) |\n| 185/65 R15 | {precio_min_goodyear_185_65_r15} | {precio_min_185_65_r15} | [185/65 R15](/medida/185-65-r15) |\n| 205/55 R16 | {precio_min_goodyear_205_55_r16} | {precio_min_205_55_r16} | [205/55 R16](/medida/205-55-r16) |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}. Si la marca no tiene oferta en una medida, se saca la fila."
      },
      {
        "title": "Goodyear: origen estadounidense",
        "body": "Goodyear es una empresa de Estados Unidos fundada en 1898 en Akron, Ohio, por Frank Seiberling. Lleva el nombre de Charles Goodyear, quien desarrolló la vulcanización del caucho. Es uno de los mayores fabricantes de neumáticos del mundo y fue el segundo mayor importador de neumáticos para autos y pickups en Argentina entre enero y mayo de 2026, según datos publicados por Infobae."
      },
      {
        "title": "Modelos de Goodyear en las tiendas",
        "body": "Entre las ofertas relevadas figuran {modelos_marca}:\n- **Assurance MaxLife:** pensada para durar más kilómetros.\n- **Eagle Sport 2** y **Eagle Touring:** líneas Eagle, de perfil más rutero."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuánto salen las cubiertas Goodyear?",
        "a": "Desde {precio_min_marca} por unidad, según las ofertas relevadas al {fecha_actualizacion}. El precio depende de la medida y del modelo."
      },
      {
        "q": "¿De dónde es la marca Goodyear?",
        "a": "Goodyear es una marca de Estados Unidos, fundada en 1898 en Akron, Ohio. Fabrica en varios países; el origen de cada cubierta figura en el flanco."
      },
      {
        "q": "¿Qué medidas de Goodyear hay?",
        "a": "Al {fecha_actualizacion} relevamos Goodyear en {n_medidas_marca} medidas. El listado con precio desde está en esta página."
      },
      {
        "q": "¿Goodyear tiene cuotas?",
        "a": "Cuando la tienda informa cuotas sin interés, las mostramos en cada oferta. Las condiciones dependen del banco y la promoción."
      }
    ]
  },
  "firestone": {
    "slug": "firestone",
    "path": "/marca/firestone",
    "title": "Neumáticos Firestone: precios y medidas | Precio Neumáticos",
    "metaDescription": "Precio de neumáticos Firestone en Argentina desde {precio_min_marca} por unidad. Modelos, medidas y tiendas. También buscadas como cubiertas Firestone.",
    "h1": "Neumáticos Firestone: precios y medidas",
    "lead": "Los neumáticos Firestone arrancan en {precio_min_marca} por unidad en Argentina, según {n_ofertas_marca} ofertas en {n_medidas_marca} medidas relevadas al {fecha_actualizacion}. También se buscan como cubiertas Firestone. {si_segunda_mas_ofertas}Es la segunda marca con más ofertas de nuestro comparador.{/si_segunda_mas_ofertas}",
    "secciones": [
      {
        "title": "¿Cuánto salen las cubiertas Firestone hoy?",
        "body": "Las Firestone relevadas van de {precio_min_marca} a {precio_max_marca} por unidad. Algunos precios desde por medida:\n\n| Medida | Firestone desde | Más barata de la medida | Ver |\n|---|---|---|---|\n| 175/65 R14 | {precio_min_firestone_175_65_r14} | {precio_min_175_65_r14} | [175/65 R14](/medida/175-65-r14) |\n| 175/70 R14 | {precio_min_firestone_175_70_r14} | {precio_min_175_70_r14} | [175/70 R14](/medida/175-70-r14) |\n| 185/65 R14 | {precio_min_firestone_185_65_r14} | {precio_min_185_65_r14} | [185/65 R14](/medida/185-65-r14) |\n| 195/55 R15 | {precio_min_firestone_195_55_r15} | {precio_min_195_55_r15} | [195/55 R15](/medida/195-55-r15) |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}."
      },
      {
        "title": "Firestone en Argentina: más de 100 años",
        "body": "Firestone es una marca de origen estadounidense. Llegó a Argentina en 1915, cuando abrió su primera sucursal, y en 1931 inauguró su planta en Llavallol (Buenos Aires). En 1988 Bridgestone compró Firestone. Hoy la planta de Llavallol es de Bridgestone y, junto con la de Pirelli en Merlo, es uno de los dos centros de producción de neumáticos que siguen operando en el país. Como pasa con otras marcas, no todas las Firestone que se venden acá salen de esa planta."
      },
      {
        "title": "Modelos de Firestone en las tiendas",
        "body": "Entre las ofertas relevadas figuran {modelos_marca}:\n- **F-600 y F-700 (F-Series):** las más comunes en medidas de autos chicos y compactos.\n- **Multihawk.**\n- **Destination:** SUV y camionetas.\n- **Firehawk 900:** perfil deportivo.\n- **CV5000:** utilitarios."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuánto salen las cubiertas Firestone?",
        "a": "Desde {precio_min_marca} por unidad, según las ofertas relevadas al {fecha_actualizacion}. El precio depende de la medida y del modelo."
      },
      {
        "q": "¿De dónde son los neumáticos Firestone?",
        "a": "Firestone es una marca de origen estadounidense que pertenece a Bridgestone desde 1988. En Argentina tiene historia de fabricación en Llavallol desde 1931. El país de fabricación de cada cubierta figura en el flanco."
      },
      {
        "q": "¿Firestone y Bridgestone son lo mismo?",
        "a": "Son marcas distintas del mismo grupo: Bridgestone compró Firestone en 1988. Cada una tiene sus propios modelos y precios."
      },
      {
        "q": "¿Qué diferencia hay entre Firestone F-600 y F-700?",
        "a": "Son dos modelos de la línea F-Series. El precio y las medidas disponibles cambian; comparalos en la misma medida en esta página o en la página de cada medida."
      }
    ]
  },
  "xbri": {
    "slug": "xbri",
    "path": "/marca/xbri",
    "title": "Neumáticos Xbri: precios y medidas | Precio Neumáticos",
    "metaDescription": "Precio de neumáticos Xbri en Argentina desde {precio_min_marca} por unidad. Modelos, medidas y tiendas. También buscadas como cubiertas Xbri.",
    "h1": "Neumáticos Xbri: precios y medidas",
    "lead": "Los neumáticos Xbri arrancan en {precio_min_marca} por unidad en Argentina, según {n_ofertas_marca} ofertas en {n_medidas_marca} medidas relevadas al {fecha_actualizacion}. También se buscan como cubiertas Xbri. Mirá su precio desde en cada medida de la tabla.",
    "secciones": [
      {
        "title": "¿Cuánto salen las cubiertas Xbri hoy?",
        "body": "Las Xbri relevadas van de {precio_min_marca} a {precio_max_marca} por unidad. Algunos precios desde por medida:\n\n| Medida | Xbri desde | Más barata de la medida | Ver |\n|---|---|---|---|\n| 175/65 R14 | {precio_min_xbri_175_65_r14} | {precio_min_175_65_r14} | [175/65 R14](/medida/175-65-r14) |\n| 185/65 R15 | {precio_min_xbri_185_65_r15} | {precio_min_185_65_r15} | [185/65 R15](/medida/185-65-r15) |\n| 185/70 R14 | {precio_min_xbri_185_70_r14} | {precio_min_185_70_r14} | [185/70 R14](/medida/185-70-r14) |\n| 175/70 R13 | {precio_min_xbri_175_70_r13} | {precio_min_175_70_r13} | [175/70 R13](/medida/175-70-r13) |\n\nFuente: Precio Neumáticos, relevamiento al {fecha_actualizacion}."
      },
      {
        "title": "Xbri: de dónde es la marca",
        "body": "Xbri es una marca propia de Sunset Tires Corporation, un grupo que trabaja con neumáticos desde 1988, y se comercializa en Brasil a través de XBRI Pneus. Hoy no tiene fábrica propia: encarga la producción a fabricantes de Asia. En 2025 anunció la construcción de una fábrica en Ponta Grossa, Paraná (Brasil). En Argentina, Xbri estuvo entre las marcas que más neumáticos importaron en enero de 2026, según datos publicados por Infobae."
      },
      {
        "title": "Modelos de Xbri en las tiendas",
        "body": "Entre las ofertas relevadas figuran {modelos_marca}:\n- **Fastway (A2, A3, A4):** autos de uso diario.\n- **Forza A/T:** camionetas y uso mixto.\n- **Brutus T/A:** camionetas, versión LT.\n- **Ecology.**\n\nComo los modelos pueden salir de fábricas distintas, conviene comparar el modelo puntual y no solo la marca."
      },
      {
        "title": "Xbri y otras marcas económicas",
        "body": "Si estás comparando opciones de precio bajo, mirá también [¿Convienen las cubiertas chinas?](/guias/cubiertas-chinas-convienen)."
      }
    ],
    "faqs": [
      {
        "q": "¿Cuánto sale una cubierta Xbri?",
        "a": "Desde {precio_min_marca} por unidad, según las ofertas relevadas al {fecha_actualizacion}. El precio depende de la medida y del modelo."
      },
      {
        "q": "¿Los neumáticos Xbri son buenos?",
        "a": "No hacemos pruebas propias. Xbri compite por precio en la gama económica; para decidir, compará el modelo puntual, los índices de carga y velocidad, la fecha de fabricación y la garantía."
      },
      {
        "q": "¿De dónde son las cubiertas Xbri?",
        "a": "Xbri es una marca de Sunset Tires Corporation, comercializada en Brasil. Hoy encarga su producción a fabricantes de Asia."
      },
      {
        "q": "¿Xbri tiene cuotas sin interés?",
        "a": "Cuando la tienda informa cuotas, las mostramos en cada oferta. Confirmá las condiciones al pagar."
      }
    ]
  }
};

export function getMarcaCopy(slug: string): SeoCopyEntry | null {
  return MARCAS_COPY[slug] ?? null;
}

export function getMarcaHubCopy(): SeoCopyEntry {
  return MARCA_HUB_COPY;
}
