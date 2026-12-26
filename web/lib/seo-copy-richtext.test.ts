import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { splitSeoCopyBlocks } from "./seo-copy-blocks.ts";

describe("splitSeoCopyBlocks tablas GFM", () => {
  it("parsea tabla de cómo leer la medida", () => {
    const md = `| Parte | Qué indica | En 175/65 R14 |
|---|---|---|
| 175 | Ancho de la cubierta, en milímetros | 175 mm de ancho |
| 65 | Perfil: altura del flanco | El flanco mide el 65 % |`;
    const blocks = splitSeoCopyBlocks(md);
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0]!.type, "table");
    if (blocks[0]!.type !== "table") return;
    assert.deepEqual(blocks[0].headers, [
      "Parte",
      "Qué indica",
      "En 175/65 R14",
    ]);
    assert.equal(blocks[0].rows.length, 2);
    assert.equal(blocks[0].rows[0]![0], "175");
  });

  it("no deja filas de tabla como párrafo con pipes sueltos", () => {
    const md =
      "Intro.\n\n| Medida | Desde |\n|---|---|\n| 175/65 R14 | $ 100.000 |\n\nCierre.";
    const blocks = splitSeoCopyBlocks(md);
    assert.equal(blocks.length, 3);
    assert.equal(blocks[0]!.type, "p");
    assert.equal(blocks[1]!.type, "table");
    assert.equal(blocks[2]!.type, "p");
    if (blocks[1]!.type === "table") {
      assert.equal(blocks[1].rows[0]![1], "$ 100.000");
    }
  });
});
