/**
 * Suite Playwright del buscador de medida (preselección 175/65 R14).
 * Casos: (a) click sin tocar (b) teclado (c) rodado→ancho (d) header compacto
 * Navegadores: chromium, firefox, webkit × viewports 360, 768, 1280
 *
 * Uso: node scripts/medida-search-playwright.mjs [baseUrl]
 */
import { chromium, firefox, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://127.0.0.1:3000";
const out = "/opt/cursor/artifacts";
fs.mkdirSync(out, { recursive: true });

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 768, height: 900 },
  { width: 1280, height: 900 },
];

const BROWSERS = [
  { name: "chromium", launcher: chromium },
  { name: "firefox", launcher: firefox },
  { name: "webkit", launcher: webkit },
];

const matrix = [];

function record(browser, viewport, caso, ok, detail = "") {
  const row = {
    browser,
    viewport,
    caso,
    ok: ok ? "OK" : "FALLÓ",
    detail,
  };
  matrix.push(row);
  console.log(
    `${ok ? "✓" : "✗"} ${browser} ${viewport}px · ${caso}${detail ? ` — ${detail}` : ""}`
  );
  if (!ok) throw new Error(`${browser}@${viewport} ${caso}: ${detail}`);
}

async function visibleHeroGroup(page) {
  // Solo el grupo del hero en <main> (el header compacto también tiene el mismo aria-label).
  return page
    .locator('main [aria-label="Medida de cubierta"]')
    .locator("visible=true")
    .first();
}

async function visibleSubmit(page, scope = "main") {
  return page
    .locator(`${scope} form`)
    .locator("button[type='submit']")
    .locator("visible=true")
    .first();
}

async function assertPreselected(page) {
  const group = await visibleHeroGroup(page);
  for (const [label, expected] of [
    ["Ancho", "175"],
    ["Perfil", "65"],
    ["Rodado", "14"],
  ]) {
    const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
    assert.ok(id, `label ${label}`);
    const value = await page.locator(`select[id="${id}"]`).inputValue();
    assert.equal(value, expected, `${label} debería ser ${expected}, got ${value}`);
  }
  const btn = await visibleSubmit(page);
  const ariaDisabled = await btn.getAttribute("aria-disabled");
  assert.notEqual(
    ariaDisabled,
    "true",
    "Ver precios no debería estar aria-disabled con preselección"
  );
  const cls = (await btn.getAttribute("class")) || "";
  assert.ok(
    !cls.includes("bg-accion-600/50"),
    "botón debería verse habilitado (sin /50)"
  );
}

async function selectInHero(page, label, value) {
  const group = await visibleHeroGroup(page);
  const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
  if (!id) throw new Error(`No label for ${label}`);
  await page.locator(`select[id="${id}"]`).selectOption({ value: String(value) });
  await page.waitForTimeout(80);
}

async function selectInHeader(page, label, value) {
  const group = page
    .locator('header [aria-label="Medida de cubierta"]')
    .locator("visible=true")
    .first();
  const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
  if (!id) throw new Error(`Header: no label for ${label}`);
  await page.locator(`select[id="${id}"]`).selectOption({ value: String(value) });
  await page.waitForTimeout(80);
}

async function caseA_clickSinTocar(page, browser, viewport) {
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  await assertPreselected(page);
  const btn = await visibleSubmit(page);
  await btn.click();
  await page.waitForURL("**/medida/175-65-r14", { timeout: 15000 });
  record(browser, viewport, "a-click-sin-tocar", true, page.url());
}

async function caseB_teclado(page, browser, viewport) {
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  await assertPreselected(page);

  // Tab hasta el botón visible "Ver precios" del hero y Enter
  const btn = await visibleSubmit(page);
  await btn.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL("**/medida/175-65-r14", { timeout: 15000 });
  record(browser, viewport, "b-teclado-enter", true, page.url());
}

async function caseC_rodadoLuegoAncho(page, browser, viewport) {
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  // Partimos de 175/65 R14; rodado 15 limpia combo; ancho 185 + perfil 65 → 185-65-r15
  await selectInHero(page, "Rodado", 15);
  await selectInHero(page, "Ancho", 185);
  // Asegurar perfil 65 si quedó vacío tras el cambio
  const group = await visibleHeroGroup(page);
  const perfilId = await group.locator('label:text-is("Perfil")').getAttribute("for");
  const perfilVal = await page.locator(`select[id="${perfilId}"]`).inputValue();
  if (perfilVal !== "65") {
    await selectInHero(page, "Perfil", 65);
  }
  const btn = await visibleSubmit(page);
  await btn.click();
  await page.waitForURL("**/medida/185-65-r15", { timeout: 15000 });
  record(browser, viewport, "c-rodado-luego-ancho", true, page.url());
}

