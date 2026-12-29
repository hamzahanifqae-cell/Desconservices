-- Desconservices update 2026-12-29: the offer banner on the client's front page. Adds one empty table; changes no existing data. Safe to run twice.
BEGIN;
CREATE TABLE IF NOT EXISTS desconservices.banner (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  percent real,
  each boolean NOT NULL DEFAULT false,
  discounts jsonb NOT NULL DEFAULT '{}',
  active boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text NOT NULL
);
SELECT 'database updated' AS result;
COMMIT;
