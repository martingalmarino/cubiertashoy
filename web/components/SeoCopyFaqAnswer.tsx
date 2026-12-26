"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  text: string;
};

/**
 * Respuesta de FAQ en cliente: links markdown → <Link>, sin depender de data server.
 * El JSON-LD usa plainTextFromMarkdown por separado.
 */
export function SeoCopyFaqAnswer({ text }: Props) {
  return <div className="space-y-2">{renderParagraphs(text)}</div>;
}

function renderParagraphs(text: string): ReactNode[] {
  const paras = text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paras.map((p, i) => (
    <p key={i}>{parseInlineLinks(p.replace(/\n/g, " "))}</p>
  ));
}

function parseInlineLinks(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold text-tinta-800">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (m) {
        const [, label, href] = m;
        if (href.startsWith("/")) {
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
