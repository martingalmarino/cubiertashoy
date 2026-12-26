/** Relacionados "Otros autos" — pieza P1 + revisión SEO. */

export type OtroAutoLink = { label: string; href: string };

export const OTROS_AUTOS: Record<string, OtroAutoLink[]> = {
  "chevrolet-cobalt": [
    { label: "Chevrolet Prisma", href: "/auto/chevrolet-prisma" },
    { label: "Chevrolet Spin", href: "/auto/chevrolet-spin" },
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
    { label: "Renault Logan", href: "/auto/renault-logan" },
    { label: "Renault Sandero", href: "/auto/renault-sandero" },
  ],
  "chevrolet-onix": [
    { label: "Chevrolet Prisma", href: "/auto/chevrolet-prisma" },
    { label: "Chevrolet Cobalt", href: "/auto/chevrolet-cobalt" },
    { label: "Chevrolet Spin", href: "/auto/chevrolet-spin" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
    { label: "Volkswagen Gol Trend", href: "/auto/volkswagen-gol-trend" },
  ],
  "chevrolet-prisma": [
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
    { label: "Chevrolet Cobalt", href: "/auto/chevrolet-cobalt" },
    { label: "Chevrolet Spin", href: "/auto/chevrolet-spin" },
    { label: "Renault Logan", href: "/auto/renault-logan" },
    { label: "Renault Sandero", href: "/auto/renault-sandero" },
  ],
  "chevrolet-s10": [
    { label: "Volkswagen Amarok", href: "/auto/volkswagen-amarok" },
    { label: "Toyota Hilux", href: "/auto/toyota-hilux" },
    { label: "Ford Ranger", href: "/auto/ford-ranger" },
    { label: "Ford EcoSport", href: "/auto/ford-ecosport" },
  ],
  "chevrolet-spin": [
    { label: "Chevrolet Cobalt", href: "/auto/chevrolet-cobalt" },
    { label: "Chevrolet Prisma", href: "/auto/chevrolet-prisma" },
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
    { label: "Renault Logan", href: "/auto/renault-logan" },
    { label: "Renault Sandero", href: "/auto/renault-sandero" },
  ],
  "citroen-berlingo": [
    { label: "Fiat Siena", href: "/auto/fiat-siena" },
    { label: "Volkswagen Gol Trend", href: "/auto/volkswagen-gol-trend" },
    { label: "Volkswagen Gol Power", href: "/auto/volkswagen-gol-power" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
  ],
  "fiat-cronos": [
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
    { label: "Peugeot 208", href: "/auto/peugeot-208" },
    { label: "Volkswagen Gol Trend", href: "/auto/volkswagen-gol-trend" },
    { label: "Fiat Siena", href: "/auto/fiat-siena" },
  ],
  "fiat-siena": [
    { label: "Citroën Berlingo", href: "/auto/citroen-berlingo" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
    { label: "Volkswagen Gol Trend", href: "/auto/volkswagen-gol-trend" },
    { label: "Volkswagen Gol Power", href: "/auto/volkswagen-gol-power" },
  ],
  "ford-ecosport": [
    { label: "Ford Ranger", href: "/auto/ford-ranger" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
    { label: "Peugeot 208", href: "/auto/peugeot-208" },
    { label: "Renault Sandero", href: "/auto/renault-sandero" },
  ],
  "ford-ranger": [
    { label: "Toyota Hilux", href: "/auto/toyota-hilux" },
    { label: "Volkswagen Amarok", href: "/auto/volkswagen-amarok" },
    { label: "Chevrolet S10", href: "/auto/chevrolet-s10" },
    { label: "Ford EcoSport", href: "/auto/ford-ecosport" },
  ],
  "peugeot-208": [
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
    { label: "Renault Sandero", href: "/auto/renault-sandero" },
    { label: "Volkswagen Gol Trend", href: "/auto/volkswagen-gol-trend" },
  ],
  "renault-logan": [
    { label: "Renault Sandero", href: "/auto/renault-sandero" },
    { label: "Chevrolet Prisma", href: "/auto/chevrolet-prisma" },
    { label: "Chevrolet Cobalt", href: "/auto/chevrolet-cobalt" },
    { label: "Chevrolet Spin", href: "/auto/chevrolet-spin" },
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
  ],
  "renault-sandero": [
    { label: "Renault Logan", href: "/auto/renault-logan" },
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
    { label: "Volkswagen Gol Trend", href: "/auto/volkswagen-gol-trend" },
    { label: "Peugeot 208", href: "/auto/peugeot-208" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
  ],
  "toyota-hilux": [
    { label: "Ford Ranger", href: "/auto/ford-ranger" },
    { label: "Volkswagen Amarok", href: "/auto/volkswagen-amarok" },
    { label: "Chevrolet S10", href: "/auto/chevrolet-s10" },
    { label: "Ford EcoSport", href: "/auto/ford-ecosport" },
  ],
  "volkswagen-amarok": [
    { label: "Chevrolet S10", href: "/auto/chevrolet-s10" },
    { label: "Toyota Hilux", href: "/auto/toyota-hilux" },
    { label: "Ford Ranger", href: "/auto/ford-ranger" },
    { label: "Ford EcoSport", href: "/auto/ford-ecosport" },
  ],
  "volkswagen-gol-power": [
    { label: "Volkswagen Gol Trend", href: "/auto/volkswagen-gol-trend" },
    { label: "Fiat Siena", href: "/auto/fiat-siena" },
    { label: "Citroën Berlingo", href: "/auto/citroen-berlingo" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
  ],
  "volkswagen-gol-trend": [
    { label: "Volkswagen Gol Power", href: "/auto/volkswagen-gol-power" },
    { label: "Chevrolet Onix", href: "/auto/chevrolet-onix" },
    { label: "Renault Sandero", href: "/auto/renault-sandero" },
    { label: "Fiat Cronos", href: "/auto/fiat-cronos" },
    { label: "Fiat Siena", href: "/auto/fiat-siena" },
  ],
};

export function getOtrosAutos(slug: string): OtroAutoLink[] {
  return OTROS_AUTOS[slug] ?? [];
}
