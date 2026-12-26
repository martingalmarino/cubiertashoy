/**
 * Capturas del rediseño visual: home, medida, rodado, marca + tabla a varios anchos.
 * Uso: node scripts/screenshots-rediseno.mjs <antes|despues>
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const label = process.argv[2];

if (!label || !/^(antes|despues)$/.test(label)) {
  console.error("Uso: node scripts/screenshots-rediseno.mjs <antes|despues>");
  process.exit(1);
}

const baseUrl = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = path.join(root, "screenshots", `rediseno-${label}`);

const pages = [
  { name: "home", path: "/" },
  { name: "medida-205-55-r16", path: "/medida/205-55-r16" },
  { name: "rodado-16", path: "/rodado/16" },
  { name: "marca-pirelli", path: "/marca/pirelli" },
];

const viewports = [
  { name: "1440", width: 1440, height: 900, isMobile: false },
  {
    name: "390",
    width: 390,
    height: 844,
    isMobile: true,
    deviceScaleFactor: 2,
    hasTouch: true,
  },
];

const tableWidths = [1024, 1280, 1366, 1440];

async function scrollPage(page) {
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => window.scrollBy(0, 400));
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
}

async function shotFull(browser, pageDef, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.deviceScaleFactor ?? 1,
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch ?? false,
    ...(vp.isMobile ? devices["iPhone 13"] : {}),
    ...(vp.isMobile
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }
      : {}),
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}${pageDef.path}`, {
    waitUntil: "networkidle",
    timeout: 90_000,
  });
  await page.waitForTimeout(400);
  await scrollPage(page);

  const file = path.join(outDir, `${pageDef.name}-${vp.name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log("ok", path.relative(root, file));

  // Recorte del buscador en home (para verificar identidad)
  if (pageDef.name === "home") {
    const search = page.locator("#medidas").first();
    if (await search.count()) {
      const crop = path.join(outDir, `buscador-${vp.name}.png`);
      await search.screenshot({ path: crop });
      console.log("ok", path.relative(root, crop));
    }
  }

  await context.close();
}

async function shotTable(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/medida/205-55-r16`, {
    waitUntil: "networkidle",
    timeout: 90_000,
  });
  await page.waitForTimeout(500);

  const table = page.locator("table").first();
  const file = path.join(outDir, `medida-tabla-${width}.png`);
  if (await table.count()) {
    await table.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    // Captura del contenedor de la tabla (incluye CTA)
    const wrap = table.locator("xpath=ancestor::div[contains(@class,'rounded')][1]");
    if (await wrap.count()) {
      await wrap.screenshot({ path: file });
    } else {
      await table.screenshot({ path: file });
    }
  } else {
    await page.screenshot({ path: file, fullPage: false });
  }
  console.log("ok", path.relative(root, file));
  await context.close();
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const pageDef of pages) {
    for (const vp of viewports) {
      await shotFull(browser, pageDef, vp);
    }
  }
  for (const w of tableWidths) {
    await shotTable(browser, w);
  }
  await writeFile(
    path.join(outDir, "README.txt"),
    `Capturas rediseno-${label} — ${new Date().toISOString()}\n`,
    "utf8"
  );
} finally {
  await browser.close();
}
