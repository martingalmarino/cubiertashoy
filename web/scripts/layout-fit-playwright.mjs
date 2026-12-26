/**
 * E2E layout: header sin solapes (768–1280), sin scroll horizontal de página,
 * Enter en selects del buscador envía el form.
 *
 * Uso: node scripts/layout-fit-playwright.mjs [baseUrl]
 */
import { chromium, firefox, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://127.0.0.1:3000";
const out = "/opt/cursor/artifacts";
fs.mkdirSync(out, { recursive: true });

const BROWSERS = [
  { name: "chromium", launcher: chromium },
  { name: "firefox", launcher: firefox },
  { name: "webkit", launcher: webkit },
];

const OVERLAP_WIDTHS = [768, 800, 820, 900, 1024, 1280];
const SCROLL_WIDTHS = [360, 768, 820, 1024, 1280];
const SCROLL_PATHS = ["/", "/medida/205-55-r16", "/auto/renault-sandero"];

const matrix = [];
let failures = 0;

function record(row) {
  matrix.push(row);
  console.log(
    `${row.ok === "OK" ? "✓" : "✗"} ${row.browser} · ${row.caso} → ${row.result}`
  );
  if (row.ok !== "OK") failures += 1;
}

function overlapArea(a, b) {
  if (!a || !b) return 0;
  const x = Math.max(
    0,
    Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  );
  const y = Math.max(
    0,
    Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  );
  return x * y;
}

function rightEdge(box) {
  return box ? box.x + box.width : null;
}

async function goto(page, urlPath) {
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await page.evaluate(() => {
        try {
          window.stop();
        } catch {
          /* ignore */
        }
      });
      await page.goto(`${base}${urlPath}`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await page.waitForSelector("h1", { timeout: 20000 });
      return;
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      if (
        /NS_BINDING_ABORTED|ERR_ABORTED|Navigation interrupted|Timeout/i.test(
          msg
        ) &&
        attempt < 3
      ) {
        await page.waitForTimeout(400 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function checkHeaderOverlap(page, browser, width) {
  await goto(page, "/medida/205-55-r16");
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.waitForTimeout(200);

  const banner = page.getByRole("banner");
  const logo = await banner.locator('a[aria-label*="Precio"]').boundingBox();
  const nav = await banner.locator('nav[aria-label="Principal"]').boundingBox();
  const compact = await banner
    .locator('[aria-label="Medida de cubierta"]')
    .locator("visible=true")
    .first()
    .boundingBox()
    .catch(() => null);

  const selects = banner.locator(
    '[aria-label="Medida de cubierta"] select'
  );
  const selectCount = compact ? await selects.count() : 0;
  let farthestSelect = null;
  for (let i = 0; i < selectCount; i++) {
    const box = await selects.nth(i).boundingBox();
    if (!farthestSelect || rightEdge(box) > rightEdge(farthestSelect)) {
      farthestSelect = box;
    }
  }
  const btn = compact
    ? await banner
        .locator("form button[type='submit']")
        .locator("visible=true")
        .first()
        .boundingBox()
        .catch(() => null)
    : null;

  const cases = [
    ["logo↔nav", overlapArea(logo, nav)],
    ["logo↔compact", overlapArea(logo, compact)],
    ["compact↔nav", overlapArea(compact, nav)],
    ["select↔nav", overlapArea(farthestSelect, nav)],
    ["btn↔nav", overlapArea(btn, nav)],
  ];

  const bad = cases.filter(([, area]) => area > 0.5);
  const meta = `header-overlap@${width}`;

  if (width < 1024) {
    assert.equal(
      compact,
      null,
      `${meta}: compacto no debería verse <lg`
    );
  } else {
    assert.ok(compact, `${meta}: compacto debería verse ≥lg`);
  }

  if (bad.length) {
    record({
      browser,
      caso: meta,
      result: bad.map(([n, a]) => `${n}=${Math.round(a)}`).join(", "),
      ok: "FALLÓ",
    });
    return false;
  }

  record({
    browser,
    caso: meta,
    result: compact
      ? "sin solapes (compacto+nav+logo)"
      : "sin solapes (nav+logo; compacto oculto <lg)",
    ok: "OK",
  });
  return true;
}

async function checkNoPageScroll(page, browser, width, urlPath) {
  await goto(page, urlPath);
  await page.waitForTimeout(250);
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  const ok = scrollWidth <= clientWidth + 1;
  record({
    browser,
    caso: `no-hscroll@${width} ${urlPath}`,
    result: ok
      ? `scrollWidth=${scrollWidth}≤${clientWidth}`
      : `scrollWidth=${scrollWidth}>${clientWidth}`,
    ok: ok ? "OK" : "FALLÓ",
  });
  return ok;
}

async function checkEnterSubmit(page, browser, variant) {
  const start =
    variant === "compact" ? "/medida/205-55-r16" : "/";
  await goto(page, start);
  if (variant === "compact") {
    await page.evaluate(() => window.scrollTo(0, 200));
    await page.waitForTimeout(150);
  }

  const scope =
    variant === "compact"
      ? page
          .getByRole("banner")
          .locator("form")
          .filter({ has: page.locator("select") })
      : page.locator("main form").filter({ has: page.locator("select") });

  const group = scope
    .locator('[aria-label="Medida de cubierta"]')
    .locator("visible=true")
    .first();
  await group.waitFor({ state: "visible", timeout: 15000 });

  const selects = group.locator("select").locator("visible=true");
  const ancho = selects.nth(0);
  const perfil = selects.nth(1);
  const rodado = selects.nth(2);

  await ancho.selectOption({ value: "185" });
  await perfil.selectOption({ value: "60" });
  await rodado.selectOption({ value: "15" });

  const urlBefore = page.url().split("?")[0];
  await rodado.focus();
  await page.keyboard.press("Enter");

  try {
    await page.waitForURL("**/medida/185-60-r15", { timeout: 10000 });
  } catch {
    /* assert abajo */
  }

  const urlAfter = page.url().split("?")[0];
  const ok = urlAfter.includes("/medida/185-60-r15");
  record({
    browser,
    caso: `enter-submit-${variant}`,
    result: ok
      ? `/medida/185-60-r15 (from ${urlBefore})`
      : `esperaba /medida/185-60-r15, got ${urlAfter}`,
    ok: ok ? "OK" : "FALLÓ",
  });
  return ok;
}

for (const { name, launcher } of BROWSERS) {
  const browser = await launcher.launch({ headless: true });

  for (const width of OVERLAP_WIDTHS) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
    });
    try {
      await checkHeaderOverlap(page, name, width);
    } catch (err) {
      record({
        browser: name,
        caso: `header-overlap@${width}`,
        result: String(err.message || err).slice(0, 180),
        ok: "FALLÓ",
      });
    }

    if ([768, 820, 900].includes(width) && name === "chromium") {
      await page.screenshot({
        path: path.join(out, `layout-fit-header-${width}.png`),
        fullPage: false,
      });
    }
    await page.close();
  }

  for (const width of SCROLL_WIDTHS) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
    });
    for (const urlPath of SCROLL_PATHS) {
      try {
        await checkNoPageScroll(page, name, width, urlPath);
      } catch (err) {
        record({
          browser: name,
          caso: `no-hscroll@${width} ${urlPath}`,
          result: String(err.message || err).slice(0, 180),
          ok: "FALLÓ",
        });
      }
    }
    await page.close();
  }

  // Enter: hero y compact en páginas separadas (evita race de router.push).
  for (const variant of ["hero", "compact"]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    try {
      await checkEnterSubmit(page, name, variant);
      await page.waitForTimeout(300);
    } catch (err) {
      record({
        browser: name,
        caso: `enter-submit-${variant}`,
        result: String(err.message || err).slice(0, 180),
        ok: "FALLÓ",
      });
    }
    await page.close();
  }

  await browser.close();
}

const reportPath = path.join(out, "layout-fit-matrix.json");
fs.writeFileSync(reportPath, JSON.stringify(matrix, null, 2));
const ok = matrix.filter((r) => r.ok === "OK").length;
const fail = matrix.filter((r) => r.ok !== "OK").length;
console.log("\n=== RESUMEN ===");
console.log(`OK=${ok} FALLÓ=${fail} total=${matrix.length}`);
console.log("report →", reportPath);

if (failures > 0 || fail > 0) {
  console.error("FALLÓ la suite");
  process.exit(1);
}
console.log("OK — layout fit");
