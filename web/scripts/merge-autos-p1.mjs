/**
 * Merge P1 autos into vehicles.json (idempotent).
 * Run from web/: node scripts/merge-autos-p1.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "data/vehicles.json");
const data = JSON.parse(fs.readFileSync(file, "utf8"));

const NEW = [
  {
    slug: "ford-fiesta",
    marca: "Ford",
    modelo: "Fiesta",
    sizes: [
      {
        version: "Kinetic S / SE",
        anioDesde: 2011,
        anioHasta: 2019,
        medidaSlug: "195-55-r15",
        medidaLabel: "195/55 R15",
        original: true,
        fuente:
          "Catálogo Ford AR Fiesta Kinetic Design (ford.com.ar PDF) + manual propietario Fiesta 2016",
        estado: "verificado",
      },
      {
        version: "Kinetic Titanium",
        anioDesde: 2011,
        anioHasta: 2019,
        medidaSlug: "195-50-r16",
        medidaLabel: "195/50 R16",
        original: true,
        fuente:
          "Catálogo Ford AR Fiesta Kinetic Design + manual propietario Fiesta 2016 (presiones 195/50 R16)",
        estado: "verificado",
      },
      {
        version: "Fiesta Max",
        anioDesde: 2004,
        anioHasta: 2013,
        medidaSlug: "175-65-r14",
        medidaLabel: "175/65 R14",
        original: true,
        fuente:
          "Información de producto Ford AR (Fiesta One / Max One) + prueba Auto Test Fiesta Max",
        estado: "verificado",
      },
    ],
  },
  {
    slug: "peugeot-206",
    marca: "Peugeot",
    modelo: "206",
    sizes: [
      {
        version: "XR / XS 1.4",
        anioDesde: 1999,
        anioHasta: 2012,
        medidaSlug: "175-65-r14",
        medidaLabel: "175/65 R14",
        original: true,
        fuente:
          "UltimateSpecs 206 1.4 XR/XT/XS + prueba Parabrisas 206 XT 1.6 (1999)",
        estado: "verificado",
      },
      {
        version: "XR 1.6 / XT / SW",
        anioDesde: 2002,
        anioHasta: 2012,
        medidaSlug: "185-65-r14",
        medidaLabel: "185/65 R14",
        original: true,
        fuente:
          "Prueba Auto Test 206 XR 1.4/1.6 (2002) + Parabrisas 206 SW 1.6 (2005)",
        estado: "verificado",
      },
    ],
  },
  {
    slug: "peugeot-207",
    marca: "Peugeot",
    modelo: "207",
    sizes: [
      {
        version: "Compact Active / Allure",
        anioDesde: 2008,
        anioHasta: 2016,
        medidaSlug: "185-65-r14",
        medidaLabel: "185/65 R14",
        original: true,
        fuente:
          "Ficha técnica Peugeot 207 Compact AR (peugeot.com.ar / nation.com.ar PDF, jul 2014)",
        estado: "verificado",
      },
      {
        version: "Compact Quiksilver / XT 15\"",
        anioDesde: 2008,
        anioHasta: 2016,
        medidaSlug: "185-60-r15",
        medidaLabel: "185/60 R15",
        original: true,
        fuente:
          "Autocosmos Peugeot 207 Compact Quiksilver (2010) + La Voz prueba 207 XT (2011)",
        estado: "verificado",
      },
    ],
  },
  {
    slug: "renault-duster",
    marca: "Renault",
    modelo: "Duster",
    sizes: [
      {
        version: null,
        anioDesde: 2011,
        anioHasta: 2020,
        medidaSlug: "215-65-r16",
        medidaLabel: "215/65 R16",
        original: true,
        fuente:
          "Catálogo Renault Duster AR 2015 (autocatalogarchive) + Motor Magazine lanzamiento 2011",
        estado: "verificado",
      },
      {
        version: "Intens 1.6 (nuevo)",
        anioDesde: 2021,
        anioHasta: null,
        medidaSlug: "215-65-r16",
        medidaLabel: "215/65 R16",
        original: true,
        fuente:
          "Brochure oficial Renault AR Duster (cdn.group.renault.com, Intens 1.6 MT5)",
        estado: "verificado",
      },
      {
        version: "Iconic 1.3T (nuevo)",
        anioDesde: 2021,
        anioHasta: null,
        medidaSlug: "215-60-r17",
        medidaLabel: "215/60 R17",
        original: true,
        fuente:
          "Brochure oficial Renault AR Duster (cdn.group.renault.com, Iconic 1.3T)",
        estado: "verificado",
      },
    ],
  },
  {
    slug: "toyota-corolla",
    marca: "Toyota",
    modelo: "Corolla",
    sizes: [
      {
        version: "XLi / XEi / SE-G",
        anioDesde: 2009,
        anioHasta: 2019,
        medidaSlug: "205-55-r16",
        medidaLabel: "205/55 R16",
        original: true,
        fuente:
          "Ficha técnica Toyota Corolla AR (perezloizeau / toyota.com.ar, 04/2014) + 16 Válvulas prueba XEi 2014",
        estado: "verificado",
      },
      {
        version: "XLI / XEI",
        anioDesde: 2020,
        anioHasta: null,
        medidaSlug: "205-55-r16",
        medidaLabel: "205/55 R16",
        original: true,
        fuente:
          "Auto en Acción lanzamiento Corolla XLI/XEI 2020 (llantas 16\" 205/55)",
        estado: "verificado",
      },
      {
        version: "SEG",
        anioDesde: 2020,
        anioHasta: null,
        medidaSlug: "225-45-r17",
        medidaLabel: "225/45 R17",
        original: true,
        fuente:
          "Triptico Toyota Corolla 2020 AR (16valvulas FT-Corolla.pdf, SEG 17\")",
        estado: "verificado",
      },
    ],
  },
  {
    slug: "chevrolet-corsa-classic",
    marca: "Chevrolet",
    modelo: "Corsa Classic",
    sizes: [
      {
        version: "GLS 1.4",
        anioDesde: 2010,
        anioHasta: 2016,
        medidaSlug: "175-65-r14",
        medidaLabel: "175/65 R14",
        original: true,
        fuente: "Prueba Auto Test Corsa Classic 1.4 GLS (2009)",
        estado: "verificado",
      },
      {
        version: "LT / Classic 1.4",
        anioDesde: 2010,
        anioHasta: 2016,
        medidaSlug: "185-60-r14",
        medidaLabel: "185/60 R14",
        original: true,
        fuente:
          "Guía del propietario Chevrolet Classic/Corsa (GM AR) + Motores a Pleno Classic 1.4 LT (2010)",
        estado: "verificado",
      },
    ],
  },
  {
    slug: "renault-kangoo",
    marca: "Renault",
    modelo: "Kangoo",
    sizes: [
      {
        version: "Kangoo I",
        anioDesde: 1998,
        anioHasta: 2007,
        medidaSlug: "165-70-r14",
        medidaLabel: "165/70 R14",
        original: true,
        fuente:
          "Manual de utilización Renault Kangoo (presiones / dimensiones neumáticos)",
        estado: "verificado",
      },
      {
        version: "Kangoo II Life / Zen",
        anioDesde: 2018,
        anioHasta: null,
        medidaSlug: "185-65-r15",
        medidaLabel: "185/65 R15",
        original: true,
        fuente:
          "Brochure oficial Renault AR Kangoo (cdn.group.renault.com, Life/Zen)",
        estado: "verificado",
      },
      {
        version: "Kangoo II Stepway",
        anioDesde: 2018,
        anioHasta: null,
        medidaSlug: "195-55-r16",
        medidaLabel: "195/55 R16",
        original: true,
        fuente:
          "Brochure oficial Renault AR Kangoo (cdn.group.renault.com, Stepway)",
        estado: "verificado",
      },
    ],
  },
  {
    slug: "toyota-etios",
    marca: "Toyota",
    modelo: "Etios",
    sizes: [
      {
        version: "X (hatch / sedán)",
        anioDesde: 2013,
        anioHasta: 2023,
        medidaSlug: "175-65-r14",
        medidaLabel: "175/65 R14",
        original: true,
        fuente:
          "Triptico Toyota Etios AR (toyota / autocatalogarchive 2021–2023)",
        estado: "verificado",
      },
      {
        version: "XLS (hatch / sedán)",
        anioDesde: 2013,
        anioHasta: 2023,
        medidaSlug: "185-60-r15",
        medidaLabel: "185/60 R15",
        original: true,
        fuente:
          "Triptico Toyota Etios AR (toyota / autocatalogarchive 2021–2023)",
        estado: "verificado",
      },
    ],
  },
];

/** Stepway = versión de renault-sandero (medidas distintas). */
function patchSandero(v) {
  if (v.slug !== "renault-sandero") return v;
  const sizes = [
    {
      version: "Sandero",
      anioDesde: 2015,
      anioHasta: null,
      medidaSlug: "185-65-r15",
      medidaLabel: "185/65 R15",
      original: true,
      fuente:
        "Brochure oficial Renault AR Sandero (cdn.group.renault.com, Life/Zen/Intens MT 185/65 R15)",
      estado: "verificado",
    },
    {
      version: "Stepway",
      anioDesde: 2015,
      anioHasta: null,
      medidaSlug: "205-55-r16",
      medidaLabel: "205/55 R16",
      original: true,
      fuente:
        "Brochure oficial Renault AR Stepway (cdn.group.renault.com, 205/55 R16)",
      estado: "verificado",
    },
  ];
  return { ...v, sizes };
}

const bySlug = new Map(data.vehicles.map((v) => [v.slug, v]));
for (const v of NEW) bySlug.set(v.slug, v);
bySlug.set("renault-sandero", patchSandero(bySlug.get("renault-sandero")));

data.vehicles = [...bySlug.values()].sort((a, b) => {
  const ma = a.marca.localeCompare(b.marca, "es");
  if (ma !== 0) return ma;
  return a.modelo.localeCompare(b.modelo, "es");
});

fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log(
  "vehicles:",
  data.vehicles.length,
  "new/updated:",
  [...NEW.map((v) => v.slug), "renault-sandero"].join(", ")
);
