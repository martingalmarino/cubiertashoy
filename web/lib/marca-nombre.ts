/** Slug estable de marca (sin diacríticos, minúsculas, guiones). */
export function marcaToSlug(marca: string): string {
  return marca
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Alias de slug → slug canónico (líneas / vendors mal cargados).
 * Alineado a scrapers/marcas.py BRAND_ALIASES (solo los que cambian de marca).
 * Si /marca/{alias} no tiene ofertas, 301 a /marca/{canónica}.
 */
const MARCA_SLUG_ALIASES: Record<string, string> = {
  carrier: "warrior",
  laufer: "laufenn",
  rango: "fate",
  nakan: "nankang",
  maxisport: "fate",
  tango: "fate",
  "saracho-neumaticos": "bfgoodrich",
  saracho: "bfgoodrich",
  westlake: "west-lake",
  gt: "gt-radial",
  gtradial: "gt-radial",
  conti: "continental",
  goodrich: "bfgoodrich",
  "bf-goodrich": "bfgoodrich",
  bfgood: "bfgoodrich",
  doublecoin: "double-coin",
  "double-star": "doublestar",
  "road-wing": "roadwing",
  "lion-lord": "lionlord",
  "master-steel": "mastersteel",
};

/**
 * Slug canónico de marca. Si `slug` es alias (p. ej. maxisport→fate),
 * devuelve el canónico; si no, el mismo slug.
 */
export function canonicalMarcaSlug(slug: string): string {
  const s = marcaToSlug(slug);
  if (!s) return s;
  return MARCA_SLUG_ALIASES[s] ?? s;
}

/** True si `slug` es un alias distinto de su canónico. */
export function isMarcaAliasSlug(slug: string): boolean {
  const s = marcaToSlug(slug);
  if (!s) return false;
  const canon = MARCA_SLUG_ALIASES[s];
  return Boolean(canon && canon !== s);
}

/**
 * Si el slug es alias y no hay ofertas propias, destino del 301 a la canónica.
 * Con ofertas (p. ej. Maxisport de Norauto) → null (la página se queda).
 */
export function marcaAliasRedirectTarget(
  slug: string,
  ofertasCount: number | undefined | null
): string | null {
  if (!isMarcaAliasSlug(slug)) return null;
  if (ofertasCount != null && ofertasCount > 0) return null;
  const canon = canonicalMarcaSlug(slug);
  return canon && canon !== marcaToSlug(slug) ? canon : null;
}

/**
 * Nombres de marca para UI/SEO (Title Case / grafía comercial).
 * Clave = slug de marcaToSlug().
 */
const MARCA_DISPLAY: Record<string, string> = {
  austone: "Austone",
  bfgoodrich: "BFGoodrich",
  bridgestone: "Bridgestone",
  continental: "Continental",
  corven: "Corven",
  "double-coin": "Double Coin",
  doublestar: "DoubleStar",
  dunlop: "Dunlop",
  durable: "Durable",
  eurorepar: "Eurorepar",
  falken: "Falken",
  fate: "Fate",
  firemax: "Firemax",
  firestone: "Firestone",
  formula: "Formula",
  giti: "Giti",
  goodyear: "Goodyear",
  "gt-radial": "GT Radial",
  haida: "Haida",
  hankook: "Hankook",
  ilink: "iLink",
  itaro: "Itaro",
  kelly: "Kelly",
  kumho: "Kumho",
  lanvigator: "Lanvigator",
  laufenn: "Laufenn",
  linglong: "Linglong",
  lionlord: "Lionlord",
  lykeen: "Lykeen",
  mastersteel: "Mastersteel",
  maxtrek: "Maxtrek",
  membat: "Membat",
  michelin: "Michelin",
  mikimoto: "Mikimoto",
  minell: "Minell",
  mirage: "Mirage",
  nankang: "Nankang",
  neupar: "Neupar",
  nexen: "Nexen",
  oregon: "Oregon",
  ovation: "Ovation",
  pirelli: "Pirelli",
  roadwing: "Roadwing",
  sailun: "Sailun",
  sentury: "Sentury",
  sonix: "Sonix",
  speedmax: "Speedmax",
  sumaxx: "Sumaxx",
  sunny: "Sunny",
  triangle: "Triangle",
  wanli: "Wanli",
  warrior: "Warrior",
  "west-lake": "West Lake",
  windforce: "Windforce",
  xbri: "Xbri",
  yokohama: "Yokohama",
};

/** Title-case suave para marcas sin entrada en el mapa (XBRI → Xbri). */
function titleCaseMarca(raw: string): string {
  return raw
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => {
      if (w.length <= 3 && w === w.toUpperCase()) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
}

/** Nombre de marca para mostrar (nunca ALL CAPS salvo siglas conocidas). */
export function displayMarcaNombre(
  marcaOrSlug: string,
  fallbackRaw?: string
): string {
  const slug = marcaToSlug(marcaOrSlug);
  if (slug && MARCA_DISPLAY[slug]) return MARCA_DISPLAY[slug]!;
  const raw = (fallbackRaw ?? marcaOrSlug).trim();
  if (!raw) return slug || marcaOrSlug;
  if (raw === raw.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(raw)) {
    return titleCaseMarca(raw);
  }
  return raw;
}

/**
 * Marcas únicas para filtros UI: una entrada por slug canónico
 * (evita "Xbri" duplicado cuando hay "XBRI" y "Xbri" en el set).
 */
export function uniqueMarcasForFilter(
  marcas: Array<string | null | undefined>
): { slug: string; label: string }[] {
  const bySlug = new Map<string, string>();
  for (const raw of marcas) {
    if (!raw || !raw.trim()) continue;
    const slug = marcaToSlug(raw);
    if (!slug || bySlug.has(slug)) continue;
    bySlug.set(slug, displayMarcaNombre(raw));
  }
  return [...bySlug.entries()]
    .map(([slug, label]) => ({ slug, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

/**
 * Modelo para UI: saca el prefijo de marca duplicado
 * (ej. marca Xbri + modelo "XBRI Premium" → "Premium").
 */
export function displayModeloNombre(
  marcaOrSlug: string,
  modelo: string
): string {
  const raw = modelo.trim();
  if (!raw) return raw;
  const marcaNombre = displayMarcaNombre(marcaOrSlug);
  const prefixes = [...new Set([marcaNombre, marcaOrSlug].filter(Boolean))];
  for (const prefix of prefixes) {
    const re = new RegExp(
      `^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+`,
      "i"
    );
    if (re.test(raw)) {
      const stripped = raw.replace(re, "").trim();
      if (stripped) return stripped;
    }
  }
  // Modelo que es solo la marca en otro casing → vacío no; devolver tal cual
  if (marcaToSlug(raw) === marcaToSlug(marcaOrSlug)) return "";
  return raw;
}

/** "Xbri Premium" sin "Xbri XBRI". */
export function displayMarcaModelo(
  marcaOrSlug: string,
  modelo: string
): string {
  const marca = displayMarcaNombre(marcaOrSlug);
  const mod = displayModeloNombre(marcaOrSlug, modelo);
  return mod ? `${marca} ${mod}` : marca;
}
