import Link from "next/link";
import type { ReactNode } from "react";
import { getGuia } from "@/content/guias";
import { getMedida, getVehicle } from "@/lib/data";

type SeoCopyRichTextProps = {
  text: string;
  className?: string;
};

const STATIC_ROUTES = new Set([
  "/medidas",
  "/marca",
  "/auto",
  "/cuotas",
  "/guias",
  "/informes/precios-neumaticos",
  "/para-gomerias",
  "/como-ganamos-plata",
]);

function routeExists(href: string): boolean {
  const path = href.split("?")[0] ?? href;
  if (STATIC_ROUTES.has(path)) return true;
  if (path.startsWith("/medida/")) {
    const slug = path.slice("/medida/".length).split("/")[0];
    return Boolean(slug && getMedida(slug));
  }
  if (path.startsWith("/auto/")) {
    const slug = path.slice("/auto/".length).split("/")[0];
    return Boolean(slug && getVehicle(slug));
  }
  if (path.startsWith("/marca/")) {
    // Hub + cualquier slug de marca: la página existe (thin → noindex).
    return path.length > "/marca/".length;
  }
  if (path.startsWith("/guias/")) {
    const slug = path.slice("/guias/".length).split("/")[0];
    return Boolean(slug && getGuia(slug));
  }
  if (path.startsWith("/rodado/")) {
    const n = Number(path.slice("/rodado/".length));
    return Number.isFinite(n) && n >= 13 && n <= 18;
  }
  return false;
}

/** Markdown mínimo: párrafos, listas, **negrita**, _cursiva_ y links internos vivos. */
export function SeoCopyRichText({ text, className }: SeoCopyRichTextProps) {
  const blocks = splitBlocks(text);
  if (blocks.length === 0) return null;

  return (
    <div className={className}>
      {blocks.map((block, i) => {
        if (block.type === "ul") {
          return (
            <ul key={i} className="mt-2 list-disc space-y-1 pl-5">
              {block.items.map((item, j) => (
                <li key={j}>{parseInline(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className={i > 0 ? "mt-3" : undefined}>
            {parseInline(block.text)}
          </p>
        );
      })}
    </div>
  );
}

type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };

function splitBlocks(text: string): Block[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = () => {
    const t = para.join(" ").trim();
    if (t) blocks.push({ type: "p", text: t });
    para = [];
  };
  const flushList = () => {
    if (list.length) blocks.push({ type: "ul", items: list });
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushList();
      flushPara();
      continue;
    }
    if (line.startsWith("|")) {
      // Tablas markdown: las páginas las renderizan aparte; ignorar filas sueltas.
      flushList();
      flushPara();
      continue;
    }
    const bullet = /^[-*]\s+(.+)$/.exec(line);
    if (bullet) {
      flushPara();
      list.push(bullet[1]!);
      continue;
    }
    flushList();
    para.push(line);
  }
  flushList();
  flushPara();
  return blocks;
}

function parseInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = /(\*\*[^*]+\*\*|_[^_]+_|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold text-tinta-800">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("_") && token.endsWith("_")) {
      nodes.push(
        <em key={key++} className="text-tinta-500">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (m) {
        const [, label, href] = m;
        if (href.startsWith("/") && routeExists(href)) {
          nodes.push(
            <Link
              key={key++}
              href={href}
              className="font-medium text-accion-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-accion-600"
            >
              {label}
            </Link>
          );
        } else {
          nodes.push(<span key={key++}>{label}</span>);
        }
      }
    }
    last = match.index + token.length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}
