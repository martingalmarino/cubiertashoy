#!/usr/bin/env python3
"""Importa piezas P1 (uploads) → content/copy-*.md + web/content modules.
Aplica overrides de revision-p1-2026-12-25.md.
Regenerá autos.ts/medidas.ts vía parse-seo-copy.py al final.
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UPLOADS = Path("/home/ubuntu/.cursor/projects/agent-repos-cubiertashoy/uploads")
CONTENT = ROOT / "content"
WEB_CONTENT = ROOT / "web" / "content"

# Extra 4th "Otros autos" links from SEO review
EXTRA_OTROS = {
    "chevrolet-s10": ("Ford EcoSport", "/auto/ford-ecosport"),
    "citroen-berlingo": ("Fiat Cronos", "/auto/fiat-cronos"),
    "toyota-hilux": ("Ford EcoSport", "/auto/ford-ecosport"),
    "volkswagen-amarok": ("Ford EcoSport", "/auto/ford-ecosport"),
    "volkswagen-gol-power": ("Fiat Cronos", "/auto/fiat-cronos"),
}

LEAD_FIXES = {
    "citroen-berlingo": (
        "una de las medidas con más ofertas del país",
        "una de las medidas con más ofertas de nuestro comparador",
    ),
    "fiat-siena": (
        "una de las medidas con más ofertas",
        "una de las medidas con más ofertas de nuestro comparador",
    ),
}


def ts_string(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def parse_md_links(line: str) -> list[tuple[str, str]]:
    return re.findall(r"\[([^\]]+)\]\((/[^)]+)\)", line)


def extract_field(body: str, label: str) -> str:
    m = re.search(rf"\*\*{re.escape(label)}:\*\*\s*(.+)", body)
    return m.group(1).strip() if m else ""


def extract_lead(body: str) -> str:
    for label in (
        "Lead (reemplaza el actual)",
        "Lead",
        "Lead (texto de entrada)",
    ):
        m = re.search(
            rf"\*\*{re.escape(label)}:\*\*\s*(.+?)(?=\n\n### |\n\*\*|\n---|\Z)",
            body,
            flags=re.S,
        )
        if m:
            return m.group(1).strip()
    # ### Lead …\n...
    m = re.search(
        r"### Lead(?:\s*\([^)]*\))?\n(.+?)(?=\n### |\n---|\Z)",
        body,
        flags=re.S,
    )
    if m:
        return m.group(1).strip()
    # medidas format: **Lead:** ...
    m = re.search(r"\*\*Lead:\*\*\s*(.+)", body)
    if m:
        return m.group(1).strip()
    return ""


def extract_faqs(body: str) -> list[dict]:
    # Find FAQs / Preguntas frecuentes section
    m = re.search(
        r"### (?:FAQs|Preguntas frecuentes)\s*\n(.+?)(?=\n### |\n---|\Z)",
        body,
        flags=re.S,
    )
    if not m:
        return []
    content = m.group(1)
    # Drop "Otros autos" lines from FAQ block
    content = re.sub(
        r"\*\*Otros autos[^*]*\*\*:?[^\n]*\n?",
        "",
        content,
    )
    faqs = []
    chunks = re.split(r"\*\*(.+?)\*\*\s*\n", content)
    for k in range(1, len(chunks), 2):
        q = chunks[k].strip()
        a = chunks[k + 1].strip()
        if not a or q.lower().startswith("otros autos"):
            continue
        # stop at JSON-LD residue
        a = re.split(r"\n### |\n~~~|\n```", a)[0].strip()
        if a:
            faqs.append({"q": q, "a": a})
    return faqs


def extract_h2_sections(body: str) -> list[dict]:
    """Extract ### H2: Title ... blocks (or **H2: ...**)."""
    sections = []
    # Pattern used in medidas-ajustes: **H2: Title**\nbody
    for m in re.finditer(
        r"\*\*H2:\s*(.+?)\*\*\s*\n(.+?)(?=\n### |\n\*\*H2:|\n\*\*Lead|\n---|\Z)",
        body,
        flags=re.S,
    ):
        title = m.group(1).strip()
        text = m.group(2).strip()
        text = re.split(r"\n### ", text)[0].strip()
        if title and text:
            sections.append({"title": title, "body": text})
    # Also ### H2: Title (title = single line)
    for m in re.finditer(
        r"^### H2:\s*([^\n]+)\n(.+?)(?=\n### |\n---|\Z)",
        body,
        flags=re.M | re.S,
    ):
        title = m.group(1).strip()
        text = m.group(2).strip()
        if title and text and not any(s["title"] == title for s in sections):
            sections.append({"title": title, "body": text})
    return sections


