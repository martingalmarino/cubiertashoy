/**
 * E2E: buscador compacto del header NO navega en onChange.
 * Solo navega al click/Enter en "Ver precios".
 *
 * Uso: node scripts/medida-search-compact-playwright.mjs [baseUrl]
 */
import { chromium, firefox, webkit, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const base = process.argv[2] || "http://127.0.0.1:3000";
const out = "/opt/cursor/artifacts";
fs.mkdirSync(out, { recursive: true });

const VIEWPORTS = [
  { name: "360", width: 360, height: 800, compactVisible: false },
  // Compacto del header desde lg (1024+): a md se pisaba con el menú.
  { name: "768", width: 768, height: 900, compactVisible: false },
  { name: "1024", width: 1024, height: 900, compactVisible: true },
  { name: "1280", width: 1280, height: 900, compactVisible: true },
];

const MOBILE_DEVICES = [
  { name: "iPhone-12", descriptor: devices["iPhone 12"], compactVisible: false },
  { name: "Pixel-5", descriptor: devices["Pixel 5"], compactVisible: false },
];

const BROWSERS = [
  { name: "chromium", launcher: chromium },
  { name: "firefox", launcher: firefox },
  { name: "webkit", launcher: webkit },
];

const STARTS = [
  { path: "/medida/205-55-r16", preload: { ancho: 205, perfil: 55, rodado: 16 } },
  { path: "/medida/175-65-r14", preload: { ancho: 175, perfil: 65, rodado: 14 } },
];

const TARGETS = [
  { ancho: 185, perfil: 60, rodado: 15, slug: "185-60-r15", exists: true },
  { ancho: 225, perfil: 65, rodado: 17, slug: "225-65-r17", exists: true },
  { ancho: 205, perfil: 55, rodado: 16, slug: "205-55-r16", exists: true },
  { ancho: 185, perfil: 65, rodado: 15, slug: "185-65-r15", exists: true },
];

const FIELDS = ["ancho", "perfil", "rodado"];
const matrix = [];
let failures = 0;

function record(row) {
  matrix.push(row);
  console.log(
    `${row.ok === "OK" ? "✓" : "✗"} ${row.browser} ${row.viewport} · ${row.caso} → ${row.result}`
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

function labelOf(field) {
  return field === "ancho" ? "Ancho" : field === "perfil" ? "Perfil" : "Rodado";
}

function fieldsDiff(start, target) {
  const diffs = [];
  for (const f of FIELDS) {
    if (start[f] !== target[f]) diffs.push(f);
  }
  return diffs.length === 0 ? [...FIELDS] : diffs;
}

async function headerGroup(page) {
  // Usar banner del site: la página /medida también tiene un <header> de contenido.
  return page
    .getByRole("banner")
    .locator('[aria-label="Medida de cubierta"]')
    .locator("visible=true")
    .first();
}

async function selectInHeader(page, label, value) {
  const group = await headerGroup(page);
  await group.waitFor({ state: "visible", timeout: 10000 });
  const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
  if (!id) throw new Error(`No label ${label}`);
  const sel = page.locator(`select[id="${id}"]`);
  const current = await sel.inputValue();
  if (current === String(value)) {
    // Playwright puede colgarse en selectOption si el value ya está elegido.
    return;
  }
  await sel.selectOption({ value: String(value) }, { timeout: 10000 });
  // Esperar a que el controlled <select> refleje el value (React commit).
  await page.waitForFunction(
    ({ id, value }) => {
      const el = document.getElementById(id);
      return el instanceof HTMLSelectElement && el.value === String(value);
    },
    { id, value: String(value) },
    { timeout: 5000 }
  );
}

async function readHeader(page) {
  const group = await headerGroup(page);
  const out = {};
  for (const label of ["Ancho", "Perfil", "Rodado"]) {
    const id = await group.locator(`label:text-is("${label}")`).getAttribute("for");
    const sel = page.locator(`select[id="${id}"]`);
    const value = await sel.inputValue();
    const text = await sel.evaluate((el) =>
      (el.selectedOptions?.[0]?.textContent || "").trim()
    );
    out[label] = { value, text };
  }
  return out;
}

async function gotoStart(page, startPath, { expectCompact = true } = {}) {
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      // Cortar nav pendiente de un caso anterior (App Router + Firefox).
      await page.evaluate(() => {
        try {
          window.stop();
        } catch {
          /* ignore */
        }
      });
      await page.goto(`${base}${startPath}`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      await page.waitForURL((url) => url.pathname === startPath, {
        timeout: 15000,
      });
      await page.waitForSelector("h1", { timeout: 20000 });
      // En /medida el compacto se ve desde lg; un poco de scroll no estorba.
      await page.evaluate(() => window.scrollTo(0, 200));
      if (expectCompact) {
        await page
          .getByRole("banner")
          .locator('[aria-label="Medida de cubierta"]')
          .locator("visible=true")
          .first()
          .waitFor({ state: "visible", timeout: 15000 });
      } else {
        await page.waitForTimeout(150);
      }
      return;
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      // Firefox a veces aborta el navigation mid-flight (NS_BINDING_ABORTED).
      if (
        /NS_BINDING_ABORTED|ERR_ABORTED|Navigation interrupted|Timeout/i.test(
          msg
        ) &&
        attempt < 3
      ) {
        await page.waitForTimeout(500 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function clickHeaderSubmit(page) {
  const btn = page
    .getByRole("banner")
    .locator("form button[type='submit']")
    .locator("visible=true")
    .first();
  await btn.click({ timeout: 10000 });
}

async function runCase(page, browser, viewport, start, steps, meta, target) {
  const urlBefore = `${base}${start.path}`;
  await gotoStart(page, start.path, { expectCompact: true });

  // Precarga
  const preload = await readHeader(page);
  assert.equal(preload.Ancho.value, String(start.preload.ancho), "preload ancho");
  assert.equal(preload.Perfil.value, String(start.preload.perfil), "preload perfil");
  assert.equal(preload.Rodado.value, String(start.preload.rodado), "preload rodado");

  // Cambiar campos SIN navegar
  for (const step of steps) {
    const urlMid = page.url().split("?")[0];
    await selectInHeader(page, labelOf(step.field), step.value);
    await page.waitForTimeout(120);
    const urlAfterChange = page.url().split("?")[0];
    assert.equal(
      urlAfterChange,
      urlMid,
      `${meta}: navegó en onChange a ${urlAfterChange}`
    );
    assert.ok(
      !urlAfterChange.includes("?"),
      `${meta}: URL con params tras onChange`
    );
  }

  const reads = await readHeader(page);
  for (const label of ["Ancho", "Perfil", "Rodado"]) {
    const { value, text } = reads[label];
    if (value === "") {
      assert.ok(
        ["Ancho", "Perfil", "Rodado"].includes(text),
        `placeholder numérico ${text}`
      );
    } else {
      assert.equal(text, value);
    }
  }

  const screenSlug =
    reads.Ancho.value && reads.Perfil.value && reads.Rodado.value
      ? `${reads.Ancho.value}-${reads.Perfil.value}-r${reads.Rodado.value}`
      : null;

  const urlAtSubmit = page.url().split("?")[0];
  await clickHeaderSubmit(page);

  const fullSlug = `${target.ancho}-${target.perfil}-r${target.rodado}`;
  const isFull = screenSlug === fullSlug;
  const expectedPath =
    screenSlug && (isFull ? target.exists : true)
      ? `/medida/${screenSlug}`
      : null;

  try {
    if (expectedPath && !urlAtSubmit.endsWith(expectedPath)) {
      await Promise.race([
        page.waitForURL(
          (url) => {
            const path = url.pathname;
            return path === expectedPath || path !== new URL(urlAtSubmit).pathname;
          },
          { timeout: 10000 }
        ),
        page
          .getByText("Esa medida no está en el catálogo")
          .waitFor({ state: "visible", timeout: 10000 }),
        page
          .getByText("Elegí ancho, perfil y rodado")
          .waitFor({ state: "visible", timeout: 10000 }),
      ]);
    } else if (!expectedPath) {
      await Promise.race([
        page
          .getByText("Esa medida no está en el catálogo")
          .waitFor({ state: "visible", timeout: 10000 }),
        page
          .getByText("Elegí ancho, perfil y rodado")
          .waitFor({ state: "visible", timeout: 10000 }),
        page.waitForTimeout(400),
      ]);
    } else {
      // Ya estamos en la URL esperada (mismo slug): goToMedida es no-op.
      await page.waitForTimeout(200);
    }
  } catch {
    /* assert abajo */
  }

  // Dar tiempo a startTransition/router.push a asentar antes del próximo goto
  // (Firefox aborta el siguiente page.goto si hay una nav pendiente).
  await page.waitForTimeout(300);

  const urlAfter = page.url().split("?")[0];
  assert.ok(!urlAfter.includes("?"), `${meta}: params ${urlAfter}`);

  if (isFull && target.exists) {
    assert.ok(
      urlAfter.includes(`/medida/${screenSlug}`),
      `${meta}: esperaba /medida/${screenSlug}, got ${urlAfter}`
    );
    record({
      browser,
      viewport,
      caso: meta,
      screen: screenSlug,
      result: `/medida/${screenSlug}`,
      ok: "OK",
    });
    return;
  }

  if (screenSlug && urlAfter.includes(`/medida/${screenSlug}`)) {
    record({
      browser,
      viewport,
      caso: meta,
      screen: screenSlug,
      result: `/medida/${screenSlug}`,
      ok: "OK",
    });
    return;
  }

  const hasCatalog =
    (await page.getByText("Esa medida no está en el catálogo").count()) > 0;
  if (hasCatalog) {
    record({
      browser,
      viewport,
      caso: meta,
      screen: screenSlug || "",
      result: "aviso-no-catalogo",
      ok: "OK",
    });
    return;
  }

  record({
    browser,
    viewport,
    caso: meta,
    screen: screenSlug || "",
    result: `inesperado ${urlAfter} (start ${urlBefore})`,
    ok: "FALLÓ",
  });
}

function buildCases(start, { fullCombinatorial }) {
  const cases = [];
  for (const target of TARGETS) {
    const diffs = fieldsDiff(start.preload, target);

    if (fullCombinatorial) {
      for (let k = 1; k <= Math.min(3, diffs.length); k++) {
        for (const combo of combinations(diffs, k)) {
          for (const order of permutations(combo)) {
            cases.push({
              meta: `from ${start.path} → ${target.slug} k=${k} orden=${order.join("→")}`,
              steps: order.map((f) => ({ field: f, value: String(target[f]) })),
              target,
            });
          }
        }
      }
    }

    // Siempre los 6 órdenes de 3 campos (cubre el bug de navegación mid-change)
    for (const order of permutations(FIELDS)) {
      cases.push({
        meta: `from ${start.path} → ${target.slug} full orden=${order.join("→")}`,
        steps: order.map((f) => ({ field: f, value: String(target[f]) })),
        target,
      });
    }
  }
  return cases;
}

async function captureShot(page, browser, viewportName) {
  if (!(browser === "chromium" && viewportName === "1280") &&
      !(browser === "firefox" && viewportName === "1024") &&
      !(browser === "webkit" && viewportName === "1280")) {
    return;
  }
  await gotoStart(page, "/medida/205-55-r16", { expectCompact: true });
  // Cambiar a 185/60/15 sin navegar (orden rodado→ancho→perfil)
  await selectInHeader(page, "Rodado", 15);
  await selectInHeader(page, "Ancho", 185);
  await selectInHeader(page, "Perfil", 60);
  assert.ok(page.url().includes("205-55-r16"), "no debió navegar aún");
  await page.screenshot({
    path: path.join(
      out,
      `medida-compact-${browser}-${viewportName}-before-submit.png`
    ),
    fullPage: false,
  });
  await clickHeaderSubmit(page);
  await page.waitForURL("**/medida/185-60-r15", { timeout: 10000 });
  await page.screenshot({
    path: path.join(
      out,
      `medida-compact-${browser}-${viewportName}-after-submit.png`
    ),
    fullPage: false,
  });
}

const onlyBrowser = process.env.E2E_BROWSER || "";
const onlyViewport = process.env.E2E_VIEWPORT || "";

for (const { name, launcher } of BROWSERS) {
  if (onlyBrowser && name !== onlyBrowser) continue;
  const browser = await launcher.launch({ headless: true });

  for (const vp of VIEWPORTS) {
    if (onlyViewport && vp.name !== onlyViewport) continue;
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
    });

    if (!vp.compactVisible) {
      record({
        browser: name,
        viewport: vp.name,
        caso: "compact-visibility",
        screen: "",
        result: "skip: header compacto oculto <lg",
        ok: "OK",
      });
      await page.close();
      continue;
    }

    for (const start of STARTS) {
      const cases = buildCases(start, {
        fullCombinatorial: name === "chromium",
      });
      for (const c of cases) {
        try {
          await runCase(page, name, vp.name, start, c.steps, c.meta, c.target);
        } catch (err) {
          record({
            browser: name,
            viewport: vp.name,
            caso: c.meta,
            screen: "",
            result: String(err.message || err).slice(0, 180),
            ok: "FALLÓ",
          });
        }
      }
    }

    try {
      await captureShot(page, name, vp.name);
    } catch (err) {
      console.error("shot", name, vp.name, err.message);
    }

    await page.close();
  }

  for (const mob of MOBILE_DEVICES) {
    if (!mob.compactVisible) {
      record({
        browser: name,
        viewport: mob.name,
        caso: "compact-visibility",
        screen: "",
        result: "skip: header compacto oculto en mobile",
        ok: "OK",
      });
      continue;
    }
  }

  await browser.close();
}

// Video chromium 1280
try {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    recordVideo: { dir: out, size: { width: 1280, height: 900 } },
  });
  const page = await context.newPage();
  await gotoStart(page, "/medida/205-55-r16", { expectCompact: true });
  await selectInHeader(page, "Rodado", 15);
  await selectInHeader(page, "Ancho", 185);
  await selectInHeader(page, "Perfil", 60);
  assert.ok(page.url().includes("205-55-r16"));
  await clickHeaderSubmit(page);
  await page.waitForURL("**/medida/185-60-r15", { timeout: 10000 });
  await page.waitForTimeout(500);

  await gotoStart(page, "/medida/175-65-r14", { expectCompact: true });
  await selectInHeader(page, "Rodado", 17);
  assert.ok(page.url().includes("175-65-r14"), "no nav al cambiar solo rodado");
  await selectInHeader(page, "Ancho", 225);
  await selectInHeader(page, "Perfil", 65);
  await clickHeaderSubmit(page);
  await page.waitForURL("**/medida/225-65-r17", { timeout: 10000 });
  await page.waitForTimeout(500);

  await context.close();
  await browser.close();

  const videos = fs
    .readdirSync(out)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, m: fs.statSync(path.join(out, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m);
  const dest = path.join(out, "medida-compact-chromium-1280-submit-only.webm");
  if (videos.length) {
    const src = path.join(out, videos[0].f);
    if (path.resolve(src) !== path.resolve(dest)) {
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
      fs.renameSync(src, dest);
    }
    console.log("video →", dest);
  }
} catch (err) {
  failures += 1;
  console.error("video:", err);
}

const reportPath = path.join(out, "medida-compact-matrix.json");
fs.writeFileSync(reportPath, JSON.stringify(matrix, null, 2));
fs.writeFileSync(
  path.join(out, "medida-compact-matrix.csv"),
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

const ok = matrix.filter((r) => r.ok === "OK").length;
const fail = matrix.filter((r) => r.ok !== "OK").length;
console.log("\n=== RESUMEN ===");
console.log(`OK=${ok} FALLÓ=${fail} total=${matrix.length}`);
console.log("report →", reportPath);

if (failures > 0 || fail > 0) {
  console.error("FALLÓ la suite");
  process.exit(1);
}
console.log("OK — todos los casos pasaron");
