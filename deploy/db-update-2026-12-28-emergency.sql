-- Desconservices update 2026-12-28: keeps the accepted emergency terms with a request, and who acknowledged its alarm. Adds six empty columns; changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.requests
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS terms_accepted_by text,
  ADD COLUMN IF NOT EXISTS terms_text text,
  ADD COLUMN IF NOT EXISTS emergency_at timestamptz,
  ADD COLUMN IF NOT EXISTS emergency_seen_at timestamptz,
  ADD COLUMN IF NOT EXISTS emergency_seen_by text;
SELECT 'database updated' AS result;
COMMIT;
