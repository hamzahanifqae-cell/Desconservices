-- Desconservices update 2026-12-29: which discount counts when a service and the banner both have one. Adds one column (empty for the saved banner); changes no existing data. Safe to run twice.
ALTER TABLE desconservices.banner
  ADD COLUMN IF NOT EXISTS choices jsonb NOT NULL DEFAULT '{}';