def extract_otros(body: str) -> list[tuple[str, str]]:
    m = re.search(r"\*\*Otros autos[^*]*\*\*:?\s*(.+)", body)
    if not m:
        return []
    return parse_md_links(m.group(1))


# ── Autos ──────────────────────────────────────────────────────────


def build_autos():
    src = (UPLOADS / "autos-titles_c930.md").read_text()
    parts = re.split(r"^## (/auto/[^\n]+?) — (.+)$", src, flags=re.M)
    entries = {}
    otros_map = {}
    for i in range(1, len(parts), 2):
        path = parts[i].strip()
        name = parts[i + 1].strip().split("\n")[0] if False else None
        # Fix: group 2 is the name after —
        # Actually split captures path and name as groups
        pass

    # Re-split properly: ## /auto/slug — Name  (2 capture groups → step 3)
    parts = re.split(r"^## (/auto/[a-z0-9-]+) — ([^\n]+)\n", src, flags=re.M)
    # Drop trailing "Nota sobre el H1" if present in last body
    n = (len(parts) - 1) // 3
    assert n == 17, n

    lines = [
        "# Copy — páginas `/auto/*` · Precio Neumáticos",
        "",
        "Dominio: https://www.precioneumaticos.com.ar/ · Marca: **Precio Neumáticos**.",
        "Término principal: **cubiertas para {auto}**. Sinónimo en copy: **neumáticos**.",
        "Title/H1/meta los aplica `lib/auto-seo.ts` (revisión SEO P1). Este archivo: lead + FAQs.",
        "Placeholders: `{precio_min}`, `{fecha_actualizacion}`. Fuente: piezas P1 + revisión 25/12/2026.",
        "",
        "---",
        "",
    ]

    for i in range(1, len(parts), 3):
        path = parts[i]
        label = parts[i + 1].strip()
        body = parts[i + 2]
        # Cut note section if leaked into last entry
        body = re.split(r"^## Nota sobre el H1", body, flags=re.M)[0]
        slug = path.split("/")[-1]

        lead = extract_lead(body)
        if slug in LEAD_FIXES:
            old, new = LEAD_FIXES[slug]
            lead = lead.replace(old, new)

        faqs = extract_faqs(body)
        # Title/meta/H1 kept for parser completeness; pages use auto-seo
        title = extract_field(body, "Title")
        meta = extract_field(body, "Meta")
        h1 = extract_field(body, "H1")
        # Strip price from H1 in md (review)
        h1 = re.sub(r" y precios desde \{precio_min\}", "", h1)

        lines.append(f"## `{path}` — {label}")
        lines.append("")
        lines.append(f"**Title:** {title}")
        lines.append("")
        lines.append(f"**Meta:** {meta}")
        lines.append("")
        lines.append(f"**H1:** {h1}")
        lines.append("")
        lines.append("### Lead")
        lines.append(lead)
        lines.append("")
        lines.append("### FAQs")
        for f in faqs:
            lines.append(f"**{f['q']}**  ")
            lines.append(f"{f['a']}")
            lines.append("")
        lines.append("---")
        lines.append("")

        links = extract_otros(body)
        if slug in EXTRA_OTROS:
            label_e, href = EXTRA_OTROS[slug]
            if not any(h == href for _, h in links):
                links.append((label_e, href))
        otros_map[slug] = [{"label": lab, "href": href} for lab, href in links]

    CONTENT.joinpath("copy-autos.md").write_text("\n".join(lines))
    print("wrote content/copy-autos.md", len(otros_map))

    # otros-autos.ts
    out = [
        "/** Relacionados \"Otros autos\" — pieza P1 + revisión SEO. */",
        "",
        "export type OtroAutoLink = { label: string; href: string };",
        "",
        "export const OTROS_AUTOS: Record<string, OtroAutoLink[]> = {",
    ]
    for slug, links in otros_map.items():
        out.append(f"  {ts_string(slug)}: [")
        for L in links:
            out.append(
                f"    {{ label: {ts_string(L['label'])}, href: {ts_string(L['href'])} }},"
            )
        out.append("  ],")
    out.append("};")
    out.append("")
    out.append(
        "export function getOtrosAutos(slug: string): OtroAutoLink[] {"
    )
    out.append("  return OTROS_AUTOS[slug] ?? [];")
    out.append("}")
    out.append("")
    WEB_CONTENT.joinpath("otros-autos.ts").write_text("\n".join(out))
    print("wrote web/content/otros-autos.ts")

    # onix versiones
    onix = '''/** Medidas por versión del Onix — revisión SEO P1 (sin URLs por versión). */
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
'''
    WEB_CONTENT.joinpath("onix-versiones.ts").write_text(onix)
    print("wrote web/content/onix-versiones.ts")


