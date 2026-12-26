/**
 * Suite E2E del buscador de medida (sin reset de campos).
 * selectOption real + lectura value/texto visible antes del click.
 *
 * Uso: node scripts/medida-search-playwright.mjs [baseUrl]
 */
import { chromium, firefox, webkit, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://127.0.0.1:3000";
const out = "/opt/cursor/artifacts";
fs.mkdirSync(out, { recursive: true });

const VIEWPORTS = [
  { name: "360", width: 360, height: 800 },
  { name: "768", width: 768, height: 900 },
  { name: "1280", width: 1280, height: 900 },
];

const MOBILE_DEVICES = [
  { name: "iPhone-12", descriptor: devices["iPhone 12"] },
  { name: "Pixel-5", descriptor: devices["Pixel 5"] },
];

const BROWSERS = [
  { name: "chromium", launcher: chromium },
  { name: "firefox", launcher: firefox },
  { name: "webkit", launcher: webkit },
];

const TARGETS = [
  { ancho: 225, perfil: 65, rodado: 17, slug: "225-65-r17", exists: true },
  { ancho: 205, perfil: 55, rodado: 16, slug: "205-55-r16", exists: true },
  { ancho: 185, perfil: 65, rodado: 15, slug: "185-65-r15", exists: true },
  { ancho: 175, perfil: 65, rodado: 14, slug: "175-65-r14", exists: true },
  { ancho: 185, perfil: 60, rodado: 15, slug: "185-60-r15", exists: true },
  { ancho: 175, perfil: 55, rodado: 16, slug: "175-55-r16", exists: false },
];

const DEFAULT = { ancho: 175, perfil: 65, rodado: 14 };
const FIELDS = ["ancho", "perfil", "rodado"];

const matrix = [];
let failures = 0;

function record(row) {
  matrix.push(row);
  const mark = row.ok === "OK" ? "✓" : "✗";
  console.log(
    `${mark} ${row.browser} ${row.viewport} · ${row.caso} → ${row.result}`
  );
  if (row.ok !== "OK") failures += 1;
}

function permutations(arr) {
  if (arr.length <= 1) return [arr];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of permutations(rest)) out.push([arr[i], ...p]);
  }
  return out;
}

function combinations(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const out = [];
  for (let i = 0; i <= arr.length - k; i++) {
    for (const rest of combinations(arr.slice(i + 1), k - 1)) {
      out.push([arr[i], ...rest]);
    }
  }
  return out;
}

function fieldsDiff(target) {
  const diffs = [];
  for (const f of FIELDS) {
    if (target[f] !== DEFAULT[f]) diffs.push(f);
  }
  return diffs.length === 0 ? [...FIELDS] : diffs;
}

function labelOf(field) {
  return field === "ancho" ? "Ancho" : field === "perfil" ? "Perfil" : "Rodado";
}

async function visibleHeroGroup(page) {
  return page
    .locator('main [aria-label="Medida de cubierta"]')
    .locator("visible=true")
    .first();
}

async function visibleSubmit(page) {
  return page
    .locator("main form button[type='submit']")
    .locator("visible=true")
    .first();
}

async function selectInHero(page, label, value) {
  const group = await visibleHeroGroup(page);
  await group.waitFor({ state: "visible", timeout: 15000 });
  const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
  if (!id) throw new Error(`No label for ${label}`);
  const sel = page.locator(`select[id="${id}"]`);
  await sel.waitFor({ state: "visible", timeout: 10000 });
  await sel.selectOption({ value: String(value) }, { timeout: 10000 });
  await page.waitForTimeout(40);
}

async function readSelects(page) {
  const group = await visibleHeroGroup(page);
  const out = {};
  for (const label of ["Ancho", "Perfil", "Rodado"]) {
    const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
    const sel = page.locator(`select[id="${id}"]`);
    const value = await sel.inputValue();
    const text = await sel.evaluate((el) => {
      const opt = el.selectedOptions?.[0];
      return (opt?.textContent || "").trim();
    });
    out[label] = { value, text };
  }
  return out;
}

