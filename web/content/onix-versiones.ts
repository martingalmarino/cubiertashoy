/** Medidas por versión del Onix — revisión SEO P1 (sin URLs por versión). */
export type OnixVersionRow = {
  version: string;
  medidaSlug: string;
  medidaLabel: string;
};

export const ONIX_VERSIONES: OnixVersionRow[] = [
  { version: "Joy", medidaSlug: "185-70-r14", medidaLabel: "185/70 R14" },
  { version: "LT", medidaSlug: "185-65-r15", medidaLabel: "185/65 R15" },
  { version: "LTZ", medidaSlug: "195-55-r16", medidaLabel: "195/55 R16" },
];