# ── Medidas ────────────────────────────────────────────────────────


def build_medidas():
    src = (UPLOADS / "medidas-ajustes_1f5f.md").read_text()
    # Keep titles/metas/H1 from existing copy-medidas.md
    existing = (CONTENT / "copy-medidas.md").read_text()
    exist_parts = re.split(r"^## `(/medida/[^`]+)`[^\n]*\n", existing, flags=re.M)
    exist_map = {}
    for i in range(1, len(exist_parts), 2):
        path = exist_parts[i]
        body = exist_parts[i + 1]
        exist_map[path] = {
            "title": extract_field(body, "Title"),
            "meta": extract_field(body, "Meta"),
            "h1": extract_field(body, "H1"),
            # keep non-H2 secciones that aren't being replaced? Replace with new H2 only
        }

    parts = re.split(r"^## (/medida/[a-z0-9-]+) — ([^\n]+)\n", src, flags=re.M)
    n = (len(parts) - 1) // 3
    assert n == 24, n

    lines = [
        "# Copy — páginas `/medida/*` · Precio Neumáticos",
        "",
        "Dominio: https://www.precioneumaticos.com.ar/ · Marca: **Precio Neumáticos**.",
        "Title/meta/H1: término principal **neumáticos**. Lead/H2/FAQ: **cubiertas {medida}**.",
        "Placeholders: `{precio_min}`, `{precio_mediana}`, `{n_tiendas}`, `{n_ofertas}`, `{fecha_actualizacion}`.",
        "Fuente: medidas-ajustes P1 + revisión SEO 25/12/2026.",
        "",
        "---",
        "",
    ]

    for i in range(1, len(parts), 3):
        path = parts[i]
        label = parts[i + 1].strip()
        body = parts[i + 2]
        slug = path.split("/")[-1]
        ex = exist_map.get(path, {})

        lead = extract_field(body, "Lead") or extract_lead(body)
        sections = extract_h2_sections(body)
        faqs = extract_faqs(body)

        # Review overrides for 165-70-r13
        if slug == "165-70-r13":
            for s in sections:
                if "165/70 R13" in s["title"]:
                    s["body"] = (
                        "La 165/70 R13 tiene 165 mm de ancho, perfil 70 y va en llanta de 13 pulgadas. "
                        "El perfil alto amortigua mejor los baches. "
                        "Antes de comprar, confirmá en el flanco de la cubierta que dice 165/70 R13."
                    )
            for f in faqs:
                if "menos oferta" in f["q"].lower() or "rodado 13" in f["q"].lower():
                    f["a"] = (
                        "La cantidad de ofertas depende de lo que publiquen las tiendas que comparamos. "
                        "Al {fecha_actualizacion} hay {n_ofertas} ofertas de 165/70 R13 en esta página."
                    )

        # Review overrides for 205-55-r16
        if slug == "205-55-r16":
            for f in faqs:
                if "corolla" in f["q"].lower():
                    f["a"] = (
                        "Depende de la generación y la versión. "
                        "Confirmalo en el flanco de la cubierta antes de comprar."
                    )
            # Keep cadenas sentence: accessory filter already in #26

        title = ex.get("title") or f"Precio de neumáticos {label} hoy | Precio Neumáticos"
        meta = ex.get("meta") or f"Precio de neumáticos {label} hoy. Compará tiendas."
        h1 = ex.get("h1") or f"Precio de neumáticos {label} hoy"

        lines.append(f"## `{path}` — {label}")
        lines.append("")
        lines.append(f"**Title:** {title}")
        lines.append("")
        lines.append(f"**Meta:** {meta}")
        lines.append("")
        lines.append(f"**H1:** {h1}")
        lines.append("")
        lines.append("### Lead")
        lines.append(lead)
        lines.append("")
        for s in sections:
            lines.append(f"### {s['title']}")
            lines.append(s["body"])
            lines.append("")
        lines.append("### FAQs")
        for f in faqs:
            lines.append(f"**{f['q']}**  ")
            lines.append(f"{f['a']}")
            lines.append("")
        lines.append("---")
        lines.append("")

    CONTENT.joinpath("copy-medidas.md").write_text("\n".join(lines))
    print("wrote content/copy-medidas.md")


