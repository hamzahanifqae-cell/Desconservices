-- Desconservices update 2026-12-28: a profile picture for clients. Adds one column (empty for existing clients); changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.clients
  ADD COLUMN IF NOT EXISTS photo text;
SELECT 'database updated' AS result;
COMMIT;
