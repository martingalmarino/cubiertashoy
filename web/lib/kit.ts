/**
 * Detecta kits (x2/x4) a partir del título/modelo publicado.
 * Los scrapers ya normalizan el precio a unidad; acá solo etiquetamos.
 */
const KIT_RE =
  /(?:kit\s*(?:de\s*)?(\d+)|juego\s*(?:de\s*)?(\d+)|\bx\s*(\d+)\b|\b(\d+)\s*u(?:nidades?)?\b)/i;

export function kitUnitsFromTitle(...parts: Array<string | null | undefined>): number {
  const text = parts.filter(Boolean).join(" ");
  if (!text) return 1;
  const m = KIT_RE.exec(text);
  if (!m) return 1;
  for (let i = 1; i < m.length; i++) {
    const raw = m[i];
    if (!raw) continue;
    const n = Number(raw);
    if (n === 2 || n === 3 || n === 4 || n === 5 || n === 6 || n === 8) return n;
  }
  return 1;
}

export function isKitOffer(...parts: Array<string | null | undefined>): boolean {
  return kitUnitsFromTitle(...parts) > 1;
}

export function kitLabel(units: number): string {
  if (units <= 1) return "";
  return `Kit x${units}`;
}