# ── Emit freeform TS content modules ────────────────────────────────


def emit_entry_ts(varname: str, getter: str, entries: dict, path: Path, extra_imports: str = ""):
    lines = [
        "/** Generado desde piezas P1 + revisión SEO — web/scripts/import-p1-content.py */",
        "import type { SeoCopyEntry } from '@/lib/seo-copy';",
        extra_imports,
        "",
        f"export const {varname}: Record<string, SeoCopyEntry> = {{",
    ]
    for slug, e in entries.items():
        lines.append(f"  {ts_string(slug)}: {{")
        for key in ("slug", "path", "title", "metaDescription", "h1", "lead"):
            lines.append(f"    {key}: {ts_string(e[key])},")
        lines.append("    secciones: [")
        for s in e["secciones"]:
            lines.append("      {")
            lines.append(f"        title: {ts_string(s['title'])},")
            lines.append(f"        body: {ts_string(s['body'])},")
            lines.append("      },")
        lines.append("    ],")
        lines.append("    faqs: [")
        for f in e["faqs"]:
            lines.append("      {")
            lines.append(f"        q: {ts_string(f['q'])},")
            lines.append(f"        a: {ts_string(f['a'])},")
            lines.append("      },")
        lines.append("    ],")
        lines.append("  },")
    lines.append("};")
    lines.append("")
    lines.append(f"export function {getter}(slug: string): SeoCopyEntry | null {{")
    lines.append(f"  return {varname}[slug] ?? null;")
    lines.append("}")
    lines.append("")
    path.write_text("\n".join(lines))
    print("wrote", path, len(entries))


