-- Desconservices update 2026-12-28: unfinished requests, last visit of a client, and payments. Adds one empty column and two new tables; changes no existing data. Safe to run twice.
BEGIN;
ALTER TABLE desconservices.clients
  ADD COLUMN IF NOT EXISTS opened_at timestamptz;
CREATE TABLE IF NOT EXISTS desconservices.drafts (
  id text PRIMARY KEY,
  client_id text NOT NULL REFERENCES desconservices.clients(id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  fields jsonb NOT NULL DEFAULT '{}',
  last_step text NOT NULL DEFAULT '',
  opened_at timestamptz,
  started_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  resumed_at timestamptz,
  submitted_at timestamptz,
  request_id integer REFERENCES desconservices.requests(id) ON DELETE CASCADE,
  reminders integer NOT NULL DEFAULT 0,
  alert_id integer
);
CREATE UNIQUE INDEX IF NOT EXISTS drafts_open_idx ON desconservices.drafts (client_id, kind) WHERE submitted_at IS NULL;
CREATE TABLE IF NOT EXISTS desconservices.payments (
  id serial PRIMARY KEY,
  request_id integer NOT NULL REFERENCES desconservices.requests(id) ON DELETE CASCADE,
  amount integer NOT NULL,
  method text NOT NULL,
  paid_on text NOT NULL,
  note text NOT NULL DEFAULT '',
  added_by text NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_request_idx ON desconservices.payments (request_id);
SELECT 'database updated' AS result;
COMMIT;
