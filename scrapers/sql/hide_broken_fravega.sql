-- Ocultar Frávega activos cuya URL no es PDP canónica (/p/...).
-- ORDEN:
--   1) Correr migración web/drizzle/0003_product_link_hidden.sql (columnas).
--   2) Pegar este bloque en Neon (transacción).
--   3) Revalidar www.
-- El scraper reactiva al upsert con URL https://www.fravega.com/p/...

BEGIN;

-- Debe dar ~27
SELECT COUNT(*) AS fravega_sin_pdp_canonica
FROM products p
JOIN stores s ON s.id = p.store_id
WHERE s.slug = 'fravega'
  AND p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND p.url NOT LIKE 'https://www.fravega.com/p/%';

UPDATE products p
SET
  hidden_reason = 'bad_url_fravega',
  link_status = 'broken',
  link_checked_at = NOW(),
  link_fail_streak = GREATEST(COALESCE(p.link_fail_streak, 0), 2)
FROM stores s
WHERE s.id = p.store_id
  AND s.slug = 'fravega'
  AND p.activo = TRUE
  AND p.hidden_reason IS NULL
  AND p.url NOT LIKE 'https://www.fravega.com/p/%';

-- Verificación
SELECT COUNT(*) AS ocultos_bad_url_fravega
FROM products p
JOIN stores s ON s.id = p.store_id
WHERE s.slug = 'fravega'
  AND p.hidden_reason = 'bad_url_fravega';

COMMIT;