def build_cuotas():
    src = (UPLOADS / "cuotas_56ef.md").read_text()
    # Review title
    title = "Neumáticos en cuotas sin interés | Precio Neumáticos"
    meta = extract_field(src, "Meta")
    h1 = "Cubiertas en cuotas sin interés"
    lead = extract_lead(src)
    # Strip table H2 if data-driven — keep conceptual sections
    sections = []
    for title_s, body in re.findall(
        r"### H2:\s*([^\n]+)\n(.+?)(?=\n### |\Z)", src, flags=re.S
    ):
        t = title_s.strip()
        b = body.strip()
        if t.startswith("Cuotas sin interés por medida"):
            # Table is computed in page; keep note only
            continue
        # Drop internal links to nonexistent pages later in page
        sections.append({"title": t, "body": b})
    faqs = extract_faqs(src)

    entry = {
        "slug": "cuotas",
        "path": "/cuotas",
        "title": title,
        "metaDescription": meta,
        "h1": h1,
        "lead": lead,
        "secciones": sections,
        "faqs": faqs,
    }
    WEB_CONTENT.joinpath("cuotas.ts").write_text(
        "\n".join(
            [
                "/** Copy /cuotas — pieza P1 + revisión SEO. */",
                "import type { SeoCopyEntry } from '@/lib/seo-copy';",
                "",
                f"export const CUOTAS_COPY: SeoCopyEntry = {json.dumps(entry, ensure_ascii=False, indent=2)};",
                "",
                "export function getCuotasCopy(): SeoCopyEntry {",
                "  return CUOTAS_COPY;",
                "}",
                "",
            ]
        )
    )
    print("wrote web/content/cuotas.ts")


