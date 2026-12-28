-- Desconservices update 2026-12-24: lets the admin block a client. Adds one empty column; changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.clients
  ADD COLUMN IF NOT EXISTS blocked_at timestamptz;
SELECT 'database updated' AS result;
COMMIT;
