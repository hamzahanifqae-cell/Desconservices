# Put Desconservices online at desconservices.online (cPanel)

Everything you upload is in `deploy/out/` (re-create it any time with `bash deploy/build-cpanel.sh`):

| File | What it is |
|---|---|
| `desconservices-app.zip` | The website, ready to run (no secrets inside) |
| `desconservices-db.sql` | All data: clients, engineers, requests, services, accounts |
| `desconservices-uploads.zip` | Job photos and documents (only made if there are any) |
| `environment-variables.txt` | The settings to enter in cPanel |

Replace **CPANELUSER** below with your cPanel username (shown top-right in cPanel, or in the file manager path `/home/CPANELUSER`).

---

## 0. Check your hosting has what the app needs (2 minutes)

In cPanel, search for these two tools:

1. **Setup Node.js App** — must exist, with Node.js **20** or newer in its version list.
2. **PostgreSQL Databases** — must exist.

If either is missing, ask your host to enable them ("Node.js 20+ selector and PostgreSQL"). Without them this hosting cannot run the app; a small VPS would be needed instead.

## 1. Point the domain at this hosting

If the domain was bought from the same company as the hosting, it is usually already connected. Otherwise, at the domain registrar set the **nameservers** to the ones in your hosting welcome email. It can take a few hours to start working.

## 2. Create the PostgreSQL database

cPanel → **PostgreSQL Databases**:

1. **Create New Database:** `desconservices` → cPanel names it `CPANELUSER_desconservices`.
2. **Add New User:** `dbuser` with a strong password → `CPANELUSER_dbuser`. Save the password.
3. **Add User To Database:** pick that user and database → **Submit**.

## 3. Import the data

cPanel → **phpPgAdmin** → click `CPANELUSER_desconservices` → **SQL** → choose `desconservices-db.sql` → **Execute**.
It should finish without errors and show the tables (clients, employees, requests, …).

> If phpPgAdmin times out, use **Terminal** in cPanel (or SSH) instead:
> `psql -h localhost -U CPANELUSER_dbuser CPANELUSER_desconservices -f desconservices-db.sql`

## 4. Upload the website

cPanel → **File Manager**:

1. In your home folder (`/home/CPANELUSER`) create a folder **`desconservices`**.
2. Open it → **Upload** `desconservices-app.zip` → right-click it → **Extract** → then delete the zip.
   You should see `app.js`, `server.js`, `package.json`, `node_modules`, `public`, `.next` (turn on *Settings → Show hidden files* to see `.next`).
3. Back in `/home/CPANELUSER` create a folder **`desconservices-uploads`**. If you have `desconservices-uploads.zip`, upload and extract it inside that folder.

Keep both folders **outside** `public_html`.

## 5. Create the Node.js app

cPanel → **Setup Node.js App** → **Create Application**:

| Field | Value |
|---|---|
| Node.js version | the newest offered (20 or higher) |
| Application mode | Production |
| Application root | `desconservices` |
| Application URL | `desconservices.online` (leave the path empty) |
| Application startup file | `app.js` |

Then, on the same screen, **Add Variable** for every line in `environment-variables.txt`:

- `DATABASE_URL` = `postgres://CPANELUSER_dbuser:YOUR_DB_PASSWORD@localhost:5432/CPANELUSER_desconservices`
  (if the password has symbols like `@ : / #`, change it in step 2 to letters and numbers only)
- `DATABASE_SCHEMA` = `desconservices`
- `UPLOAD_DIR` = `/home/CPANELUSER/desconservices-uploads`
- `APP_URL` = `https://desconservices.online`
- The values marked **COPY** come from `.env.local` on your Mac. Paste them **without quotes**, exactly as they are (spaces included).

Click **Save**, then **Start App** (or **Restart**). Do **not** click "Run NPM Install" — everything is already included.

## 6. Turn on HTTPS

cPanel → **SSL/TLS Status** → tick `desconservices.online` and `www.desconservices.online` → **Run AutoSSL**.
Then cPanel → **Domains** → turn on **Force HTTPS Redirect** for the domain.

HTTPS is needed for installing the app on phones. After the first visit, browsers remember for 180 days to use only HTTPS for this address, so keep the certificate renewed (AutoSSL does this by itself).

## 7. Check it

Open **https://desconservices.online** — it opens the client sign-in.

- Admin: `https://desconservices.online/admin/login` — `admin@desconservices.demo` + your admin password.
- Engineers: `https://desconservices.online/employee/login`.
- Clients: `https://desconservices.online/client/login`.

Then send yourself a test: request client access from the sign-in page and confirm the email arrives.

**Install it on a phone:** open the portal address on the phone and sign in.

- Android (Chrome): tap **Install** on the card at the top, or menu ⋮ → **Install app**.
- iPhone (Safari): tap **Share** → **Add to Home Screen**.

Clients, engineers and the office each get their own app icon name. An installed app updates by itself when the site is updated.

## Problems?

| What you see | What to do |
|---|---|
| "Incomplete response" / 503 | Setup Node.js App → open the app → check the **log file** path shown there; usually a wrong `DATABASE_URL`. Fix it, **Save**, **Restart**. |
| Page loads without styling | The `.next` folder was not extracted — re-extract the zip with hidden files shown. |
| Sign-in says email or password incorrect | Data not imported (step 3), or `DATABASE_URL` points at the wrong database. |
| Emails not sent | Check the SMTP_* variables; Gmail needs an **app password**. |
| Photos missing | `UPLOAD_DIR` wrong, or uploads zip not extracted there. |

## Updating the site later

**Once, before the first update that has employee photos, the Messages menu, the new service catalog and the phone app (nobody can sign in without these lines):** cPanel → **phpPgAdmin** → `CPANELUSER_desconservices` → **SQL** → run the lines below. They add columns and two tables, and change no existing data. Without them, the new version cannot load its pages.

```sql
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
```

Then cPanel → **PostgreSQL Databases** → **Synchronize Grants** (if shown), so the app's database user can use the new table. Messages sent before this update show as unread until someone opens them.

1. On the Mac: `bash deploy/build-cpanel.sh`
2. File Manager → open `desconservices` → select all and delete (safe: photos and documents live in `desconservices-uploads`) → upload and extract the new `desconservices-app.zip`.
3. Setup Node.js App → **Restart**.

Do **not** re-import `desconservices-db.sql` after the site is live — that would overwrite real data with the Mac's copy.
