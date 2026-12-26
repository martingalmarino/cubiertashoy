import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";

describe("data-mode", () => {
  const keys = [
    "VERCEL_ENV",
    "NODE_ENV",
    "DATABASE_URL",
    "DATABASE_POSTGRES_URL",
    "DATABASE_URL_UNPOOLED",
  ] as const;
  const saved: Partial<Record<(typeof keys)[number], string | undefined>> = {};

  beforeEach(() => {
    for (const k of keys) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    for (const k of keys) {
      const v = saved[k];
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  async function load() {
    // Re-import fresco no es trivial con ESM cache; evaluamos la lógica inline
    // importando el módulo (las funciones leen process.env en cada call).
    const mod = await import("./data-mode.ts");
    return mod;
  }

  it("allowExampleFallback en local sin DATABASE_URL", async () => {
    process.env.NODE_ENV = "development";
    const { allowExampleFallback, mustUseDatabase } = await load();
    assert.equal(mustUseDatabase(), false);
    assert.equal(allowExampleFallback(), true);
  });

  it("mustUseDatabase con VERCEL_ENV=production aunque no haya URL", async () => {
    process.env.VERCEL_ENV = "production";
    process.env.NODE_ENV = "production";
    const { allowExampleFallback, mustUseDatabase } = await load();
    assert.equal(mustUseDatabase(), true);
    assert.equal(allowExampleFallback(), false);
  });

  it("mustUseDatabase con NODE_ENV=production y DATABASE_URL", async () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgres://example";
    const { allowExampleFallback, mustUseDatabase } = await load();
    assert.equal(mustUseDatabase(), true);
    assert.equal(allowExampleFallback(), false);
  });

  it("permite ejemplo en production local sin DATABASE_URL ni Vercel", async () => {
    process.env.NODE_ENV = "production";
    const { allowExampleFallback, mustUseDatabase } = await load();
    assert.equal(mustUseDatabase(), false);
    assert.equal(allowExampleFallback(), true);
  });
});
