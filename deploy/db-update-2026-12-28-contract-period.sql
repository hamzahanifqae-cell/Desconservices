-- Desconservices update 2026-12-28: lets an AMC request say how long the contract should run. Adds one empty column; changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.requests
  ADD COLUMN IF NOT EXISTS contract_months integer;
SELECT 'database updated' AS result;
COMMIT;
