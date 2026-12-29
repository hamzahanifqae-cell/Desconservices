-- Desconservices update 2026-12-28: service prices, and quotations with discounts. Adds one empty column and one new table; changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.services
  ADD COLUMN IF NOT EXISTS price integer;
CREATE TABLE IF NOT EXISTS desconservices.quotations (
  id serial PRIMARY KEY,
  request_id integer NOT NULL REFERENCES desconservices.requests(id) ON DELETE CASCADE,
  amount integer NOT NULL,
  discount integer NOT NULL DEFAULT 0,
  discount_percent real,
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'sent',
  sent_by text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  answered_by text,
  answered_at timestamptz,
  answer_note text
);
CREATE INDEX IF NOT EXISTS quotations_request_idx ON desconservices.quotations (request_id);
CREATE UNIQUE INDEX IF NOT EXISTS quotations_current_idx ON desconservices.quotations (request_id) WHERE status IN ('sent', 'accepted');
SELECT 'database updated' AS result;
COMMIT;
