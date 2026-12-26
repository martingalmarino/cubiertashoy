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
 * Nombres de marca para UI/SEO (Title Case / grafía comercial).
 * Clave = slug de marcaToSlug().
 */
const MARCA_DISPLAY: Record<string, string> = {
  bridgestone: "Bridgestone",
  continental: "Continental",
  corven: "Corven",
  doublestar: "DoubleStar",
  dunlop: "Dunlop",
  eurorepar: "Eurorepar",
  falken: "Falken",
  fate: "Fate",
  firemax: "Firemax",
  firestone: "Firestone",
  giti: "Giti",
  goodyear: "Goodyear",
  "gt-radial": "GT Radial",
  haida: "Haida",
  hankook: "Hankook",
  kelly: "Kelly",
  kumho: "Kumho",
  lanvigator: "Lanvigator",
  linglong: "Linglong",
  maxisport: "Maxisport",
  maxtrek: "Maxtrek",
  michelin: "Michelin",
  minell: "Minell",
  mirage: "Mirage",
  neupar: "Neupar",
  nexen: "Nexen",
  ovation: "Ovation",
  pirelli: "Pirelli",
  sentury: "Sentury",
  triangle: "Triangle",
  wanli: "Wanli",
  "west-lake": "West Lake",
  windforce: "Windforce",
  xbri: "Xbri",
  yokohama: "Yokohama",
};

/** Title-case suave para marcas sin entrada en el mapa. */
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