async function caseD_headerCompacto(page, browser, viewport) {
  // Header compacto solo visible md+ y tras scroll en home; en página interna
  // con showCompact puede aparecer. Usamos /guias o /medida y forzamos scroll.
  await page.goto(`${base}/medida/205-55-r16`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector("h1", { timeout: 20000 });

  // En viewports < md el header search está hidden: saltamos con nota
  if (viewport < 768) {
    record(
      browser,
      viewport,
      "d-header-compacto",
      true,
      "skip: header compacto oculto <md"
    );
    return;
  }

  // Disparar scroll para showCompact si aplica; en /medida el search suele verse
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(300);

  const headerGroup = page
    .locator('header [aria-label="Medida de cubierta"]')
    .locator("visible=true")
    .first();
  await headerGroup.waitFor({ state: "visible", timeout: 10000 });

  // Debe precargar la medida de la página (205/55 R16)
  const anchoId = await headerGroup
    .locator('label:text-is("Ancho")')
    .getAttribute("for");
  const anchoVal = await page.locator(`select[id="${anchoId}"]`).inputValue();
  assert.equal(anchoVal, "205", `header ancho esperado 205, got ${anchoVal}`);

  // Cambiar a 175/65 R14 vía selects; compact navega al completar
  await selectInHeader(page, "Ancho", 175);
  await selectInHeader(page, "Perfil", 65);
  await selectInHeader(page, "Rodado", 14);
  // Compact puede haber navegado solo; si no, click
  try {
    await page.waitForURL("**/medida/175-65-r14", { timeout: 5000 });
  } catch {
    const btn = page
      .locator("header form button[type='submit']")
      .locator("visible=true")
      .first();
    await btn.click();
    await page.waitForURL("**/medida/175-65-r14", { timeout: 15000 });
  }
  record(browser, viewport, "d-header-compacto", true, page.url());
}

async function captureArtifacts(page, browser, viewport) {
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  const hero = await visibleHeroGroup(page);
  await hero.scrollIntoViewIfNeeded();

  if (browser === "webkit" && viewport === 360) {
    await page.screenshot({
      path: path.join(out, "medida-search-webkit-360-preselected.png"),
      fullPage: false,
    });
  }
  if (browser === "firefox" && viewport === 360) {
    await page.screenshot({
      path: path.join(out, "medida-search-firefox-360-preselected.png"),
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

  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  await assertPreselected(page);
  const btn = await visibleSubmit(page);
  await btn.click();
  await page.waitForURL("**/medida/175-65-r14", { timeout: 15000 });
  await page.waitForTimeout(800);

  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  await selectInHero(page, "Rodado", 15);
  await selectInHero(page, "Ancho", 185);
  const group = await visibleHeroGroup(page);
  const perfilId = await group.locator('label:text-is("Perfil")').getAttribute("for");
  if ((await page.locator(`select[id="${perfilId}"]`).inputValue()) !== "65") {
    await selectInHero(page, "Perfil", 65);
  }
  await (await visibleSubmit(page)).click();
  await page.waitForURL("**/medida/185-65-r15", { timeout: 15000 });
  await page.waitForTimeout(600);

  await context.close();
  await browser.close();

  // Playwright nombra el video con UUID; renombramos
  const videos = fs
    .readdirSync(out)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, m: fs.statSync(path.join(out, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m);
  if (videos.length === 0) throw new Error("No se generó video chromium 1280");
  const dest = path.join(out, "medida-search-chromium-1280-preselect.webm");
  fs.renameSync(path.join(out, videos[0].f), dest);
  console.log("video →", dest);
}

let failures = 0;

for (const { name, launcher } of BROWSERS) {
  const browser = await launcher.launch({ headless: true });
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: vp });
    try {
      await caseA_clickSinTocar(page, name, vp.width);
      await caseB_teclado(page, name, vp.width);
      await caseC_rodadoLuegoAncho(page, name, vp.width);
      await caseD_headerCompacto(page, name, vp.width);
      await captureArtifacts(page, name, vp.width);
    } catch (err) {
      failures += 1;
      console.error(err);
      // Ya registrado como FALLÓ en record() si lanzó desde ahí;
      // si falló antes, registramos genérico.
      const last = matrix[matrix.length - 1];
      if (!last || last.ok === "OK") {
        matrix.push({
          browser: name,
          viewport: vp.width,
          caso: "error",
          ok: "FALLÓ",
          detail: String(err.message || err),
        });
      }
    }
    await page.close();
  }
  await browser.close();
}

try {
  await recordChromiumVideo1280();
} catch (err) {
  failures += 1;
  console.error("video chromium 1280:", err);
}

const reportPath = path.join(out, "medida-search-matrix.json");
fs.writeFileSync(reportPath, JSON.stringify(matrix, null, 2));
console.log("\n=== MATRIZ ===");
console.table(matrix.map(({ browser, viewport, caso, ok }) => ({ browser, viewport, caso, ok })));
console.log("report →", reportPath);

if (failures > 0) {
  console.error(`FALLÓ con ${failures} error(es)`);
  process.exit(1);
}
console.log("OK — todos los casos pasaron");