function expectedSlugFromScreen(reads) {
  const a = reads.Ancho.value;
  const p = reads.Perfil.value;
  const r = reads.Rodado.value;
  if (!a || !p || !r) return null;
  return `${a}-${p}-r${r}`;
}

async function gotoHome(page) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.goto(`${base}/`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await page.waitForSelector("h1", { timeout: 20000 });
      const group = await visibleHeroGroup(page);
      await group.waitFor({ state: "visible", timeout: 15000 });
      return;
    } catch (err) {
      if (attempt === 3) throw err;
      await page.waitForTimeout(400 * attempt);
    }
  }
}

async function runChangeSequence(page, steps) {
  await gotoHome(page);
  for (const step of steps) {
    await selectInHero(page, labelOf(step.field), step.value);
  }

  const reads = await readSelects(page);
  for (const label of ["Ancho", "Perfil", "Rodado"]) {
    const { value, text } = reads[label];
    if (value === "") {
      assert.ok(
        ["Ancho", "Perfil", "Rodado"].includes(text),
        `vacío muestra número (${text})`
      );
    } else {
      assert.equal(text, value, `value=${value} texto=${text}`);
    }
  }

  const screenSlug = expectedSlugFromScreen(reads);
  const urlBefore = page.url().split("?")[0];
  await (await visibleSubmit(page)).click({ timeout: 10000 });

  // Esperar navegación o aviso (no un sleep fijo: a veces el push tarda >500ms).
  try {
    await Promise.race([
      page.waitForURL("**/medida/**", { timeout: 10000 }),
      page
        .getByText("Esa medida no está en el catálogo")
        .waitFor({ state: "visible", timeout: 10000 }),
      page
        .getByText("Elegí ancho, perfil y rodado")
        .waitFor({ state: "visible", timeout: 10000 }),
    ]);
  } catch {
    // Se evalúa abajo con asserts explícitos.
  }
  await page.waitForTimeout(150);

  const urlAfter = page.url().split("?")[0];
  const hasCatalog =
    (await page.getByText("Esa medida no está en el catálogo").count()) > 0;
  const hasIncomplete =
    (await page.getByText("Elegí ancho, perfil y rodado").count()) > 0;

  return { reads, screenSlug, urlBefore, urlAfter, hasCatalog, hasIncomplete };
}

async function assertNavOrWarn(page, result, exists, meta, browser, viewport) {
  const { screenSlug, urlAfter, hasCatalog, hasIncomplete, reads } = result;

  if (!screenSlug) {
    assert.ok(hasIncomplete || hasCatalog, `${meta}: sin aviso`);
    assert.ok(!urlAfter.includes("/medida/"), `${meta}: navegó ${urlAfter}`);
    record({
      browser,
      viewport,
      caso: meta,
      screen: `${reads.Ancho.value || "∅"}/${reads.Perfil.value || "∅"}/${reads.Rodado.value || "∅"}`,
      result: hasIncomplete ? "aviso-faltan-campos" : "aviso",
      ok: "OK",
    });
    return;
  }

  if (exists) {
    const expectedPath = `/medida/${screenSlug}`;
    assert.ok(
      urlAfter.endsWith(expectedPath) || urlAfter.includes(expectedPath),
      `${meta}: esperaba ${expectedPath}, got ${urlAfter}`
    );
    record({
      browser,
      viewport,
      caso: meta,
      screen: screenSlug,
      result: expectedPath,
      ok: "OK",
    });
    return;
  }

  assert.ok(hasCatalog, `${meta}: faltó aviso de catálogo (${urlAfter})`);
  assert.ok(!hasIncomplete, `${meta}: aviso de vacíos con valores`);
  assert.ok(!urlAfter.includes("/medida/"), `${meta}: navegó ${urlAfter}`);
  const nSuggest = await page
    .locator('main [role="status"] a[href^="/medida/"]')
    .count();
  assert.ok(nSuggest > 0, `${meta}: sin sugerencias`);
  record({
    browser,
    viewport,
    caso: meta,
    screen: screenSlug,
    result: `aviso-no-catalogo (${nSuggest} sugerencias)`,
    ok: "OK",
  });
}

