-- Desconservices update 2026-12-28: 7 new categories with 17 services; HVAC & Refrigeration and Civil & Building removed.
-- A service or category that a request already uses is switched off instead of deleted, so old requests keep their name. Safe to run twice.
BEGIN;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM desconservices.categories WHERE id = 'bclean') THEN RETURN; END IF; -- already done: the office may have changed things since
  UPDATE desconservices.categories SET sort = sort + 7;
  INSERT INTO desconservices.categories (id, name, icon, color, sort) VALUES
    ('bclean', 'Boiler cleaning', 'bi-droplet', '#06b6d4', 0),
    ('bassess', 'Boiler assessment', 'bi-clipboard-check', '#01549b', 1),
    ('instr', 'Instruments', 'bi-rulers', '#8b5cf6', 2),
    ('repair', 'Repairs and maintenance', 'bi-wrench-adjustable', '#ef4444', 3),
    ('beng', 'Boiler engineering', 'bi-fire', '#f59e0b', 4),
    ('cond', 'Condensate recovery', 'bi-recycle', '#10b981', 5),
    ('water', 'Water quality', 'bi-water', '#3b82f6', 6);
  INSERT INTO desconservices.services (id, category_id, name, description, sort) VALUES
    ('bclean-chem', 'bclean', 'Boiler chemical cleaning', 'Removal of scale and deposits from the water side with chemicals.', 0),
    ('bclean-mech', 'bclean', 'Boiler mechanical cleaning', 'Tube brushing and removal of soot and scale by hand and machine.', 1),
    ('bassess-health', 'bassess', 'Boiler health check', 'Overall check of the boiler, its fittings and safety devices.', 0),
    ('bassess-thick', 'bassess', 'Boiler hardness and thickness inspection', 'Hardness and thickness readings of tubes, shell and drum.', 1),
    ('bassess-cert', 'bassess', 'Third-party inspection and certification by the Boiler Board', 'Boiler Board inspection and certificate, arranged for your boiler.', 2),
    ('instr-repair', 'instr', 'Instrument repair', 'Repair of gauges, transmitters, switches and controllers.', 1),
    ('instr-install', 'instr', 'Instrument installation', 'Fitting, wiring and testing of new instruments.', 2),
    ('repair-valve', 'repair', 'Valve repair', 'Repair of steam, water and safety valves.', 0),
    ('repair-pipe', 'repair', 'Piping repair', 'Repair of leaking, worn or damaged steam and water pipes.', 1),
    ('repair-ei', 'repair', 'Electrical and instrumentation (E&I) repair and maintenance', 'Fault finding, repair and upkeep of electrical and instrument systems.', 2),
    ('beng-auto', 'beng', 'Boiler system automation', 'Automatic control of burner, water level and steam pressure.', 0),
    ('beng-reverse', 'beng', 'Boiler reverse engineering', 'Measuring and drawing existing boiler parts so they can be made again.', 1),
    ('beng-capacity', 'beng', 'Boiler capacity enhancement', 'Changes to the boiler system for more steam output.', 2),
    ('cond-install', 'cond', 'Condensate recovery system installation', 'New system that returns hot condensate to the boiler feed tank.', 0),
    ('cond-upgrade', 'cond', 'Condensate recovery system upgrade', 'Improvement of an existing condensate system.', 1),
    ('water-chem', 'water', 'Water chemistry inspection', 'Testing of boiler, feed and cooling water with a report.', 0);
  -- "Instrument calibration" was already offered: it moves, with its price and picture, instead of being listed twice
  INSERT INTO desconservices.services (id, category_id, name, description, sort)
    VALUES ('inst-cal', 'instr', 'Instrument calibration', 'Pressure, temperature, flow and level calibration with certificates.', 0)
    ON CONFLICT (id) DO UPDATE SET category_id = 'instr', sort = 0, active = true;
  -- engineers get the new skills that belong to the trade they already have
  UPDATE desconservices.employees e SET skills = e.skills || ARRAY(
    SELECT m.new FROM (VALUES (1, 'bclean', '{mech}'::text[]), (2, 'bassess', '{mech,test}'), (3, 'instr', '{inst}'), (4, 'repair', '{elec,inst,weld,maint}'),
      (5, 'beng', '{mech,inst,proj}'), (6, 'cond', '{mech,weld}'), (7, 'water', '{test}')) AS m(n, new, old) WHERE e.skills && m.old ORDER BY m.n);
END $$;

DELETE FROM desconservices.services v WHERE category_id IN ('hvac', 'civil') AND NOT EXISTS (SELECT 1 FROM desconservices.requests r WHERE r.service_id = v.id);
DELETE FROM desconservices.categories c WHERE id IN ('hvac', 'civil')
  AND NOT EXISTS (SELECT 1 FROM desconservices.services v WHERE v.category_id = c.id) AND NOT EXISTS (SELECT 1 FROM desconservices.requests r WHERE r.category_id = c.id);
UPDATE desconservices.services SET active = false WHERE category_id IN ('hvac', 'civil');
UPDATE desconservices.categories SET active = false WHERE id IN ('hvac', 'civil');
UPDATE desconservices.employees SET skills = array_remove(array_remove(skills, 'hvac'), 'civil') WHERE skills && ARRAY['hvac', 'civil'];
SELECT 'database updated' AS result;
COMMIT;
