-- Desconservices update 2026-12-28: keeps the city a client gives when signing up. Adds one column (empty for existing clients); changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.clients
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '';
SELECT 'database updated' AS result;
COMMIT;
