-- Desconservices update 2026-12-23: lets a client ask to edit a request. Adds two empty columns; changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.requests
  ADD COLUMN IF NOT EXISTS edit_state text,
  ADD COLUMN IF NOT EXISTS edit_reason text;
SELECT 'database updated' AS result;
COMMIT;