def build_marcas():
    src = (UPLOADS / "marcas_1239.md").read_text()
    # Split by ## N. /marca/... or ## 1. Hub
    hub_title = "Marcas de neumáticos: precios por marca | Precio Neumáticos"
    hub_meta = (
        "Compará marcas de neumáticos y cubiertas por precio: "
        "Pirelli, Fate, Firestone, Xbri, Yokohama, Michelin, Goodyear y más."
    )
    hub_h1 = "Marcas de neumáticos: precios y medidas"

    # Extract hub body between ## 1. Hub and ## 2.
    hub_m = re.search(r"## 1\. Hub /marca\n(.+?)(?=\n## 2\.)", src, flags=re.S)
    hub_body = hub_m.group(1) if hub_m else ""
    hub_lead = extract_lead(hub_body) or (
        "Acá están todas las marcas de neumáticos que tienen ofertas en las tiendas "
        "que comparamos: {n_marcas} marcas en {n_tiendas} tiendas, actualizado al "
        "{fecha_actualizacion}. Si buscás \"marcas de cubiertas\", es lo mismo: "
        "elegí una marca para ver sus medidas, sus modelos y el precio desde por unidad."
    )
    hub_sections = []
    for t, b in re.findall(
        r"### H2:\s*([^\n]+)\n(.+?)(?=\n### |\Z)", hub_body, flags=re.S
    ):
        title = t.strip()
        body = b.strip()
        if title.startswith("Marcas de neumáticos y cubiertas"):
            continue  # table from data
        if title.startswith("Comparativas y guías"):
            continue  # page renders live links
        hub_sections.append({"title": title, "body": body})
    hub_faqs = extract_faqs(hub_body)
    # Review: FAQ marcas chinas
    for f in hub_faqs:
        if "chinas" in f["q"].lower():
            f["a"] = (
                "No todas son iguales: cambia mucho entre marcas y modelos. "
                "En la guía ¿Convienen las cubiertas chinas? explicamos qué mirar "
                "antes de comprar y cómo comparar precios en tu medida."
            )

    brands = {}
    for m in re.finditer(
        r"## \d+\. (/marca/([a-z0-9-]+))\n(.+?)(?=\n## \d+\. |\n## Fuentes|\Z)",
        src,
        flags=re.S,
    ):
        path, slug, body = m.group(1), m.group(2), m.group(3)
        if "Hub" in path:
            continue
        nombre = {
            "pirelli": "Pirelli",
            "fate": "Fate",
            "yokohama": "Yokohama",
            "michelin": "Michelin",
            "goodyear": "Goodyear",
            "firestone": "Firestone",
            "xbri": "Xbri",
        }.get(slug, slug.title())

        title = extract_field(body, "Title") or f"Neumáticos {nombre}: precios y medidas | Precio Neumáticos"
        # Review meta template
        meta = (
            f"Precio de neumáticos {nombre} en Argentina desde {{precio_min_marca}} por unidad. "
            f"Modelos, medidas y tiendas. También buscadas como cubiertas {nombre}."
        )
        h1 = extract_field(body, "H1") or f"Neumáticos {nombre}: precios y medidas"
        lead = extract_lead(body)

        # Review lead fixes
        if slug == "pirelli":
            # Conditional ranking — use placeholder flag sentence kept; page strips if not #1
            lead = lead  # page handles showIfMostOffers via optional sentence
            # Mark sentence for conditional: wrap with special marker
            lead = lead.replace(
                "Es la marca con más ofertas de nuestro comparador.",
                "{si_mas_ofertas}Es la marca con más ofertas de nuestro comparador.{/si_mas_ofertas}",
            )
        if slug == "firestone":
            lead = lead.replace(
                "Es la segunda marca con más ofertas de nuestro comparador.",
                "{si_segunda_mas_ofertas}Es la segunda marca con más ofertas de nuestro comparador.{/si_segunda_mas_ofertas}",
            )
        if slug == "michelin":
            lead = re.sub(
                r"Hoy hay menos ofertas de Michelin que de otras marcas[^.]*\.",
                "Al {fecha_actualizacion} relevamos {n_ofertas_marca} ofertas de Michelin.",
                lead,
            )
            if "relevamos {n_ofertas_marca}" not in lead:
                lead = (
                    f"Los neumáticos Michelin arrancan en {{precio_min_marca}} por unidad en Argentina, "
                    f"según {{n_ofertas_marca}} ofertas en {{n_medidas_marca}} medidas relevadas al {{fecha_actualizacion}}. "
                    f"También se buscan como cubiertas Michelin. "
                    f"Al {{fecha_actualizacion}} relevamos {{n_ofertas_marca}} ofertas de Michelin."
                )
        if slug == "xbri":
            lead = re.sub(
                r"Suele estar entre las opciones más baratas[^.]*\.",
                "Mirá su precio desde en cada medida de la tabla.",
                lead,
            )

        sections = []
        for t, b in re.findall(
            r"### H2:\s*([^\n]+)\n(.+?)(?=\n### |\Z)", body, flags=re.S
        ):
            sections.append({"title": t.strip(), "body": b.strip()})
        faqs = extract_faqs(body)
        if slug == "fate":
            for f in faqs:
                if "buenos" in f["q"].lower():
                    f["a"] = f["a"].replace(
                        "Fate fue durante décadas una de las marcas más vendidas del país",
                        "Fate fabricó neumáticos en Argentina desde 1945 hasta 2026",
                    )
                f["a"] = f["a"].replace(
                    "Los más buscados son:",
                    "Entre los modelos que aparecen están:",
                )
                f["a"] = f["a"].replace(
                    "Es una de las comparaciones más buscadas",
                    "Si dudás entre Fate y Pirelli,",
                )

        brands[slug] = {
            "slug": slug,
            "path": path,
            "title": title,
            "metaDescription": meta,
            "h1": h1,
            "lead": lead,
            "secciones": sections,
            "faqs": faqs,
        }

    hub = {
        "slug": "hub",
        "path": "/marca",
        "title": hub_title,
        "metaDescription": hub_meta,
        "h1": hub_h1,
        "lead": hub_lead,
        "secciones": hub_sections,
        "faqs": hub_faqs,
    }

    # Write marcas.ts with hub + brands + helpers
    lines = [
        "/** Copy marcas — pieza P1 + revisión SEO. */",
        "import type { SeoCopyEntry } from '@/lib/seo-copy';",
        "",
        f"export const MARCA_HUB_COPY: SeoCopyEntry = {json.dumps(hub, ensure_ascii=False, indent=2)};",
        "",
        "export const MARCAS_COPY: Record<string, SeoCopyEntry> = "
        + json.dumps(brands, ensure_ascii=False, indent=2)
        + ";",
        "",
        "export function getMarcaCopy(slug: string): SeoCopyEntry | null {",
        "  return MARCAS_COPY[slug] ?? null;",
        "}",
        "",
        "export function getMarcaHubCopy(): SeoCopyEntry {",
        "  return MARCA_HUB_COPY;",
        "}",
        "",
    ]
    WEB_CONTENT.joinpath("marcas.ts").write_text("\n".join(lines))
    print("wrote web/content/marcas.ts", len(brands))


