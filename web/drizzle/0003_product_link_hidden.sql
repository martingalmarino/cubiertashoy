-- Productos ocultos por link roto / URL inválida.
-- hidden_reason IS NOT NULL → fuera de la UI (ofertas, conteos, sitemap).
-- El scraper limpia hidden_reason al upsert con URL válida.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS hidden_reason TEXT,
  ADD COLUMN IF NOT EXISTS link_status TEXT,
  ADD COLUMN IF NOT EXISTS link_checked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS link_fail_streak INTEGER NOT NULL DEFAULT 0;

COMMENT ON COLUMN products.hidden_reason IS
  'Si no es NULL, el producto no se muestra. Motivos: bad_url_fravega, dead_link, soft_404.';
COMMENT ON COLUMN products.link_status IS
  'ok | broken | unknown (último chequeo de link_check).';
COMMENT ON COLUMN products.link_fail_streak IS
  'Chequeos consecutivos broken; se oculta al llegar a 2.';

CREATE INDEX IF NOT EXISTS products_hidden_reason_idx
  ON products (hidden_reason)
  WHERE hidden_reason IS NOT NULL;

CREATE INDEX IF NOT EXISTS products_link_checked_at_idx
  ON products (link_checked_at NULLS FIRST);

-- Vista diaria: excluir ocultos
DROP MATERIALIZED VIEW IF EXISTS size_daily_stats;
CREATE MATERIALIZED VIEW size_daily_stats AS
SELECT
  p.size_id,
  (ps.captured_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AS dia,
  MIN(ps.precio_unitario_efectivo) AS min,
  PERCENTILE_CONT(0.5) WITHIN GROUP (
    ORDER BY ps.precio_unitario_efectivo
  )::INTEGER AS mediana,
  MAX(ps.precio_unitario_efectivo) AS max,
  COUNT(*)::INTEGER AS ofertas,
  COUNT(DISTINCT p.store_id)::INTEGER AS tiendas
FROM price_snapshots ps
JOIN products p ON p.id = ps.product_id
WHERE p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND COALESCE(ps.en_stock, TRUE) = TRUE
  AND NOT (
    COALESCE(p.titulo_original, '') ~* '(^|[^[:alnum:]])(cadena|cadenas|snow[[:space:]]*chain|kit[[:space:]]+de[[:space:]]+cadenas?|juego[[:space:]]+de[[:space:]]+cadenas?|cadenas?[[:space:]]+para[[:space:]]+nieve|nieve[[:space:]]+y[[:space:]]+barro|cadena[[:space:]]+nieve|llantas?[[:space:]]+aleaci[oó]n|^llanta|c[aá]maras?)([^[:alnum:]]|$)'
    OR COALESCE(p.modelo, '') ~* '(^|[^[:alnum:]])(cadena|cadenas|snow[[:space:]]*chain|kit[[:space:]]+de[[:space:]]+cadenas?|juego[[:space:]]+de[[:space:]]+cadenas?|cadenas?[[:space:]]+para[[:space:]]+nieve|nieve[[:space:]]+y[[:space:]]+barro|cadena[[:space:]]+nieve|llantas?[[:space:]]+aleaci[oó]n|^llanta|c[aá]maras?)([^[:alnum:]]|$)'
    OR COALESCE(p.marca, '') ~* '(^|[^[:alnum:]])(cadena|cadenas|snow[[:space:]]*chain|kit[[:space:]]+de[[:space:]]+cadenas?|juego[[:space:]]+de[[:space:]]+cadenas?|cadenas?[[:space:]]+para[[:space:]]+nieve|nieve[[:space:]]+y[[:space:]]+barro|cadena[[:space:]]+nieve|llantas?[[:space:]]+aleaci[oó]n|^llanta|c[aá]maras?)([^[:alnum:]]|$)'
  )
GROUP BY p.size_id, (ps.captured_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date;

CREATE UNIQUE INDEX size_daily_stats_size_dia_uidx
  ON size_daily_stats (size_id, dia);
