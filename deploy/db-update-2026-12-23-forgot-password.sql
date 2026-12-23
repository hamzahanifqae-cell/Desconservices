-- Desconservices update 2026-12-23 (2): "Forgot password?" codes. Adds one empty table; changes no existing data. Safe to run twice.
BEGIN;
CREATE TABLE IF NOT EXISTS desconservices.password_resets (
  role text NOT NULL,
  user_id text NOT NULL,
  code_hash text NOT NULL,
  tries integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (role, user_id)
);
SELECT 'database updated' AS result;
COMMIT;
