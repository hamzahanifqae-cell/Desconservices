-- Desconservices update 2026-12-29: an engineer can ask for leave before the next job in the queue starts. Adds three columns (empty for existing jobs); changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.assignments
  ADD COLUMN IF NOT EXISTS leave_state text,
  ADD COLUMN IF NOT EXISTS leave_reason text,
  ADD COLUMN IF NOT EXISTS leave_asked_at timestamptz;
SELECT 'database updated' AS result;
COMMIT;
