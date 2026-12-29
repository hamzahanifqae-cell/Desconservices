-- Desconservices update 2026-12-29: clients get their first password by email and must change it when they first sign in. Adds one column (off for all existing clients); changes no existing data. Safe to run twice.
ALTER TABLE desconservices.clients
  ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;