function buildCases({ fullCombinatorial }) {
  const cases = [];

  for (const target of TARGETS) {
    const diffs = fieldsDiff(target);

    if (fullCombinatorial) {
      for (let k = 1; k <= Math.min(3, diffs.length); k++) {
        for (const combo of combinations(diffs, k)) {
          for (const order of permutations(combo)) {
            cases.push({
              meta: `${target.slug} k=${k} orden=${order.join("→")}`,
              steps: order.map((field) => ({
                field,
                value: String(target[field]),
              })),
              target,
            });
          }
        }
      }
    }

    // Siempre: los 6 órdenes de los 3 campos
    for (const order of permutations(FIELDS)) {
      cases.push({
        meta: `${target.exists ? target.slug : "inexistente-" + target.slug} full orden=${order.join("→")}`,
        steps: order.map((field) => ({
          field,
          value: String(target[field]),
        })),
        target,
      });
    }
  }

  cases.push({
    meta: "solo-rodado-16",
    steps: [{ field: "rodado", value: "16" }],
    target: { ancho: 175, perfil: 65, rodado: 16, slug: "175-65-r16", exists: false },
    specialRodado16: true,
  });

  return cases;
}

async function runCase(page, c, browser, viewport) {
  try {
    const result = await runChangeSequence(page, c.steps);

    if (c.specialRodado16) {
      assert.equal(result.reads.Ancho.value, "175");
      assert.equal(result.reads.Perfil.value, "65");
      assert.equal(result.reads.Rodado.value, "16");
      assert.ok(!result.urlAfter.includes("215-65-r16"), "saltó a 215-65-r16");
      assert.ok(result.hasCatalog, "faltó aviso 175/65 R16");
      assert.ok(!result.hasIncomplete, "aviso vacíos incorrecto");
      assert.ok(!result.urlAfter.includes("/medida/"), `navegó ${result.urlAfter}`);
      record({
        browser,
        viewport,
        caso: c.meta,
        screen: "175-65-r16",
        result: "aviso-no-catalogo (no 215-65-r16)",
        ok: "OK",
      });
      return;
    }

    const fullSlug = `${c.target.ancho}-${c.target.perfil}-r${c.target.rodado}`;
    const isFullTarget = result.screenSlug === fullSlug;

    if (isFullTarget) {
      // Lo que se ve en pantalla es el target: nav si existe, aviso si no.
      await assertNavOrWarn(
        page,
        result,
        c.target.exists,
        c.meta,
        browser,
        viewport
      );
      return;
    }

    // Intermedio (1–2 campos hacia el target): la URL debe coincidir
    // con lo visible, o aviso de catálogo si esa combo no existe.
    const navigated =
      !!result.screenSlug &&
      result.urlAfter.includes(`/medida/${result.screenSlug}`);
    if (navigated) {
      record({
        browser,
        viewport,
        caso: c.meta,
        screen: result.screenSlug,
        result: `/medida/${result.screenSlug}`,
        ok: "OK",
      });
    } else if (result.hasCatalog && !result.hasIncomplete) {
      record({
        browser,
        viewport,
        caso: c.meta,
        screen: result.screenSlug || "",
        result: "aviso-no-catalogo",
        ok: "OK",
      });
    } else {
      record({
        browser,
        viewport,
        caso: c.meta,
        screen: result.screenSlug || "",
        result: `inesperado (${result.urlAfter})`,
        ok: "FALLÓ",
      });
    }
  } catch (err) {
    record({
      browser,
      viewport,
      caso: c.meta,
      screen: "",
      result: String(err.message || err).slice(0, 160),
      ok: "FALLÓ",
    });
  }
}

async function captureArtifacts(page, browser, viewportName) {
  await gotoHome(page);
  await selectInHero(page, "Perfil", 55);
  await selectInHero(page, "Rodado", 16);
  await (await visibleSubmit(page)).click();
  await page.waitForTimeout(400);

  if (browser === "webkit" && viewportName === "360") {
    await page.screenshot({
      path: path.join(out, "medida-fix-webkit-360-no-catalog.png"),
      fullPage: false,
    });
  }
  if (browser === "firefox" && viewportName === "360") {
    await page.screenshot({
      path: path.join(out, "medida-fix-firefox-360-no-catalog.png"),
      fullPage: false,
    });
  }
  if (browser === "chromium" && viewportName === "1280") {
    await page.screenshot({
      path: path.join(out, "medida-fix-chromium-1280-no-catalog.png"),
      fullPage: false,
    });
  }
}

