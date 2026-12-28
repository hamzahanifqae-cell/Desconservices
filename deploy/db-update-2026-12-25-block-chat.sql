-- Desconservices update 2026-12-25: lets the admin block a person in one chat. Adds one empty table; changes no existing data. Safe to run twice.
BEGIN;
CREATE TABLE IF NOT EXISTS desconservices.chat_blocks (
  request_id integer NOT NULL REFERENCES desconservices.requests(id) ON DELETE CASCADE,
  person text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (request_id, person)
);
SELECT 'database updated' AS result;
COMMIT;
