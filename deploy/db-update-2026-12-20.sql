-- Desconservices update 2026-12-20: adds columns and tables for photos, messages read-ticks, sign-in limits and the catalog editor. Changes no existing data.
BEGIN;
ALTER TABLE desconservices.employees ADD COLUMN IF NOT EXISTS photo text;

CREATE TABLE IF NOT EXISTS desconservices.message_reads (
  message_id integer NOT NULL REFERENCES desconservices.messages(id) ON DELETE CASCADE,
  reader text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, reader)
);
CREATE INDEX IF NOT EXISTS messages_request_idx ON desconservices.messages (request_id);

ALTER TABLE desconservices.categories
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS image text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_by text;
ALTER TABLE desconservices.services
  ADD COLUMN IF NOT EXISTS includes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS prepare text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS duration text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS team integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS image text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_by text;
CREATE INDEX IF NOT EXISTS services_category_idx ON desconservices.services (category_id);

CREATE TABLE IF NOT EXISTS desconservices.attempts (
  id serial PRIMARY KEY,
  key text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS attempts_key_idx ON desconservices.attempts (key, at);
SELECT 'database updated' AS result;
COMMIT;
