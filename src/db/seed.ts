/* Fills the database with fictional sample data. Run with: npm run db:seed (wipes existing data first). */
import './load-env';
import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';
import { db, schema as s } from './index';
import { SERVICE_CATALOG, CLIENTS, EMPLOYEE_ROWS } from './seed-data';

const days = (d: number, h = 0) => new Date(Date.now() + d * 864e5 + h * 36e5);
const hoursAgo = (h: number) => new Date(Date.now() - h * 36e5);

type Ev = [number, string, string, string?];
type ReqSeed = {
  id: number; clientId: string; plantId: string; serviceId?: string; custom?: boolean; categoryId?: string; title?: string;
  urgency: string; description: string; date: Date; people: number; status: string; createdAt: Date;
  assigned?: { emp: string; accepted: boolean; at: Date }[]; history: Ev[]; attachments?: string[];
  messages?: [string, string, string, number][]; rating?: number; ratingComment?: string; safety?: Date;
  report?: { emp: string; at: Date; work: string; hours: number; parts: string; signedBy: string };
};

const REQUESTS: ReqSeed[] = [
  { id: 1004, clientId: 'c1', plantId: 'p2', serviceId: 'elec-panel', urgency: 'Urgent', description: 'New 400A MCC panel for the dyeing line extension. Panel is on site; needs installation, cabling and testing.', date: days(1), people: 1, status: 'assigned', createdAt: hoursAgo(5),
    assigned: [{ emp: 'e1', accepted: false, at: hoursAgo(3) }], attachments: ['mcc-single-line.pdf'],
    history: [[5, 'new', 'Usman Tariq'], [3, 'assigned', 'Operations Admin', 'Assigned to Bilal Ahmed']],
    messages: [['Usman Tariq', 'client', 'Panel arrived yesterday, please bring the testing kit.', 4]] },
  { id: 1007, clientId: 'c2', plantId: 'p3', serviceId: 'test-thermo', urgency: 'Normal', description: 'Quarterly thermography of main LT panels and 6 large motors in the rolling mill.', date: days(2), people: 1, status: 'accepted', createdAt: hoursAgo(30),
    assigned: [{ emp: 'e1', accepted: true, at: hoursAgo(26) }],
    history: [[30, 'new', 'Hamza Qureshi'], [26, 'assigned', 'Operations Admin', 'Assigned to Bilal Ahmed'], [20, 'accepted', 'Bilal Ahmed']] },
  { id: 1008, clientId: 'c1', plantId: 'p1', custom: true, categoryId: 'mech', title: 'Steam leak in stenter machine heat exchanger', urgency: 'Urgent', description: 'Heat exchanger on stenter #3 is leaking steam at the flange. Not sure if it needs welding or a gasket change. Machine is running at half speed.', date: days(1), people: 2, status: 'new', createdAt: hoursAgo(2),
    attachments: ['leak-photo-1.jpg', 'leak-photo-2.jpg'], history: [[2, 'new', 'Usman Tariq', 'Custom request']] },
  { id: 1009, clientId: 'c3', plantId: 'p4', serviceId: 'maint-breakdown', urgency: 'Emergency', description: 'Main air compressor tripped on high temperature. Packing line is stopped.', date: days(0), people: 2, status: 'new', createdAt: hoursAgo(1),
    attachments: ['compressor-alarm.jpg'], history: [[1, 'new', 'Sara Khan']] },
  { id: 1010, clientId: 'c2', plantId: 'p3', serviceId: 'test-vib', urgency: 'Normal', description: 'Vibration check on the main mill gearbox. Operators hear a new noise.', date: days(4), people: 1, status: 'review', createdAt: hoursAgo(20),
    history: [[20, 'new', 'Hamza Qureshi'], [18, 'review', 'Operations Admin', 'Checking analyser availability']] },
  { id: 1003, clientId: 'c1', plantId: 'p2', serviceId: 'inst-plc', urgency: 'Urgent', description: 'PLC on jet dyeing machine #2 shows communication fault with HMI. Recipe cannot be loaded.', date: days(-1), people: 1, status: 'completed', createdAt: hoursAgo(50),
    assigned: [{ emp: 'e5', accepted: true, at: hoursAgo(48) }], safety: hoursAgo(29),
    history: [[50, 'new', 'Usman Tariq'], [48, 'assigned', 'Operations Admin', 'Assigned to Zainab Hussain'], [47, 'accepted', 'Zainab Hussain'], [30, 'on_way', 'Zainab Hussain'], [29, 'in_progress', 'Zainab Hussain', 'Safety checklist completed'], [26, 'completed', 'Zainab Hussain', 'Job report submitted']],
    report: { emp: 'e5', at: hoursAgo(26), work: 'Replaced faulty Profibus connector and updated HMI driver. Loaded and tested 12 recipes with the operator.', hours: 3, parts: 'Profibus connector x1', signedBy: 'Usman Tariq' },
    messages: [['Zainab Hussain', 'employee', 'Fault fixed, please confirm from your side.', 26]] },
  { id: 1001, clientId: 'c1', plantId: 'p1', serviceId: 'elec-motor', urgency: 'Urgent', description: '75 kW loom motor burnt. Needs rewinding and re-installation.', date: days(0), people: 1, status: 'in_progress', createdAt: hoursAgo(28),
    assigned: [{ emp: 'e2', accepted: true, at: hoursAgo(26) }], safety: hoursAgo(5),
    history: [[28, 'new', 'Usman Tariq'], [26, 'assigned', 'Operations Admin', 'Assigned to Kamran Shah'], [25, 'accepted', 'Kamran Shah'], [6, 'on_way', 'Kamran Shah'], [5, 'in_progress', 'Kamran Shah', 'Safety checklist completed']] },
  { id: 1002, clientId: 'c4', plantId: 'p6', serviceId: 'maint-pm', urgency: 'Normal', description: 'Monthly preventive maintenance visit under contract: mill drives and separators.', date: days(0), people: 2, status: 'in_progress', createdAt: hoursAgo(72),
    assigned: [{ emp: 'e22', accepted: true, at: hoursAgo(70) }, { emp: 'e12', accepted: true, at: hoursAgo(70) }], safety: hoursAgo(4),
    history: [[72, 'new', 'Contract schedule', 'Auto-created from AMC-17'], [70, 'assigned', 'Operations Admin', 'Assigned to Yasir Arafat, Tariq Mahmood'], [68, 'accepted', 'Yasir Arafat'], [4, 'in_progress', 'Yasir Arafat', 'Safety checklist completed']] },
  { id: 1005, clientId: 'c5', plantId: 'p7', serviceId: 'weld-weld', urgency: 'Normal', description: 'Repair cracked support frame of extruder #1 (carbon steel).', date: days(-1), people: 1, status: 'on_hold', createdAt: hoursAgo(60),
    assigned: [{ emp: 'e7', accepted: true, at: hoursAgo(55) }],
    history: [[60, 'new', 'Ayesha Siddiqui'], [55, 'assigned', 'Operations Admin', 'Assigned to Rashid Mehmood'], [54, 'accepted', 'Rashid Mehmood'], [30, 'in_progress', 'Rashid Mehmood'], [28, 'on_hold', 'Rashid Mehmood', 'Waiting for client to stop the extruder']] },
  { id: 1006, clientId: 'c3', plantId: 'p4', serviceId: 'hvac-cold', urgency: 'Normal', description: 'Install 2 new cold rooms (-18°C) for frozen products.', date: days(-6), people: 2, status: 'closed', createdAt: hoursAgo(240), rating: 4, ratingComment: 'Good work, finished one day late.',
    assigned: [{ emp: 'e9', accepted: true, at: hoursAgo(236) }],
    history: [[240, 'new', 'Sara Khan'], [236, 'assigned', 'Operations Admin', 'Assigned to Omer Farooq'], [230, 'accepted', 'Omer Farooq'], [200, 'in_progress', 'Omer Farooq'], [130, 'completed', 'Omer Farooq'], [120, 'closed', 'Sara Khan', 'Rated 4/5']],
    report: { emp: 'e9', at: hoursAgo(130), work: 'Installed and commissioned two cold rooms. Pull-down test to -18°C passed.', hours: 46, parts: 'Supplied by client', signedBy: 'Sara Khan' } },
  { id: 995, clientId: 'c1', plantId: 'p2', serviceId: 'elec-trafo', urgency: 'Normal', description: 'Annual transformer oil test and filtration, 1000 kVA.', date: days(-12), people: 1, status: 'closed', createdAt: hoursAgo(400), rating: 5, ratingComment: 'Very professional, clear report.',
    assigned: [{ emp: 'e1', accepted: true, at: hoursAgo(398) }],
    history: [[400, 'new', 'Usman Tariq'], [398, 'assigned', 'Operations Admin'], [397, 'accepted', 'Bilal Ahmed'], [300, 'in_progress', 'Bilal Ahmed'], [292, 'completed', 'Bilal Ahmed'], [280, 'closed', 'Usman Tariq', 'Rated 5/5']],
    report: { emp: 'e1', at: hoursAgo(292), work: 'Oil BDV test 62 kV after filtration. Silica gel replaced.', hours: 8, parts: 'Silica gel 2 kg', signedBy: 'Usman Tariq' } },
  { id: 998, clientId: 'c2', plantId: 'p3', serviceId: 'mech-rotating', urgency: 'Urgent', description: 'Cooling water pump overhaul.', date: days(-8), people: 1, status: 'closed', createdAt: hoursAgo(300), rating: 5,
    assigned: [{ emp: 'e3', accepted: true, at: hoursAgo(296) }],
    history: [[300, 'new', 'Hamza Qureshi'], [296, 'assigned', 'Operations Admin'], [295, 'accepted', 'Ali Raza'], [280, 'completed', 'Ali Raza'], [270, 'closed', 'Hamza Qureshi', 'Rated 5/5']],
    report: { emp: 'e3', at: hoursAgo(280), work: 'Replaced impeller wear ring and mechanical seal. Vibration within limits.', hours: 7, parts: 'Mechanical seal, wear ring', signedBy: 'Hamza Qureshi' } },
];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@desconservices.demo';
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) throw new Error('Set SEED_ADMIN_PASSWORD in .env.local first.');
  const employeePassword = process.env.SEED_EMPLOYEE_PASSWORD || 'Employee123';
  const employeeHash = await bcrypt.hash(employeePassword, 10);
  const clientPassword = process.env.SEED_CLIENT_PASSWORD || 'Client123';
  const clientHash = await bcrypt.hash(clientPassword, 10);

  console.log('Clearing tables…');
  await db.execute(sql`TRUNCATE sessions, notifications, contracts, attachments, reports, message_reads, messages, events, assignments, requests, services, categories, certificates, employees, plants, credential_claims, client_applications, clients, admins RESTART IDENTITY CASCADE`);

  await db.insert(s.admins).values({ name: 'Operations Admin', email, passwordHash: await bcrypt.hash(password, 10) });

  await db.insert(s.categories).values(SERVICE_CATALOG.map((c, i) => ({ id: c.id, name: c.name, icon: c.icon, color: c.color, sort: i })));
  await db.insert(s.services).values(SERVICE_CATALOG.flatMap(c => c.services.map((sv, i) => ({ id: sv.id, categoryId: c.id, name: sv.name, description: sv.desc, sort: i }))));

  await db.insert(s.clients).values(CLIENTS.map(c => ({ id: c.id, name: c.name, industry: c.industry, contactName: c.contact, contactRole: c.role, email: c.email, phone: c.phone, passwordHash: clientHash })));
  await db.insert(s.plants).values(CLIENTS.flatMap(c => c.plants.map(p => ({ ...p, clientId: c.id }))));

  await db.insert(s.employees).values(EMPLOYEE_ROWS.map(([id, name, trade, skills, city, status, rating, jobs], i) => ({
    id, name, trade, skills, city, status, rating, jobs,
    email: name.toLowerCase().replace(/\s+/g, '.') + '@desconservices.demo',
    passwordHash: employeeHash,
    phone: '+92 3' + String(10 + i).padStart(2, '0') + ' ' + String(1000000 + i * 7919).slice(0, 7),
    experience: 3 + (i * 7) % 15,
  })));
  await db.insert(s.certificates).values(EMPLOYEE_ROWS.flatMap(([id, , , , , , , , certs]) => certs.map(([name, d]) => ({ employeeId: id, name, expiresAt: days(d) }))));

  for (const r of REQUESTS) {
    await db.insert(s.requests).values({
      id: r.id, clientId: r.clientId, plantId: r.plantId, serviceId: r.serviceId ?? null, custom: !!r.custom, categoryId: r.categoryId ?? null, title: r.title ?? null,
      description: r.description, urgency: r.urgency, preferredDate: r.date, people: r.people, status: r.status, createdAt: r.createdAt,
      rating: r.rating ?? null, ratingComment: r.ratingComment ?? null, safetyAt: r.safety ?? null, safetyBy: r.safety ? 'Engineer on site' : null,
    });
    if (r.assigned?.length) await db.insert(s.assignments).values(r.assigned.map(a => ({ requestId: r.id, employeeId: a.emp, accepted: a.accepted, assignedAt: a.at })));
    await db.insert(s.events).values(r.history.map(([h, status, by, note]) => ({ requestId: r.id, status, by, note: note ?? '', at: hoursAgo(h) })));
    if (r.messages?.length) await db.insert(s.messages).values(r.messages.map(([fromName, role, text, h]) => ({ requestId: r.id, fromName, role, text, at: hoursAgo(h) })));
    if (r.attachments?.length) await db.insert(s.attachments).values(r.attachments.map(f => ({ requestId: r.id, kind: 'request', filename: f, mime: f.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg', size: 0, storedName: null, at: r.createdAt })));
    if (r.report) await db.insert(s.reports).values({ requestId: r.id, employeeId: r.report.emp, work: r.report.work, hours: r.report.hours, parts: r.report.parts, signedBy: r.report.signedBy, signature: null, at: r.report.at });
  }
  await db.execute(sql`SELECT setval(pg_get_serial_sequence('requests', 'id'), (SELECT MAX(id) FROM requests))`);

  await db.insert(s.contracts).values([
    { id: 'AMC-21', clientId: 'c1', plantId: 'p2', title: 'Electrical AMC — Lahore Dyeing Unit', startsAt: days(-120), endsAt: days(245), visitsDone: 4, visitsTotal: 12, nextVisit: days(9) },
    { id: 'AMC-22', clientId: 'c1', plantId: 'p1', title: 'Preventive maintenance — Faisalabad Weaving Unit', startsAt: days(-60), endsAt: days(305), visitsDone: 2, visitsTotal: 12, nextVisit: days(3) },
    { id: 'AMC-17', clientId: 'c4', plantId: 'p6', title: 'Mechanical & electrical AMC', startsAt: days(-200), endsAt: days(165), visitsDone: 7, visitsTotal: 12, nextVisit: days(26) },
    { id: 'AMC-19', clientId: 'c3', plantId: 'p4', title: 'HVAC & cold chain AMC', startsAt: days(-90), endsAt: days(275), visitsDone: 3, visitsTotal: 12, nextVisit: days(12) },
  ]);

  await db.insert(s.notifications).values([
    { to: 'admin', text: 'Emergency: GreenField Foods — compressor breakdown', link: '/admin/requests/1009', at: hoursAgo(1) },
    { to: 'admin', text: 'New custom request from Northstar Textiles', link: '/admin/requests/1008', at: hoursAgo(2) },
    { to: 'emp:e1', text: 'New job assigned: Panel installation at Lahore Dyeing Unit', link: '/employee/jobs/1004', at: hoursAgo(3) },
    { to: 'client:c1', text: 'FF-1003 completed — please confirm and rate', link: '/client/requests/1003', at: hoursAgo(26) },
  ]);

  console.log(`Done. Admin sign-in: ${email} (password from SEED_ADMIN_PASSWORD in .env.local)`);
  console.log(`Employee sign-in password (all demo accounts): ${employeePassword}`);
  console.log(`Client sign-in password (all demo accounts): ${clientPassword}`);
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
