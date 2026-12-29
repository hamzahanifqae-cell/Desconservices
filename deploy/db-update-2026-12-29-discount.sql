-- Desconservices update 2026-12-29: a discount on service prices, and the price a client saw when they sent a request. Adds three empty columns; changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.services
  ADD COLUMN IF NOT EXISTS discount real;
ALTER TABLE desconservices.requests
  ADD COLUMN IF NOT EXISTS price integer,
  ADD COLUMN IF NOT EXISTS price_discount real;
SELECT 'database updated' AS result;
COMMIT;
