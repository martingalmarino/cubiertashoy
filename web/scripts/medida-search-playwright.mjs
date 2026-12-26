/**
 * Verifica el buscador de medida en viewports reales y captura after shots.
 * Uso: node scripts/medida-search-playwright.mjs [baseUrl]
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const base = process.argv[2] || "http://127.0.0.1:3000";
const out = "/opt/cursor/artifacts";
fs.mkdirSync(out, { recursive: true });

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 768, height: 900 },
  { width: 1280, height: 900 },
];

async function visibleHeroGroup(page) {
  return page.locator('main [aria-label="Medida de cubierta"]').locator("visible=true").first();
}

async function selectInHero(page, label, value) {
  const group = await visibleHeroGroup(page);
  const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
  if (!id) throw new Error(`No label for ${label}`);
  // Por value exacto: el placeholder vacío muestra el mismo texto (175/65/14).
  await page.locator(`select[id="${id}"]`).selectOption({ value: String(value) });
  await new Promise((r) => setTimeout(r, 50));
}

async function runOrder(page, order, expectedSlug) {
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  // Partir del default 175/65 R14 (valores reales, no solo placeholder)
  await selectInHero(page, "Ancho", 175);
  await selectInHero(page, "Perfil", 65);
  await selectInHero(page, "Rodado", 14);

  for (const step of order) {
    await selectInHero(page, step.label, step.value);
  }

  const submit = page
    .locator("main form")
    .locator("button[type='submit']")
    .locator("visible=true")
    .first();
  await submit.click();
  await page.waitForURL(`**/medida/${expectedSlug}`, { timeout: 15000 });
  const url = page.url();
  if (!url.includes(`/medida/${expectedSlug}`)) {
    throw new Error(`Expected ${expectedSlug}, got ${url}`);
  }
  return url;
}

const browser = await chromium.launch({ headless: true });
const results = [];

for (const vp of VIEWPORTS) {
  const page = await browser.newPage({ viewport: vp });
  console.log("viewport", vp.width);

  // Orden rodado → perfil → ancho → 185/65 R15
  const url1 = await runOrder(
    page,
    [
      { label: "Rodado", value: 15 },
      { label: "Perfil", value: 65 },
      { label: "Ancho", value: 185 },
    ],
    "185-65-r15"
  );
  results.push({ vp: vp.width, order: "rodado→perfil→ancho", url: url1 });

  // Orden ancho → rodado → perfil → 205/55 R16
  const url2 = await runOrder(
    page,
    [
      { label: "Ancho", value: 205 },
      { label: "Rodado", value: 16 },
      { label: "Perfil", value: 55 },
    ],
    "205-55-r16"
  );
  results.push({ vp: vp.width, order: "ancho→rodado→perfil", url: url2 });

  // After screenshots: home buscador
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1", { timeout: 20000 });
  const hero = await visibleHeroGroup(page);
  await hero.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: path.join(out, `after-buscador-${vp.width}.png`),
    fullPage: false,
  });

  // /medida without lead form
  await page.goto(`${base}/medida/175-65-r14`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector("h1", { timeout: 20000 });
  const lead = page.getByText("Pedí precio con colocación");
  const leadCount = await lead.count();
  if (leadCount > 0) {
    throw new Error(`Lead form still present at ${vp.width}px`);
  }
  // Scroll mid-page where form used to be (after ad / before marcas)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.45));
  await page.screenshot({
    path: path.join(out, `after-medida-${vp.width}.png`),
    fullPage: false,
  });

  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
console.log("OK");
