/**
 * Fecha absoluta en español para `{fecha_actualizacion}` en copy y metas.
 * Ej.: "25 de diciembre de 2026". Evita "al hace 2 h".
 * Requiere Date explícita (no `new Date()` en prerender).
 */
export function fechaActualizacionCopy(
  d: Date | null | undefined
): string | null {
  if (d == null || Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(d);
  const day = parts.find((p) => p.type === "day")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const year = parts.find((p) => p.type === "year")?.value;
  if (!day || !month || !year) return null;
  return `${day} de ${month} de ${year}`;
}

const MES_ES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

/** "diciembre de 2026" para el informe. */
export function mesInformeLabel(d: Date): string {
  return `${MES_ES[d.getMonth()]} de ${d.getFullYear()}`;
}
