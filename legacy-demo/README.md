# FactoryFix — client demo

A clickable demo of the FactoryFix platform: a public website plus three connected portals (Client, Admin, Employee).

## How to open it

Double-click **`start-demo.command`** (first time: right-click it, choose **Open**, then **Open** again). It starts the demo and opens the website in your browser. Keep the black Terminal window open while you present; close it to stop.

Each portal has its own address:

| Page | Address |
| --- | --- |
| Website | http://localhost:8765/ |
| Client portal | http://localhost:8765/client/ |
| Admin portal | http://localhost:8765/admin/ |
| Employee portal | http://localhost:8765/employee/ |

Tip for presenting: open the three portals in three browser tabs and sign in to each. Each portal keeps its own sign-in, and a change in one tab shows up in the others straight away.

It needs an internet connection for fonts, icons and charts. When the demo is put on a real web server, the addresses become, for example, `https://yourdomain.com/client/`.

## Demo sign-in

Open a portal's address and sign in on that portal's own page. The public website has no login button: clients and staff go straight to their portal's address.

| Portal | Address | Email | Password |
| --- | --- | --- | --- |
| Admin | `/admin/` | `admin@factoryfix.demo` | `FF-muJjFUva` |
| Client | `/client/` | `usman.tariq@northstar.demo` (or any client below) | none |
| Employee | `/employee/` | `bilal.ahmed@factoryfix.demo` (or any employee) | none |

Other client emails: `hamza.qureshi@ravisteel.demo`, `sara.khan@greenfieldfoods.demo`, `imran.malik@margallacement.demo`, `ayesha.siddiqui@sindhpolymers.demo`.
Employee emails follow the pattern `firstname.lastname@factoryfix.demo`. The client and employee sign-in pages list demo accounts you can click to fill in the email.

The admin email and password are set in `js/data.js` (`ADMIN_ACCOUNT`). This check runs in the browser only, so it is for the demo, not real security: the real system will check passwords on a server.

## Suggested demo script (about 10 minutes)

1. **Website** — show the services, "Why FactoryFix", Industries and the **Get a quote** contact form (a sent form appears as an alert in the admin portal). Then open the client portal address.
2. **Client portal** (sign in as Usman Tariq, Northstar Textiles) — click **Emergency breakdown**, fill in the form and submit. Show the services list and the "Describe a custom need" card.
3. **Admin portal** (sign in with the admin email and password) — the emergency appears at the top with a response clock. Click **Assign now**: the system ranks employees by skill, city, availability, rating and valid certificates. Assign and notify.
4. **Employee portal** — log in as the assigned employee. Accept the job from **My jobs**, open it, click **I'm on the way**, complete the **safety checklist**, then **Complete job** with a report and the client's signature.
5. **Client portal** — the job shows as done with the report and signature. Confirm and rate it.
6. **Admin** — show Workforce (certificate alerts), Service catalog (turn services on/off) and Reports.

Use **Reset demo data** (bottom of the sidebar) to start again with the original sample data.

## Files

- `start-demo.command` — double-click to run the demo on a Mac
- `index.html` — public website
- `client/index.html`, `admin/index.html`, `employee/index.html` — the three portals, each at its own address
- `css/style.css` — design system: portals modelled on the Phoenix admin template (ThemeWagon), website in an industrial landing-page style
- `js/data.js` — sample services, clients, employees and requests (all fictional)
- `js/app.js` — website and portal screens (shared by all pages)
