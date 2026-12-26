export type SeoCopyBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((c) => c.trim());
}

function isSeparatorRow(line: string): boolean {
  const cells = splitTableRow(line);
  return (
    cells.length > 0 &&
    cells.every((c) => /^:?-{3,}:?$/.test(c.replace(/\s/g, "")))
  );
}

/** Parsea párrafos, listas y tablas GFM del copy SEO. */
export function splitSeoCopyBlocks(text: string): SeoCopyBlock[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: SeoCopyBlock[] = [];
  let para: string[] = [];
  let list: string[] = [];
  let tableLines: string[] = [];

  const flushPara = () => {
    const t = para.join(" ").trim();
    if (t) blocks.push({ type: "p", text: t });
    para = [];
  };
  const flushList = () => {
    if (list.length) blocks.push({ type: "ul", items: list });
    list = [];
  };
  const flushTable = () => {
    if (tableLines.length < 2) {
      for (const l of tableLines) para.push(l);
      tableLines = [];
      return;
    }
    const headers = splitTableRow(tableLines[0]!);
    let start = 1;
    if (isSeparatorRow(tableLines[1]!)) start = 2;
    const rows = tableLines
      .slice(start)
      .filter((l) => !isSeparatorRow(l))
      .map(splitTableRow)
      .filter((r) => r.some((c) => c.length > 0));
    if (headers.length > 0) {
      blocks.push({ type: "table", headers, rows });
    }
    tableLines = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushTable();
      flushList();
      flushPara();
      continue;
    }
    if (trimmed.startsWith("|")) {
      flushList();
      flushPara();
      tableLines.push(trimmed);
      continue;
    }
    flushTable();
    const bullet = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bullet) {
      flushPara();
      list.push(bullet[1]!);
      continue;
    }
    flushList();
    para.push(trimmed);
  }
  flushTable();
  flushList();
  flushPara();
  return blocks;
}