def strip_dead_guide_links(text: str) -> str:
    # Keep guide links — pages exist in this PR. Informe too.
    return text


def build_guias():
    src = (UPLOADS / "guias_d7c9.md").read_text()
    title_overrides = {
        "fate-vs-pirelli": "Fate vs Pirelli: precios por medida | Precio Neumáticos",
        "cubiertas-chinas-convienen": "¿Convienen las cubiertas chinas? | Precio Neumáticos",
        "cuando-cambiar-las-cubiertas": "Cuándo cambiar las cubiertas del auto | Precio Neumáticos",
        "como-leer-la-medida-de-la-cubierta": "Cómo leer la medida de la cubierta | Precio Neumáticos",
    }
    meta_overrides = {
        "cubiertas-chinas-convienen": (
            "¿Las cubiertas chinas son buenas? Compará su precio con el de otras marcas "
            "en la misma medida y mirá qué revisar antes de comprar."
        ),
        "cuando-cambiar-las-cubiertas": (
            "Cuándo cambiar las cubiertas: si el dibujo llega a 1,6 mm, el mínimo legal "
            "en Argentina, o si ves cortes, deformaciones o desgaste irregular."
        ),
        "como-leer-la-medida-de-la-cubierta": (
            "Cómo leer la medida del flanco, como 175/65 R14 82T: ancho, perfil, rodado, "
            "índice de carga e índice de velocidad."
        ),
    }

    guides = {}
    for m in re.finditer(
        r"## \d+\. (/guias/([a-z0-9-]+))\n(.+?)(?=\n## \d+\. |\n## Fuentes|\Z)",
        src,
        flags=re.S,
    ):
        path, slug, body = m.group(1), m.group(2), m.group(3)
        title = title_overrides.get(slug) or extract_field(body, "Title")
        meta = meta_overrides.get(slug) or extract_field(body, "Meta")
        h1 = extract_field(body, "H1")
        # Respuesta corta
        resp = ""
        rm = re.search(
            r"### Respuesta corta\n(.+?)(?=\n### |\Z)", body, flags=re.S
        )
        if rm:
            resp = rm.group(1).strip()

        sections = []
        for t, b in re.findall(
            r"### H2:\s*([^\n]+)\n(.+?)(?=\n### |\Z)", body, flags=re.S
        ):
            sections.append({"title": t.strip(), "body": b.strip()})
        faqs = extract_faqs(body)

        # Review: Infobae cite + chinas table alternate
        alt_h2_body = None
        alt_faq_chinas = None
        if slug == "cubiertas-chinas-convienen":
            for f in faqs:
                if "marcas chinas" in f["q"].lower() or "qué marcas chinas" in f["q"].lower():
                    f["a"] = re.sub(
                        r"según datos de importación publicados por la prensa",
                        "según datos de importación publicados por Infobae (09/06/2026)",
                        f["a"],
                    )
            alt_h2_body = (
                "La diferencia de precio cambia según la medida. Para comparar, mirá las "
                "ofertas ordenadas por precio en la página de tu medida, por ejemplo "
                "[175/65 R14](/medida/175-65-r14) o [185/65 R15](/medida/185-65-r15)."
            )
            alt_faq_chinas = (
                "Depende de la medida y de la marca. Compará las ofertas ordenadas por precio "
                "en la página de tu medida, al {fecha_actualizacion}."
            )
            for f in faqs:
                if "cuánto más baratas" in f["q"].lower():
                    f["a"] = alt_faq_chinas  # default without table; page can swap

        guides[slug] = {
            "slug": slug,
            "path": path,
            "title": title,
            "metaDescription": meta,
            "h1": h1,
            "lead": resp,
            "secciones": sections,
            "faqs": faqs,
            "requiresOrigenClassification": slug == "cubiertas-chinas-convienen",
            "altH2Baratas": alt_h2_body,
            "datePublished": "2026-12-25",
        }

    hub = {
        "title": "Guías de cubiertas y neumáticos | Precio Neumáticos",
        "metaDescription": (
            "Guías para elegir cubiertas: medir el flanco, cuándo cambiarlas, "
            "Fate vs Pirelli y si convienen las cubiertas chinas."
        ),
        "h1": "Guías de cubiertas y neumáticos",
        "lead": (
            "Textos cortos para comprar cubiertas con datos del comparador: medida del flanco, "
            "cuándo cambiarlas y cruces de marca frecuentes."
        ),
    }

    WEB_CONTENT.joinpath("guias.ts").write_text(
        "\n".join(
            [
                "/** Guías P1 + revisión SEO. */",
                "import type { SeoCopyEntry, SeoCopyFaq, SeoCopySection } from '@/lib/seo-copy';",
                "",
                "export type GuiaEntry = SeoCopyEntry & {",
                "  requiresOrigenClassification?: boolean;",
                "  altH2Baratas?: string | null;",
                "  datePublished: string;",
                "};",
                "",
                f"export const GUIAS_HUB = {json.dumps(hub, ensure_ascii=False, indent=2)} as const;",
                "",
                f"export const GUIAS: Record<string, GuiaEntry> = {json.dumps(guides, ensure_ascii=False, indent=2)};",
                "",
                "export function getGuia(slug: string): GuiaEntry | null {",
                "  return GUIAS[slug] ?? null;",
                "}",
                "",
                "export function listGuias(): GuiaEntry[] {",
                "  return Object.values(GUIAS);",
                "}",
                "",
            ]
        )
    )
    print("wrote web/content/guias.ts", len(guides))


