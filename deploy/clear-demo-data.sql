-- Desconservices: remove every engineer, client and job, keeping the admin account and the service catalog.
-- Run with the right schema selected (local: public; cPanel: desconservices). Wrapped in one transaction.
BEGIN;
TRUNCATE TABLE
  sessions, notifications, reports, attachments, message_reads, messages, events, assignments, requests,
  credential_claims, client_applications, contracts, plants, clients,
  certificates, employees
  RESTART IDENTITY;
-- next request becomes DS-1001
SELECT setval(pg_get_serial_sequence(format('%I.requests', current_schema()), 'id'), 1000, true);
SELECT (SELECT count(*) FROM admins) AS admins, (SELECT count(*) FROM categories) AS trades,
       (SELECT count(*) FROM services) AS services, (SELECT count(*) FROM employees) AS engineers,
       (SELECT count(*) FROM clients) AS clients, (SELECT count(*) FROM requests) AS requests;
COMMIT;
