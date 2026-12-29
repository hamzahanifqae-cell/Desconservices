# Desconservices

Three connected portals for an industrial services company: factories request work, the office assigns the right engineers, and engineers complete jobs on site.

| Portal | Address (local) | Sign-in |
| --- | --- | --- |
| Client | http://localhost:3000/client | email and password |
| Admin | http://localhost:3000/admin | email and password |
| Employee | http://localhost:3000/employee | email and password |

The root address `/` opens the client portal. There is no public website.

## Stack

- **Next.js 16** (App Router, React 19, TypeScript, Server Actions)
- **PostgreSQL** with **Drizzle ORM** (`src/db/schema.ts`)
- Server-side sign-in sessions: random token in an httpOnly cookie, SHA-256 hash stored in the `sessions` table, one cookie per portal. Passwords hashed with bcrypt.
- File uploads (job photos, documents) saved to `uploads/` and served only to people allowed to see the job (`/api/files/[id]`)
- Service catalog: the office adds, edits, orders, switches off and deletes categories and services (scope, usual duration, team size, picture, skilled engineers). Switching a category off hides all its services from clients and keeps their own switches; items already used in requests can only be switched off
- Messages: one chat per job between the client, the office and the assigned engineers, opened from its own top-bar menu (not the notification bell), with unread counts, times and read ticks (`message_reads`)
- Employee photos: added by the office (Workforce) or by the employee (My profile), cropped to a 512 px square in the browser, saved in `uploads/`, and served only to the office, the employee, teammates on a shared job and clients they are assigned to (`/api/employees/[id]/photo`)
- Phone app: below 992 px each portal gets a title bar, bottom tabs, pop-ups that slide up from the bottom, and rows instead of tables ("APP VIEW" at the end of `src/app/globals.css`, `src/components/app-shell.tsx`). Each portal installs as its own app (`src/lib/app-info.ts`, `/app-manifest/[portal]`). `public/sw.js` stores only the offline page and the icon on the phone, never private pages. A form that cannot be sent keeps its text, and large photos are made smaller before sending
- Protection: 5 wrong passwords from one place lock that account there for 1 minute, 5 more for 5 minutes, then 15, 30 and 60 minutes (a right password or a reset clears this) (`src/lib/throttle.ts`, table `attempts`), security headers in `next.config.ts`, a script policy with a new code on every page load (`src/proxy.ts`), and only photos, PDF, Word and Excel files can be uploaded
- Bootstrap 5 + Bootstrap Icons, Chart.js, Poppins font; look modelled on the Velzon admin template, colours in one block at the top of `src/app/globals.css`
- Sign-in photos: 9 free photos from Unsplash (Unsplash License), saved in `public/auth/` so the sign-in pages work offline. File names are the Unsplash photo IDs (see https://unsplash.com/photos/<id>).

## Run it

Needs Node.js 20.9+ and PostgreSQL.

```bash
npm install
```

Create the database once:

```bash
createdb factoryfix
```

Copy `.env.example` to `.env.local` and set `DATABASE_URL` and `SEED_ADMIN_PASSWORD`. (On this Mac `.env.local` already exists.)

Create the tables and load sample data:

```bash
npm run db:push
```

```bash
npm run db:seed
```

Start the app:

```bash
npm run dev
```

For production: `npm run build`, then `npm start`.

## Demo sign-in

- **Admin:** `admin@desconservices.demo`, password = `SEED_ADMIN_PASSWORD` in `.env.local`. Running `npm run db:seed` again resets it to that value.
- **Client:** e.g. `usman.tariq@northstar.demo`, password = `SEED_CLIENT_PASSWORD`.
- **Employee:** `firstname.lastname@desconservices.demo`, e.g. `bilal.ahmed@desconservices.demo`, password = `SEED_EMPLOYEE_PASSWORD`.

`npm run db:seed` wipes the database and reloads the sample data. All companies and people in it are fictional.

## How a job flows

1. Client requests a listed service, an emergency breakdown, or a custom job (with photos).
2. Admin sees it with a response clock (4 h emergency, 24 h urgent, 72 h normal) and assigns people ranked by skill, city, availability, rating and valid certificates.
3. Employee accepts (or declines with a reason), marks "on the way", completes the safety checklist, then submits a report with photos and the client's on-screen signature.
4. Client confirms and rates; the employee's rating and job count update.

Every step is saved in the database, logged in the job's activity history, and sends notifications to the other portals. Open portals refresh every 10 seconds.

## Project layout

```
src/
  app/
    admin/      login + (portal)/ dashboard, requests, workforce, clients, services, reports
    client/     login + (portal)/ dashboard, services, requests, contracts
    employee/   login + (portal)/ jobs, job details, history, profile
    api/files/  protected file downloads
  actions/      Server Actions (every change checks who is signed in)
  components/   portal frame, forms, job page, charts
  db/           schema, connection, sample data and seed script
  lib/          sessions, queries, shared helpers
legacy-demo/    the earlier click-through HTML demo (kept for reference)
```

## Not yet done

- Password reset, email/SMS/phone delivery of notifications
- Quotes, invoices, payments; automatic creation of contract visits
- Pagination for very large lists (fine for hundreds of records, needs it for many thousands)
- Uploads are stored on local disk; use cloud storage (e.g. S3) when hosting on more than one server