def build_informe():
    src = (UPLOADS / "informe-precios_9e1e.md").read_text()
    title = "Precio de neumáticos en Argentina | Precio Neumáticos"
    meta = (
        "Cuánto cuestan las cubiertas en Argentina en {mes_informe}: "
        "precio desde y mediana por medida, con datos de {n_tiendas} tiendas."
    )
    h1 = "Precio de neumáticos en Argentina: informe de {mes_informe}"
    resp_m = re.search(r"### Respuesta corta\n(.+?)(?=\n### |\Z)", src, flags=re.S)
    lead = resp_m.group(1).strip() if resp_m else ""
    sections = []
    for t, b in re.findall(
        r"### H2:\s*([^\n]+)\n(.+?)(?=\n### |\Z)", src, flags=re.S
    ):
        sections.append({"title": t.strip(), "body": b.strip()})
    faqs = extract_faqs(src)
    entry = {
        "slug": "precios-neumaticos",
        "path": "/informes/precios-neumaticos",
        "title": title,
        "metaDescription": meta,
        "h1": h1,
        "lead": lead,
        "secciones": sections,
        "faqs": faqs,
        "datePublished": "2026-12-25",
    }
    WEB_CONTENT.joinpath("informe-precios.ts").write_text(
        "\n".join(
            [
                "/** Informe de precios — pieza P1 + revisión SEO. */",
                "import type { SeoCopyEntry } from '@/lib/seo-copy';",
                "",
                "export type InformePreciosCopy = SeoCopyEntry & { datePublished: string };",
                "",
                f"export const INFORME_PRECIOS: InformePreciosCopy = {json.dumps(entry, ensure_ascii=False, indent=2)};",
                "",
                "export function getInformePreciosCopy(): InformePreciosCopy {",
                "  return INFORME_PRECIOS;",
                "}",
                "",
            ]
        )
    )
    print("wrote web/content/informe-precios.ts")


def main():
    WEB_CONTENT.mkdir(parents=True, exist_ok=True)
    CONTENT.mkdir(parents=True, exist_ok=True)
    build_autos()
    build_medidas()
    build_cuotas()
    build_marcas()
    build_guias()
    build_informe()
    # Regenerate .ts from md
    subprocess.check_call(
        ["python3", str(ROOT / "web" / "scripts" / "parse-seo-copy.py")],
        cwd=str(ROOT),
    )


if __name__ == "__main__":
    main()
