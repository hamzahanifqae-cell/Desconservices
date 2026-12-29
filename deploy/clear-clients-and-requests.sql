-- Desconservices: removes every client account, account request, job, quotation, payment and unfinished request. Keeps the admin, engineers, certificates and service catalogue.
-- Engineers' ratings and job counts come from those jobs, so they start again. The next request is DS-1001. All or nothing.
BEGIN;
SET LOCAL search_path = desconservices;
TRUNCATE notifications, payments, quotations, drafts, chat_blocks, message_reads, messages, reports, attachments, events, assignments, requests, contracts, credential_claims, client_applications, plants, clients;
DELETE FROM sessions WHERE role = 'client';
DELETE FROM password_resets WHERE role = 'client';
-- old categories that were only kept because a request used them
DELETE FROM services WHERE category_id IN ('hvac', 'civil');
DELETE FROM categories WHERE id IN ('hvac', 'civil');
UPDATE employees SET rating = 4.5, jobs = 0, status = CASE WHEN status = 'on_job' THEN 'available' ELSE status END;
SELECT setval(pg_get_serial_sequence('desconservices.requests', 'id'), 1000, true);
SELECT (SELECT count(*) FROM clients) AS clients, (SELECT count(*) FROM requests) AS requests, (SELECT count(*) FROM employees) AS engineers, (SELECT count(*) FROM services) AS services, (SELECT count(*) FROM admins) AS admins;
COMMIT;
