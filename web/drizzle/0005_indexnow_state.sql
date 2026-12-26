-- Estado del último min enviado a IndexNow por medida.
-- Aditiva. NO se aplica desde el agent; corréla en Neon cuando corresponda.

CREATE TABLE IF NOT EXISTS indexnow_state (
  size_id INTEGER PRIMARY KEY REFERENCES sizes (id) ON DELETE CASCADE,
  min_enviado NUMERIC NOT NULL,
  enviado_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE indexnow_state IS
  'Último min de size_daily_stats que se notificó a IndexNow (mode=changed).';
