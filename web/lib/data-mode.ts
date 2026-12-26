/**
 * Cuándo está permitido servir el JSON de ejemplo.
 * En producción (Vercel production, o NODE_ENV=production con DATABASE_URL)
 * nunca: si la base falla, la request debe tirar error.
 */

export function databaseUrl(): string | null {
  return (
    process.env.DATABASE_URL ??
    process.env.DATABASE_POSTGRES_URL ??
    process.env.DATABASE_URL_UNPOOLED ??
    null
  );
}

/** true = hay que leer Neon; el seed de ejemplo está prohibido. */
export function mustUseDatabase(): boolean {
  if (process.env.VERCEL_ENV === "production") return true;
  if (process.env.NODE_ENV === "production" && databaseUrl()) return true;
  return false;
}

/** Solo desarrollo local (u otros entornos sin modo producción estricto). */
export function allowExampleFallback(): boolean {
  return !mustUseDatabase();
}
