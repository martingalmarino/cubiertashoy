/** Fecha relativa corta para placeholders `{fecha_actualizacion}` en copy. */
export function fechaActualizacionCopy(
  actualizadoHaceHoras: number | null | undefined
): string | null {
  if (actualizadoHaceHoras == null) return null;
  if (actualizadoHaceHoras < 1) return "hace instantes";
  if (actualizadoHaceHoras === 1) return "hace 1 h";
  return `hace ${actualizadoHaceHoras} h`;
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

/** "diciembre de 2026" para el informe. Requiere fecha explícita (no `new Date()` en prerender). */
export function mesInformeLabel(d: Date): string {
  return `${MES_ES[d.getMonth()]} de ${d.getFullYear()}`;
}