async function recordChromiumVideo1280() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    recordVideo: { dir: out, size: { width: 1280, height: 900 } },
  });
  const page = await context.newPage();

  await gotoHome(page);
  await selectInHero(page, "Rodado", 17);
  await selectInHero(page, "Ancho", 225);
  await selectInHero(page, "Perfil", 65);
  await (await visibleSubmit(page)).click();
  await page.waitForURL("**/medida/225-65-r17", { timeout: 15000 });
  await page.waitForTimeout(400);

  await gotoHome(page);
  await selectInHero(page, "Rodado", 16);
  await (await visibleSubmit(page)).click();
  await page.getByText("Esa medida no está en el catálogo").waitFor({ timeout: 5000 });
  await page.waitForTimeout(400);

  await gotoHome(page);
  await selectInHero(page, "Perfil", 55);
  await selectInHero(page, "Rodado", 16);
  await (await visibleSubmit(page)).click();
  await page.getByText("Esa medida no está en el catálogo").waitFor({ timeout: 5000 });
  await page.waitForTimeout(500);

  await context.close();
  await browser.close();

  const videos = fs
    .readdirSync(out)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, m: fs.statSync(path.join(out, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m);
  if (videos.length === 0) throw new Error("sin video");
  const dest = path.join(out, "medida-fix-chromium-1280-no-reset.webm");
  const src = path.join(out, videos[0].f);
  if (path.resolve(src) !== path.resolve(dest)) {
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    fs.renameSync(src, dest);
  }
  console.log("video →", dest);
}

for (const { name, launcher } of BROWSERS) {
  const browser = await launcher.launch({ headless: true });
  const fullCombinatorial = name === "chromium";

  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
    });
    const cases = buildCases({ fullCombinatorial });
    for (const c of cases) {
      await runCase(page, c, name, vp.name);
    }
    try {
      await captureArtifacts(page, name, vp.name);
    } catch (err) {
      console.error("artifact", name, vp.name, err.message);
    }
    await page.close();
  }

  // Mobile emulado: combinatorial completo en chromium; full orders en los demás
  for (const mob of MOBILE_DEVICES) {
    try {
      const context = await browser.newContext({ ...mob.descriptor });
      const page = await context.newPage();
      const cases = buildCases({
        fullCombinatorial: name === "chromium",
      });
      for (const c of cases) {
        await runCase(page, c, name, mob.name);
      }
      await page.close();
      await context.close();
    } catch (err) {
      record({
        browser: name,
        viewport: mob.name,
        caso: "device-emulation",
        screen: "",
        result: String(err.message || err).slice(0, 120),
        ok: "FALLÓ",
      });
    }
  }

  await browser.close();
}

try {
  await recordChromiumVideo1280();
} catch (err) {
  failures += 1;
  console.error("video:", err);
}

const reportPath = path.join(out, "medida-fix-matrix.json");
fs.writeFileSync(reportPath, JSON.stringify(matrix, null, 2));
const csvPath = path.join(out, "medida-fix-matrix.csv");
fs.writeFileSync(
  csvPath,
  [
    "browser,viewport,caso,screen,result,ok",
    ...matrix.map((r) =>
      [
        r.browser,
        r.viewport,
        JSON.stringify(r.caso),
        r.screen,
        JSON.stringify(r.result),
        r.ok,
      ].join(",")
    ),
  ].join("\n")
);

console.log("\n=== RESUMEN ===");
const ok = matrix.filter((r) => r.ok === "OK").length;
const fail = matrix.filter((r) => r.ok !== "OK").length;
console.log(`OK=${ok} FALLÓ=${fail} total=${matrix.length}`);
console.log("report →", reportPath);

if (failures > 0 || fail > 0) {
  console.error("FALLÓ la suite");
  process.exit(1);
}
console.log("OK — todos los casos pasaron");
