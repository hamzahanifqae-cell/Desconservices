/* FactoryFix demo app — Client, Admin and Employee portals in one page.
   Data lives in the browser (localStorage), so a request made in one portal
   shows up in the others. "Reset demo data" restores the sample data. */

const LS_KEY = 'factoryfix-demo-v1';
const PORTAL = window.FF_PORTAL || '';          // '' = public website, else 'client' | 'admin' | 'employee'
const ROOT = PORTAL ? '../' : '';
const SESSION_KEY = 'factoryfix-session-' + PORTAL;
const HOME = { client: 'dashboard', admin: 'dashboard', employee: 'jobs' };
const portalUrl = role => `${ROOT}${role}/index.html`;
let state, session = null;
try { session = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { session = null; }
let charts = [];
const ui = { svcCat: 'all', svcQ: '', reqTab: 'all', adminTab: 'all', adminQ: '', wfQ: '', wfTrade: '', wfCity: '', wfStatus: '', assignSel: [] };

/* ---------------- storage ---------------- */
function load() {
  try { state = JSON.parse(localStorage.getItem(LS_KEY)); } catch (e) { state = null; }
  if (!state || state.v !== 3) { state = seedState(); save(); }
}
function save() {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
  if (PORTAL) { if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session)); else localStorage.removeItem(SESSION_KEY); }
}

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowIso = () => new Date().toISOString();
const fmtDate = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtDT = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' h ago';
  return Math.round(h / 24) + ' d ago';
}
const daysUntil = iso => Math.ceil((new Date(iso) - Date.now()) / 86400000);
const COLORS = ['#2563eb', '#f59e0b', '#0891b2', '#7c3aed', '#16a34a', '#db2777', '#ea580c', '#4f46e5'];
const initials = n => n.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
const avatar = (name, cls = '') => `<span class="avatar ${cls}" style="background:${COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]}">${initials(name)}</span>`;
const stars = r => `<span class="stars">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}</span>`;

function findSvc(id) {
  for (const c of state.catalog) { const s = c.services.find(x => x.id === id); if (s) return { s, c }; }
  return null;
}
const catById = id => state.catalog.find(c => c.id === id);
const empById = id => state.employees.find(e => e.id === id);
const clientById = id => state.clients.find(c => c.id === id);
const reqById = id => state.requests.find(r => r.id === id);
function plantOf(r) { return clientById(r.clientId).plants.find(p => p.id === r.plantId); }
function reqTitle(r) { return r.custom ? r.title : (findSvc(r.serviceId)?.s.name || 'Service'); }
function reqCat(r) { return r.custom ? catById(r.category) : findSvc(r.serviceId)?.c; }

const STATUS = {
  new: 'New', review: 'Under review', assigned: 'Assigned', accepted: 'Accepted', on_way: 'On the way',
  in_progress: 'In progress', on_hold: 'On hold', completed: 'Completed', closed: 'Closed', cancelled: 'Cancelled',
};
const STEPS = ['new', 'assigned', 'accepted', 'on_way', 'in_progress', 'completed', 'closed'];
const STEP_LABELS = ['Requested', 'Assigned', 'Accepted', 'On the way', 'Working', 'Done', 'Closed'];
const OPEN = ['new', 'review', 'assigned', 'accepted', 'on_way', 'in_progress', 'on_hold'];
const SLA_HOURS = { Emergency: 4, Urgent: 24, Normal: 72 };
const stBadge = s => `<span class="st st-${s}">${STATUS[s]}</span>`;
const urgBadge = u => `<span class="urg urg-${u}">${u === 'Emergency' ? '<i class="bi bi-exclamation-octagon-fill"></i> ' : u === 'Urgent' ? '<i class="bi bi-lightning-fill"></i> ' : ''}${u}</span>`;
function stepIndex(s) { if (s === 'review') return 0; if (s === 'on_hold') return 4; if (s === 'cancelled') return -1; return STEPS.indexOf(s); }
function progressPct(s) { const i = stepIndex(s); return i < 0 ? 0 : Math.round((i / (STEPS.length - 1)) * 100); }

function assignedAt(r) { return r.history.find(h => h.status === 'assigned')?.at; }
function slaInfo(r) {
  const target = SLA_HOURS[r.urgency];
  const at = assignedAt(r);
  if (r.status === 'cancelled') return '<span class="text-muted small">—</span>';
  if (at) {
    const took = (new Date(at) - new Date(r.createdAt)) / 3600000;
    return took <= target ? `<span class="chip good"><i class="bi bi-check2"></i>Met</span>` : `<span class="chip bad">Missed</span>`;
  }
  const left = target - (Date.now() - new Date(r.createdAt)) / 3600000;
  if (left < 0) return `<span class="chip bad"><i class="bi bi-alarm"></i>Overdue ${Math.ceil(-left)}h</span>`;
  return `<span class="chip ${left < target / 3 ? 'warn' : 'good'}"><i class="bi bi-alarm"></i>${left < 1 ? Math.round(left * 60) + 'm' : Math.floor(left) + 'h'} left</span>`;
}
function responseHours(r) { const at = assignedAt(r); return at ? (new Date(at) - new Date(r.createdAt)) / 3600000 : null; }
function avg(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0; }
function certState(e) {
  const d = Math.min(...e.certs.map(c => daysUntil(c.expires)));
  if (d < 0) return { cls: 'bad', text: 'Certificate expired' };
  if (d <= 30) return { cls: 'warn', text: `Expires in ${d}d` };
  return { cls: 'good', text: 'Valid' };
}
const EMP_STATUS = { available: ['Available', 'good'], on_job: ['On a job', 'warn'], leave: ['On leave', 'bad'] };

function me() {
  const s = session;
  if (!s) return null;
  if (s.role === 'admin') return { name: 'Operations Admin', sub: 'Owner · Super admin' };
  if (s.role === 'client') { const c = clientById(s.userId); return { name: c.contact, sub: `${c.role}, ${c.name}`, client: c }; }
  const e = empById(s.userId); return { name: e.name, sub: `${e.trade} · ${e.city}`, emp: e };
}
function myKey() { const s = session; return s.role === 'admin' ? 'admin' : s.role === 'client' ? 'client:' + s.userId : 'emp:' + s.userId; }
function notify(to, text, link) { state.notifications.unshift({ to, text, link, at: nowIso(), read: false }); }
function setStatus(r, status, note) {
  r.status = status;
  r.history.push({ at: nowIso(), status, by: me().name, note: note || '' });
}

/* ---------------- toast & modal ---------------- */
function toast(text, icon = 'bi-check-circle-fill') {
  const t = document.createElement('div');
  t.className = 'ff-toast';
  t.innerHTML = `<i class="bi ${icon}"></i><div>${text}</div>`;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
let modalOnShow = null;
function openModal(title, html, { size = '', onShow } = {}) {
  const dlg = $('#ffModal .modal-dialog');
  dlg.className = 'modal-dialog modal-dialog-centered modal-dialog-scrollable ' + size;
  $('#ffModalContent').innerHTML = `<div class="modal-header"><h5 class="modal-title fw-bold">${title}</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>${html}`;
  modalOnShow = onShow || null;
  const el = $('#ffModal');
  if (el.classList.contains('show')) { if (modalOnShow) modalOnShow(); }
  else bootstrap.Modal.getOrCreateInstance(el).show();
}
document.getElementById('ffModal').addEventListener('shown.bs.modal', () => { if (modalOnShow) modalOnShow(); });
function closeModal() { bootstrap.Modal.getOrCreateInstance('#ffModal').hide(); }

/* ---------------- router ---------------- */
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
function route() {
  charts.forEach(c => c.destroy()); charts = [];
  if ($('#ffModal').classList.contains('show')) closeModal();
  const [b, c] = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  if (!PORTAL) return render(b === 'login' ? viewLogin() : viewLanding());
  if (!session || session.role !== PORTAL) return render(viewPortalLogin(PORTAL));
  if (b === 'login') return go('#/' + HOME[PORTAL]);
  if (PORTAL === 'client') {
    const v = { dashboard: viewClientDashboard, services: viewClientServices, requests: viewClientRequests, request: () => viewRequestDetail(c), contracts: viewClientContracts }[b] || viewClientDashboard;
    return render(shell(b === 'request' ? 'requests' : (b || 'dashboard'), v()));
  }
  if (PORTAL === 'admin') {
    const v = { dashboard: viewAdminDashboard, requests: viewAdminRequests, request: () => viewRequestDetail(c), workforce: viewWorkforce, clients: viewClients, services: viewAdminServices, reports: viewReports }[b] || viewAdminDashboard;
    render(shell(b === 'request' ? 'requests' : (b || 'dashboard'), v()));
    if (!b || b === 'dashboard') drawAdminDashboardCharts();
    if (b === 'reports') drawReportCharts();
    return;
  }
  const v = { jobs: viewEmpJobs, job: () => viewEmpJob(c), history: viewEmpHistory, profile: viewEmpProfile }[b] || viewEmpJobs;
  return render(shell(b === 'job' ? 'jobs' : (b || 'jobs'), v()));
}
function render(html) { $('#app').innerHTML = html; }

/* ---------------- landing ---------------- */
function viewLanding() {
  const cats = state.catalog;
  const total = cats.reduce((a, c) => a + c.services.length, 0);
  return `
  <nav class="navbar navbar-expand-lg lp-nav fixed-top py-3"><div class="container">
    <a class="brand" href="#/"><span class="brand-mark"><i class="bi bi-wrench-adjustable"></i></span><span>Factory<b>Fix</b></span></a>
    <div class="d-none d-lg-flex gap-4 ms-auto me-4"><a class="nav-link" href="#services-sec" data-action="scroll" data-target="services-sec">Services</a><a class="nav-link" href="#how-sec" data-action="scroll" data-target="how-sec">How it works</a><a class="nav-link" href="#why-sec" data-action="scroll" data-target="why-sec">Why FactoryFix</a><a class="nav-link" href="#industries-sec" data-action="scroll" data-target="industries-sec">Industries</a><a class="nav-link" href="#contact-sec" data-action="scroll" data-target="contact-sec">Contact</a></div>
    <a href="#contact-sec" data-action="scroll" data-target="contact-sec" class="btn btn-primary px-4"><i class="bi bi-chat-dots"></i> Get a quote</a>
  </div></nav>
  <header class="lp-hero"><div class="container"><div class="row align-items-center g-5">
    <div class="col-lg-6">
      <span class="pill"><i class="bi bi-shield-check"></i> Trusted industrial workforce partner</span>
      <h1 class="mt-3 mb-3">Skilled engineers for every plant, <span class="text-orange">on demand.</span></h1>
      <p class="lead mb-4">Request electrical, mechanical, instrumentation, welding and maintenance experts in a few clicks. Track every job live, from request to sign-off.</p>
      <div class="d-flex gap-3 flex-wrap"><a href="#contact-sec" data-action="scroll" data-target="contact-sec" class="btn btn-primary btn-lg px-4">Get a free quote <i class="bi bi-arrow-right"></i></a><a href="#services-sec" data-action="scroll" data-target="services-sec" class="btn btn-outline-light btn-lg px-4">View services</a></div>
    </div>
    <div class="col-lg-6 d-none d-lg-block"><div class="hero-stack">
      <div class="hero-card">
        <div class="d-flex justify-content-between align-items-center mb-2"><b>FF-1009 · Breakdown repair</b>${urgBadge('Emergency')}</div>
        <div class="small text-muted mb-3">GreenField Foods · Karachi Processing Plant</div>
        <div class="stepper">${STEP_LABELS.slice(0, 5).map((l, i) => `<div class="s ${i < 3 ? 'done' : i === 3 ? 'now' : ''}"><div class="b">${i < 3 ? '<i class="bi bi-check"></i>' : i + 1}</div>${l}</div>`).join('')}</div>
        <div class="d-flex align-items-center gap-2 mt-3 p-2 rounded" style="background:#f5f6f8">${avatar('Fahad Iqbal')}<div class="small"><b>Fahad Iqbal</b> · Fitter / Millwright<br><span class="text-muted">On the way · ETA 25 min</span></div></div>
      </div>
      <div class="hero-card float"><div class="small text-muted">Response time this month</div><div class="fs-3 fw-bold">2.4 h <span class="fs-6 text-success"><i class="bi bi-arrow-down"></i> 38%</span></div><div class="small text-muted">sample figure</div></div>
    </div></div>
  </div></div></header>
  <section class="lp-stats py-4"><div class="container"><div class="row text-center g-3">
    <div class="col-6 col-md-3"><div class="num">${total}+</div><div class="text-muted">Industrial services</div></div>
    <div class="col-6 col-md-3"><div class="num">${cats.length}</div><div class="text-muted">Trade categories</div></div>
    <div class="col-6 col-md-3"><div class="num">1,000s</div><div class="text-muted">Engineers & technicians</div></div>
    <div class="col-6 col-md-3"><div class="num">4 h</div><div class="text-muted">Emergency response target</div></div>
  </div></div></section>
  <section class="lp-section" id="services-sec"><div class="container">
    <div class="text-center mb-5"><div class="eyebrow">Services</div><h2>Everything your plant needs, one platform</h2><p class="text-muted">Pick a service, or describe a job we have not listed and our team will plan it.</p></div>
    <div class="row g-3">${cats.map(c => `<div class="col-sm-6 col-lg-4 col-xl-3"><div class="cat-tile"><div class="cat-icon mb-3" style="background:${c.color}1a;color:${c.color}"><i class="bi ${c.icon}"></i></div><h6 class="fw-bold">${c.name}</h6><div class="small text-muted">${c.services.slice(0, 3).map(s => esc(s.name)).join(' · ')}${c.services.length > 3 ? ` +${c.services.length - 3} more` : ''}</div></div></div>`).join('')}
      <div class="col-sm-6 col-lg-4 col-xl-3"><div class="cat-tile" style="border:2px dashed #f9a873;background:var(--ff-orange-soft)"><div class="cat-icon mb-3" style="background:#fff;color:var(--ff-orange)"><i class="bi bi-chat-square-text"></i></div><h6 class="fw-bold">Something else?</h6><div class="small text-muted">Describe any job in your own words. We assign the right expert.</div></div></div>
    </div>
  </div></section>
  <section class="lp-section bg-white" id="how-sec"><div class="container">
    <div class="text-center mb-5"><div class="eyebrow">How it works</div><h2>From breakdown to sign-off in four steps</h2></div>
    <div class="row g-4">${[
      ['Request', 'Pick a service or describe the problem. Add photos and urgency.', 'bi-ui-checks'],
      ['Smart assignment', 'We match the right certified expert by skill, city and availability.', 'bi-person-check'],
      ['Live tracking', 'See who is coming, when they arrive and what they are doing.', 'bi-geo-alt'],
      ['Report & sign-off', 'Digital job report with photos and your signature. Rate the work.', 'bi-file-earmark-check'],
    ].map(([t, d, i], n) => `<div class="col-md-6 col-lg-3"><div class="step-num mb-3">${n + 1}</div><h5 class="fw-bold"><i class="bi ${i} text-orange me-1"></i>${t}</h5><p class="text-muted">${d}</p></div>`).join('')}</div>
  </div></section>
  <section class="lp-section" id="why-sec"><div class="container">
    <div class="text-center mb-5"><div class="eyebrow">Why FactoryFix</div><h2>Built for plants that cannot afford downtime</h2></div>
    <div class="row g-4">${[
      ['bi-alarm', 'Guaranteed response times', 'Every request has a response clock: 4 h emergency, 24 h urgent, 72 h normal.'],
      ['bi-patch-check', 'Certified people only', 'Certificates are tracked. Experts with expired safety certificates are not sent.'],
      ['bi-cone-striped', 'Safety first', 'A safety checklist (PPE, permit, lockout) is completed before every job starts.'],
      ['bi-calendar2-check', 'Maintenance contracts', 'Preventive visits are scheduled automatically under your AMC.'],
      ['bi-chat-dots', 'One place for everything', 'Chat, photos, reports and history for every job, no lost WhatsApp messages.'],
      ['bi-graph-up-arrow', 'Plant insights', 'See response times, repeat faults and spend across all your plants.'],
    ].map(([i, t, d]) => `<div class="col-md-6 col-lg-4"><div class="feature"><i class="bi ${i}"></i><div><h6 class="fw-bold">${t}</h6><p class="text-muted mb-0">${d}</p></div></div></div>`).join('')}</div>
    <div class="lp-cta mt-5 d-md-flex align-items-center justify-content-between"><div><h3 class="fw-bold">Machine down right now?</h3><p class="mb-md-0 text-white-50">Tell us what happened. Emergency requests are answered within 4 hours, day or night.</p></div><a href="#contact-sec" data-action="scroll" data-target="contact-sec" class="btn btn-primary btn-lg px-4">Report a breakdown</a></div>
  </div></section>
  <section class="lp-section bg-white" id="industries-sec"><div class="container">
    <div class="text-center mb-5"><div class="eyebrow">Industries</div><h2>Trusted across heavy and process industries</h2><p class="text-muted">Our engineers know the machines and safety rules of each sector.</p></div>
    <div class="row g-3">${[
      ['bi-grid-3x3', 'Textile', 'Looms, stenters, dyeing machines, boilers'],
      ['bi-hammer', 'Steel', 'Rolling mills, furnaces, cranes, gearboxes'],
      ['bi-cup-hot', 'Food & beverage', 'Packing lines, cold rooms, compressors'],
      ['bi-bricks', 'Cement', 'Kilns, mills, separators, conveyors'],
      ['bi-droplet', 'Plastics & chemicals', 'Extruders, reactors, process piping'],
      ['bi-lightning-charge', 'Power & energy', 'Transformers, switchgear, generators'],
      ['bi-capsule', 'Pharmaceutical', 'Clean-room HVAC, calibration, utilities'],
      ['bi-flower1', 'Fertilizer', 'Pumps, valves, instrumentation, shutdowns'],
    ].map(([i, t, d]) => `<div class="col-6 col-lg-3"><div class="cat-tile text-center"><div class="cat-icon mx-auto mb-3" style="background:var(--ff-orange-soft);color:var(--ff-orange)"><i class="bi ${i}"></i></div><h6 class="fw-bold mb-1">${t}</h6><div class="small text-muted">${d}</div></div></div>`).join('')}</div>
  </div></section>
  <section class="lp-section" id="contact-sec"><div class="container"><div class="row g-5 align-items-start">
    <div class="col-lg-5"><div class="eyebrow">Contact</div><h2>Tell us what your plant needs</h2><p class="text-muted mb-4">Send your request and our team will reply with the right people, a plan and a quote.</p>
      ${[['bi-alarm', 'Emergency breakdowns', 'Response within 4 hours, 24/7'], ['bi-clock', 'Quotes', 'Reply within 1 working day'], ['bi-geo-alt', 'Cities we cover', 'Lahore, Karachi, Faisalabad, Multan, Islamabad'], ['bi-patch-check', 'Certified teams', 'Every engineer has valid safety certificates']].map(([i, t, d]) => `<div class="feature mb-3"><i class="bi ${i}"></i><div><h6 class="fw-bold mb-0">${t}</h6><div class="text-muted small">${d}</div></div></div>`).join('')}</div>
    <div class="col-lg-7"><div class="card border-0 shadow-sm"><div class="card-body p-4" id="enquiryBox">
      <form data-form="enquiry"><div class="row g-3">
        <div class="col-md-6"><label class="form-label fw-semibold">Your name</label><input class="form-control" name="name" required></div>
        <div class="col-md-6"><label class="form-label fw-semibold">Company</label><input class="form-control" name="company" required></div>
        <div class="col-md-6"><label class="form-label fw-semibold">Phone</label><input class="form-control" name="phone" type="tel" required></div>
        <div class="col-md-6"><label class="form-label fw-semibold">Email</label><input class="form-control" name="email" type="email"></div>
        <div class="col-md-6"><label class="form-label fw-semibold">Service needed</label><select class="form-select" name="service">${cats.map(c => `<option>${c.name}</option>`).join('')}<option>Not sure / other</option></select></div>
        <div class="col-md-6"><label class="form-label fw-semibold">City</label><select class="form-select" name="city">${['Lahore', 'Karachi', 'Faisalabad', 'Multan', 'Islamabad', 'Other'].map(c => `<option>${c}</option>`).join('')}</select></div>
        <div class="col-12"><label class="form-label fw-semibold">How urgent?</label><div class="d-flex gap-3 flex-wrap">${['Normal', 'Urgent', 'Emergency'].map((u, i) => `<div class="form-check"><input class="form-check-input" type="radio" name="urgency" id="eq${u}" value="${u}" ${i === 0 ? 'checked' : ''}><label class="form-check-label" for="eq${u}">${u}</label></div>`).join('')}</div></div>
        <div class="col-12"><label class="form-label fw-semibold">What do you need?</label><textarea class="form-control" name="message" rows="3" required placeholder="Machine, problem, number of people, dates"></textarea></div>
        <div class="col-12"><button class="btn btn-primary btn-lg px-4">Send request</button></div>
      </div></form>
    </div></div></div>
  </div></div></section>
  <footer class="lp-footer pt-5 pb-4"><div class="container"><div class="row g-4 mb-4">
    <div class="col-md-5"><a class="brand mb-2" href="#/"><span class="brand-mark"><i class="bi bi-wrench-adjustable"></i></span><span>Factory<b>Fix</b></span></a><p class="small mt-2">Skilled engineers, technicians and maintenance teams for manufacturing plants, on demand.</p></div>
    <div class="col-6 col-md-3"><div class="text-white fw-semibold mb-2">Company</div><div class="small d-grid gap-1"><a href="#services-sec" data-action="scroll" data-target="services-sec" class="text-reset">Services</a><a href="#how-sec" data-action="scroll" data-target="how-sec" class="text-reset">How it works</a><a href="#industries-sec" data-action="scroll" data-target="industries-sec" class="text-reset">Industries</a><a href="#contact-sec" data-action="scroll" data-target="contact-sec" class="text-reset">Contact</a></div></div>
    <div class="col-6 col-md-4"><div class="text-white fw-semibold mb-2">Top services</div><div class="small d-grid gap-1"><span>Breakdown repair</span><span>Annual maintenance contracts</span><span>PLC &amp; SCADA programming</span><span>Plant shutdowns</span></div></div>
  </div><div class="d-flex justify-content-between flex-wrap gap-2 small border-top border-secondary pt-3"><span>© ${new Date().getFullYear()} FactoryFix. Demo version.</span><span>All companies and people shown are sample data.</span></div></div></footer>`;
}

/* ---------------- login ---------------- */
const PORTALS = {
  client: { title: 'Client portal', icon: 'bi-buildings', color: '#2563eb', text: 'For factories: browse services, request work, track jobs, sign off and rate.', lead: 'Sign in to request services and track your jobs.' },
  admin: { title: 'Admin portal', icon: 'bi-speedometer2', color: 'var(--ff-orange)', text: 'For our office: see every request, assign the right people, manage the workforce and reports.', lead: 'Sign in to manage requests, workforce and reports.' },
  employee: { title: 'Employee portal', icon: 'bi-person-gear', color: '#059669', text: 'For engineers and technicians: accept jobs, update progress, safety checklist, job report with client signature.', lead: 'Sign in to see your jobs for today.' },
};
function viewLogin() {
  return `<div class="login-wrap"><div class="container">
    <div class="text-center text-white mb-5"><a class="brand justify-content-center mb-3" href="#/"><span class="brand-mark"><i class="bi bi-wrench-adjustable"></i></span><span>Factory<b>Fix</b></span></a><h2 class="fw-bold">Choose your portal</h2><p class="text-white-50">Each portal has its own sign-in page.</p></div>
    <div class="row g-4 justify-content-center">${['client', 'admin', 'employee'].map(k => { const p = PORTALS[k]; return `
      <div class="col-md-6 col-lg-4"><div class="role-card"><div class="role-icon mb-3" style="background:${p.color}"><i class="bi ${p.icon}"></i></div><h4 class="fw-bold">${p.title}</h4><p class="text-muted">${p.text}</p>
        <a href="${portalUrl(k)}" class="btn btn-primary w-100 mt-auto">Sign in to ${p.title.toLowerCase()}</a></div></div>`; }).join('')}
    </div>
    <p class="text-center mt-4"><a href="#/" class="text-white-50"><i class="bi bi-arrow-left"></i> Back to website</a></p>
  </div></div>`;
}
const AUTH_POINTS = {
  client: [['bi-lightning-charge', 'Request in a minute', 'Pick a service or describe the job, add photos.'], ['bi-geo-alt', 'Track every job live', 'See who is coming and each step of the work.'], ['bi-file-earmark-check', 'Signed digital reports', 'Photos, parts, hours and sign-off on every job.']],
  admin: [['bi-inbox', 'Every request in one inbox', 'Emergency, custom and contract work with response clocks.'], ['bi-stars', 'Smart assignment', 'Best-fit people by skill, city, availability and certificates.'], ['bi-graph-up-arrow', 'Reports that matter', 'Response times, ratings and workload at a glance.']],
  employee: [['bi-briefcase', 'Your jobs for today', 'New assignments, site address and client contact.'], ['bi-cone-striped', 'Safety first', 'Checklist before every job starts.'], ['bi-pen', 'Paperless reports', 'Photos, hours, parts and the client signature.']],
};
function viewPortalLogin(role) {
  const p = PORTALS[role];
  if (!p) return viewLogin();
  const needsPw = role === 'admin';
  const demo = role === 'client' ? state.clients.map(c => [c.email, `${c.contact} · ${c.name}`]) : role === 'employee' ? state.employees.slice(0, 8).map(e => [e.email, `${e.name} · ${e.trade}`]) : [];
  return `<div class="auth">
    <aside class="auth-side">
      <a class="brand" href="${ROOT}index.html"><span class="brand-mark"><i class="bi bi-wrench-adjustable"></i></span><span>Factory<b>Fix</b></span></a>
      <div class="my-auto py-5"><div class="small text-uppercase fw-bold mb-3" style="letter-spacing:.14em;color:var(--ff-accent)">${p.title}</div>
        <h1 class="mb-4">${{ client: 'Skilled engineers for your plant, on demand.', admin: 'Run every job from one control room.', employee: 'Everything you need on site, in one place.' }[role]}</h1>
        ${AUTH_POINTS[role].map(([i, t, d]) => `<div class="auth-point"><i class="bi ${i}"></i><div><b>${t}</b><span class="small">${d}</span></div></div>`).join('')}</div>
      <div class="small" style="color:#64748b">© ${new Date().getFullYear()} FactoryFix · Demo version</div>
    </aside>
    <main class="auth-main"><div class="auth-box">
      <a class="brand d-lg-none mb-4" href="${ROOT}index.html" style="color:var(--ff-ink)"><span class="brand-mark"><i class="bi bi-wrench-adjustable"></i></span><span>Factory<b>Fix</b></span></a>
      <span class="auth-badge"><i class="bi ${p.icon}"></i> ${p.title}</span>
      <h2 class="fw-bold mt-3 mb-1">Welcome back</h2><p class="text-muted mb-4">${p.lead}</p>
      <form data-form="login" novalidate><input type="hidden" name="role" value="${role}">
        <div class="mb-3"><label class="form-label fw-semibold" for="loginEmail">Email address</label><input type="email" class="form-control form-control-lg" id="loginEmail" name="email" placeholder="you@company.com" autocomplete="username" required></div>
        ${needsPw ? `<div class="mb-2"><label class="form-label fw-semibold" for="loginPw">Password</label><div class="input-group"><input type="password" class="form-control form-control-lg" id="loginPw" name="password" autocomplete="current-password" required style="border-top-right-radius:0;border-bottom-right-radius:0"><button type="button" class="btn btn-outline-secondary" data-action="toggle-pw" title="Show password"><i class="bi bi-eye"></i></button></div></div>
          <div class="d-flex justify-content-between align-items-center mb-3"><div class="form-check"><input class="form-check-input" type="checkbox" id="remember" checked><label class="form-check-label small" for="remember">Keep me signed in</label></div><a href="#" class="small fw-semibold" data-action="demo-only" data-msg="In the full version a reset link is sent to your email.">Forgot password?</a></div>` : ''}
        <div class="alert alert-danger py-2 small d-none" id="loginError"></div>
        <button class="btn btn-primary btn-lg w-100 mt-2">Sign in <i class="bi bi-arrow-right"></i></button>
      </form>
      ${demo.length ? `<div class="mt-4"><div class="small text-muted mb-2"><i class="bi bi-info-circle"></i> Demo accounts — click one to fill the email</div><div class="list-group demo-list small" style="max-height:200px;overflow:auto">${demo.map(([em, label]) => `<a href="#" class="list-group-item list-group-item-action" data-action="fill-email" data-email="${esc(em)}"><b class="text-dark">${esc(label)}</b><div class="text-muted">${esc(em)}</div></a>`).join('')}</div></div>` : ''}
      <div class="text-center mt-4 small text-muted"><a href="${ROOT}index.html">Back to website</a></div>
    </div></main>
  </div>`;
}
/* ---------------- shells ---------------- */
const NAV = {
  client: [['dashboard', 'Dashboard', 'bi-grid-1x2'], ['services', 'Request a service', 'bi-plus-square'], ['requests', 'My requests', 'bi-card-checklist'], ['contracts', 'Maintenance contracts', 'bi-calendar2-check']],
  admin: [['dashboard', 'Dashboard', 'bi-speedometer2'], ['requests', 'Requests', 'bi-inbox'], ['workforce', 'Workforce', 'bi-people'], ['clients', 'Clients', 'bi-buildings'], ['services', 'Service catalog', 'bi-grid-3x3-gap'], ['reports', 'Reports', 'bi-bar-chart-line']],
  employee: [['jobs', 'My jobs', 'bi-briefcase'], ['history', 'Job history', 'bi-clock-history'], ['profile', 'My profile', 'bi-person-badge']],
};
const TITLES = { dashboard: 'Dashboard', services: 'Services', requests: 'Requests', contracts: 'Maintenance contracts', workforce: 'Workforce', clients: 'Clients', reports: 'Reports', jobs: 'My jobs', history: 'Job history', profile: 'My profile' };
function navBadge(role, id) {
  if (role === 'admin' && id === 'requests') { const n = state.requests.filter(r => ['new', 'review'].includes(r.status)).length; return n ? `<span class="badge rounded-pill bg-danger">${n}</span>` : ''; }
  if (role === 'client' && id === 'requests') { const n = state.requests.filter(r => r.clientId === session.userId && r.status === 'completed').length; return n ? `<span class="badge rounded-pill bg-warning text-dark">${n}</span>` : ''; }
  return '';
}
function bell() {
  const mine = state.notifications.filter(n => n.to === myKey());
  const unread = mine.filter(n => !n.read).length;
  return `<div class="dropdown"><button class="icon-btn" data-bs-toggle="dropdown" title="Notifications"><i class="bi bi-bell"></i>${unread ? `<span class="dot">${unread}</span>` : ''}</button>
    <div class="dropdown-menu dropdown-menu-end notif-menu p-0"><div class="d-flex justify-content-between align-items-center px-3 py-2 border-bottom"><b>Notifications</b>${unread ? '<a href="#" class="small" data-action="read-all">Mark all read</a>' : ''}</div>
    ${mine.length ? mine.slice(0, 12).map((n, i) => `<a class="dropdown-item py-2 border-bottom ${n.read ? '' : 'unread'}" href="${n.link}" data-action="notif" data-i="${state.notifications.indexOf(n)}">${esc(n.text)}<div class="text-muted small">${ago(n.at)}</div></a>`).join('') : '<div class="p-3 text-muted small">No notifications yet.</div>'}</div></div>`;
}
function shell(active, content) {
  const r = session.role, u = me();
  return `<aside class="ff-sidebar" id="sidebar">
      <div class="ff-brand"><a class="brand" href="#/${r === 'employee' ? 'jobs' : 'dashboard'}"><span class="brand-mark"><i class="bi bi-wrench-adjustable"></i></span><span>Factory<b>Fix</b></span></a></div>
      <div class="portal-tag">${{ admin: 'Admin portal', client: 'Client portal', employee: 'Employee portal' }[r]}</div>
      <nav>${NAV[r].map(([id, label, icon]) => `<a href="#/${id}" class="${active === id ? 'active' : ''}"><i class="bi ${icon}"></i>${label}${navBadge(r, id)}</a>`).join('')}</nav>
      <div class="ff-sidebar-foot">
        <div class="ff-sidebar-user">${avatar(u.name)}<div class="who flex-grow-1"><b>${esc(u.name)}</b><span>${esc(u.sub)}</span></div><a href="#" class="text-muted" data-action="logout" title="Sign out"><i class="bi bi-box-arrow-right"></i></a></div>
        <div class="small text-muted mt-2 px-1">Demo data · <a href="#" data-action="reset">Reset</a></div>
      </div>
    </aside>
    <div class="ff-main">
      <header class="ff-topbar">
        <button class="icon-btn d-lg-none" data-action="toggle-sidebar"><i class="bi bi-list"></i></button>
        <h1>${TITLES[active] || 'Dashboard'}</h1>
        <form class="ff-search d-none d-xl-flex" data-form="quick-search"><i class="bi bi-search"></i><input name="q" placeholder="Find a request by ID, e.g. FF-1004" autocomplete="off"></form>
        <div class="ms-auto d-flex align-items-center gap-2">
          ${r === 'client' ? '<button class="btn btn-danger btn-sm d-none d-md-inline-block" data-action="emergency"><i class="bi bi-exclamation-octagon"></i> Emergency breakdown</button>' : ''}
          ${r === 'employee' ? `<button class="btn btn-sm ${{ available: 'btn-success', on_job: 'btn-warning', leave: 'btn-danger' }[u.emp.status]}" data-action="emp-avail" title="Change availability"><i class="bi bi-circle-fill small"></i> ${EMP_STATUS[u.emp.status][0]}</button>` : ''}
          ${bell()}
          <div class="dropdown"><a href="#" class="d-flex align-items-center gap-2 text-decoration-none text-dark ms-2" data-bs-toggle="dropdown">${avatar(u.name)}<div class="d-none d-md-block lh-sm"><div class="fw-semibold">${esc(u.name)}</div><div class="small text-muted">${esc(u.sub)}</div></div></a>
            <ul class="dropdown-menu dropdown-menu-end"><li><a class="dropdown-item" href="#" data-action="logout" data-to="portal"><i class="bi bi-box-arrow-right me-2"></i>Sign out</a></li><li><a class="dropdown-item" href="${ROOT}index.html#/login"><i class="bi bi-arrow-left-right me-2"></i>Switch portal</a></li><li><a class="dropdown-item" href="#" data-action="reset"><i class="bi bi-arrow-counterclockwise me-2"></i>Reset demo data</a></li></ul></div>
        </div>
      </header>
      <div class="demo-strip"><i class="bi bi-info-circle"></i> Demo with sample data — open the other portals in new tabs to see changes appear live.</div>
      <main class="ff-content">${content}</main>
    </div>`;
}

/* ---------------- shared bits ---------------- */
function kpi(label, value, icon, color, sub = '') {
  return `<div class="card kpi h-100"><div class="d-flex justify-content-between"><div><div class="label">${label}</div><div class="value">${value}</div>${sub ? `<div class="small text-muted">${sub}</div>` : ''}</div><div class="kpi-icon" style="background:${color}1a;color:${color}"><i class="bi ${icon}"></i></div></div></div>`;
}
function stepper(status) {
  const idx = stepIndex(status);
  if (status === 'cancelled') return `<div class="alert alert-danger py-2 mb-0">This request was cancelled.</div>`;
  return `<div class="stepper">${STEP_LABELS.map((l, i) => `<div class="s ${i < idx || status === 'closed' ? 'done' : i === idx ? 'now' : ''}"><div class="b">${i < idx || status === 'closed' ? '<i class="bi bi-check"></i>' : i + 1}</div>${l}</div>`).join('')}</div>
    ${status === 'on_hold' ? '<div class="alert alert-warning py-2 mt-3 mb-0 small"><i class="bi bi-pause-circle"></i> Job is on hold. See the activity log for the reason.</div>' : ''}`;
}
function teamCards(r) {
  if (!r.assigned.length) return '<div class="text-muted small">Not assigned yet.</div>';
  return r.assigned.map(id => { const e = empById(id); const c = certState(e);
    return `<div class="d-flex gap-2 align-items-center mb-3">${avatar(e.name)}<div class="flex-grow-1 lh-sm"><div class="fw-semibold">${esc(e.name)}</div><div class="small text-muted">${esc(e.trade)} · ${e.experience} yrs</div><div class="small">${stars(e.rating)} <span class="text-muted">${e.rating.toFixed(1)} · ${e.jobs} jobs</span></div></div>
      <div class="text-end"><span class="chip ${c.cls}"><i class="bi bi-patch-check"></i>${c.cls === 'good' ? 'Certified' : c.text}</span>${r.status === 'on_way' ? '<div class="small text-info mt-1"><i class="bi bi-truck"></i> ETA 35 min</div>' : ''}</div></div>`; }).join('');
}

/* ---------------- CLIENT views ---------------- */
function myRequests() { return state.requests.filter(r => r.clientId === session.userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
function viewClientDashboard() {
  const u = me(), mine = myRequests();
  const active = mine.filter(r => OPEN.includes(r.status));
  const awaiting = mine.filter(r => r.status === 'completed');
  const resp = mine.map(responseHours).filter(x => x !== null);
  const contracts = state.contracts.filter(c => c.clientId === u.client.id);
  return `<div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2"><div><h4 class="fw-bold mb-0">Welcome back, ${esc(u.name.split(' ')[0])}</h4><div class="text-muted">${esc(u.client.name)} · ${u.client.plants.length} plants</div></div>
      <div class="d-flex gap-2"><button class="btn btn-outline-primary" data-action="custom-request"><i class="bi bi-chat-square-text"></i> Describe a custom need</button><a href="#/services" class="btn btn-primary"><i class="bi bi-plus-lg"></i> Request a service</a></div></div>
    <div class="row g-3 mb-4">
      <div class="col-6 col-xl-3">${kpi('Active requests', active.length, 'bi-activity', '#2563eb')}</div>
      <div class="col-6 col-xl-3">${kpi('Waiting for your sign-off', awaiting.length, 'bi-pen', '#f59e0b')}</div>
      <div class="col-6 col-xl-3">${kpi('Jobs closed', mine.filter(r => r.status === 'closed').length, 'bi-check2-circle', '#16a34a')}</div>
      <div class="col-6 col-xl-3">${kpi('Avg. time to assign', resp.length ? avg(resp).toFixed(1) + ' h' : '—', 'bi-stopwatch', '#7c3aed')}</div>
    </div>
    <div class="card emergency-card mb-4"><div class="card-body d-md-flex align-items-center justify-content-between gap-3"><div class="d-flex gap-3 align-items-center"><i class="bi bi-exclamation-octagon fs-1"></i><div><h5 class="fw-bold mb-1">Machine down? Get an engineer fast.</h5><div class="opacity-75">Emergency breakdown requests are assigned within 4 hours, day or night.</div></div></div><button class="btn btn-light fw-bold mt-3 mt-md-0" data-action="emergency">Report a breakdown</button></div></div>
    <div class="row g-3">
      <div class="col-xl-8"><div class="card h-100"><div class="card-header d-flex justify-content-between">Active jobs <a href="#/requests" class="small">View all</a></div><div class="card-body">
        ${awaiting.map(r => `<div class="alert alert-warning d-flex justify-content-between align-items-center"><div><b>${r.id} · ${esc(reqTitle(r))}</b> is done. Please confirm and rate the work.</div><a href="#/request/${r.id}" class="btn btn-sm btn-warning">Review</a></div>`).join('')}
        ${active.length ? active.map(r => `<a href="#/request/${r.id}" class="d-block text-decoration-none text-dark border rounded-3 p-3 mb-2"><div class="d-flex justify-content-between flex-wrap gap-2"><div><b>${esc(reqTitle(r))}</b> <span class="text-muted small">${r.id}</span><div class="small text-muted">${esc(plantOf(r).name)} · ${urgBadge(r.urgency)}</div></div><div class="text-end">${stBadge(r.status)}<div class="small text-muted mt-1">${r.assigned.map(id => esc(empById(id).name)).join(', ') || 'Finding the right expert'}</div></div></div><div class="mini-progress mt-2"><div style="width:${progressPct(r.status)}%"></div></div></a>`).join('') : '<div class="text-muted">No active jobs right now.</div>'}
      </div></div></div>
      <div class="col-xl-4"><div class="card h-100"><div class="card-header d-flex justify-content-between">Upcoming contract visits <a href="#/contracts" class="small">All contracts</a></div><div class="card-body">
        ${contracts.map(c => `<div class="d-flex gap-3 mb-3"><div class="text-center rounded-3 p-2" style="background:var(--ff-orange-soft);min-width:56px"><div class="fw-bold text-orange fs-5">${new Date(c.nextVisit).getDate()}</div><div class="small">${new Date(c.nextVisit).toLocaleString('en', { month: 'short' })}</div></div><div><div class="fw-semibold">${esc(c.title)}</div><div class="small text-muted">Visit ${c.visitsDone + 1} of ${c.visitsTotal} · in ${daysUntil(c.nextVisit)} days</div></div></div>`).join('') || '<div class="text-muted small">No contracts yet.</div>'}
        <hr><div class="small text-muted mb-2">Your plants</div>${u.client.plants.map(p => `<div class="d-flex justify-content-between small mb-1"><span><i class="bi bi-building me-1"></i>${esc(p.name)}</span><span class="text-muted">${mine.filter(r => r.plantId === p.id && OPEN.includes(r.status)).length} open</span></div>`).join('')}
      </div></div></div>
    </div>`;
}
function viewClientServices() {
  const q = ui.svcQ.toLowerCase();
  const cats = state.catalog.filter(c => ui.svcCat === 'all' || c.id === ui.svcCat);
  const items = [];
  cats.forEach(c => c.services.filter(s => s.active && (!q || (s.name + ' ' + s.desc + ' ' + c.name).toLowerCase().includes(q))).forEach(s => items.push({ s, c })));
  return `<div class="d-flex justify-content-between flex-wrap gap-3 mb-3"><div><h4 class="fw-bold mb-0">What does your plant need?</h4><div class="text-muted">${state.catalog.reduce((a, c) => a + c.services.filter(s => s.active).length, 0)} services across ${state.catalog.length} trades</div></div>
      <div class="input-group" style="max-width:340px"><span class="input-group-text bg-white"><i class="bi bi-search"></i></span><input class="form-control" placeholder="Search e.g. motor, welding, PLC" data-input="svc-search" value="${esc(ui.svcQ)}"></div></div>
    <div class="cat-pills mb-3"><button class="btn btn-sm ${ui.svcCat === 'all' ? 'btn-dark' : 'btn-outline-secondary'}" data-action="svc-cat" data-cat="all">All</button>${state.catalog.map(c => `<button class="btn btn-sm ${ui.svcCat === c.id ? 'btn-dark' : 'btn-outline-secondary'}" data-action="svc-cat" data-cat="${c.id}"><i class="bi ${c.icon}"></i> ${c.name}</button>`).join('')}</div>
    <div class="row g-3" id="svcGrid">${items.map(({ s, c }) => `<div class="col-sm-6 col-lg-4 col-xxl-3"><div class="svc-card"><div class="d-flex align-items-center gap-2 mb-2"><div class="cat-icon" style="width:38px;height:38px;font-size:1.1rem;background:${c.color}1a;color:${c.color}"><i class="bi ${c.icon}"></i></div><span class="small text-muted">${c.name}</span></div><h6 class="fw-bold">${esc(s.name)}</h6><p class="small text-muted flex-grow-1">${esc(s.desc)}</p><button class="btn btn-sm btn-outline-primary" data-action="request-svc" data-id="${s.id}">Request this service</button></div></div>`).join('')}
      <div class="col-sm-6 col-lg-4 col-xxl-3"><div class="svc-card custom"><div class="cat-icon mb-2" style="width:38px;height:38px;background:#fff;color:var(--ff-orange)"><i class="bi bi-chat-square-text"></i></div><h6 class="fw-bold">Can't find what you need?</h6><p class="small text-muted flex-grow-1">Describe the job in your own words. Our team will review it and assign the right expert.</p><button class="btn btn-sm btn-primary" data-action="custom-request">Describe a custom need</button></div></div>
    </div>`;
}
function requestForm({ svcId = '', custom = false, urgency = 'Normal' }) {
  const c = me().client;
  const svc = svcId ? findSvc(svcId) : null;
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  return `<form data-form="new-request"><div class="modal-body">
    <input type="hidden" name="svcId" value="${svcId}"><input type="hidden" name="custom" value="${custom ? 1 : ''}">
    ${svc ? `<div class="d-flex align-items-center gap-2 p-2 rounded mb-3" style="background:var(--ff-bg)"><i class="bi ${svc.c.icon} fs-4" style="color:${svc.c.color}"></i><div><div class="fw-bold">${esc(svc.s.name)}</div><div class="small text-muted">${svc.c.name}</div></div></div>` : ''}
    ${custom ? `<div class="mb-3"><label class="form-label fw-semibold">What do you need?</label><input class="form-control" name="title" required placeholder="e.g. Steam leak in heat exchanger"></div>
      <div class="mb-3"><label class="form-label fw-semibold">Closest trade (optional)</label><select class="form-select" name="category"><option value="">Not sure</option>${state.catalog.map(k => `<option value="${k.id}">${k.name}</option>`).join('')}</select></div>` : ''}
    <div class="row g-3 mb-3"><div class="col-sm-7"><label class="form-label fw-semibold">Plant</label><select class="form-select" name="plantId">${c.plants.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
      <div class="col-sm-5"><label class="form-label fw-semibold">Preferred date</label><input type="date" class="form-control" name="date" value="${tomorrow}" required></div></div>
    <label class="form-label fw-semibold">How urgent?</label>
    <div class="row g-2 mb-3">${[['Normal', 'Assigned within 72 h'], ['Urgent', 'Assigned within 24 h'], ['Emergency', 'Assigned within 4 h']].map(([u, d]) => `<div class="col-4"><input type="radio" class="btn-check" name="urgency" id="u${u}" value="${u}" ${u === urgency ? 'checked' : ''}><label class="btn btn-outline-${u === 'Emergency' ? 'danger' : u === 'Urgent' ? 'warning' : 'secondary'} w-100 py-2" for="u${u}"><div class="fw-bold">${u}</div><div class="small" style="font-size:.7rem">${d}</div></label></div>`).join('')}</div>
    <div class="mb-3"><label class="form-label fw-semibold">Describe the problem or work</label><textarea class="form-control" name="description" rows="3" required placeholder="What happened, which machine, anything the engineer should know"></textarea></div>
    <div class="row g-3"><div class="col-sm-4"><label class="form-label fw-semibold">People needed</label><input type="number" class="form-control" name="people" min="1" max="50" value="1"></div>
      <div class="col-sm-8"><label class="form-label fw-semibold">Photos or documents</label><input type="file" class="form-control" name="files" multiple></div></div>
  </div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary px-4">Submit request</button></div></form>`;
}
function viewClientRequests() {
  const mine = myRequests();
  const tabs = [['all', 'All', () => true], ['active', 'Active', r => OPEN.includes(r.status)], ['signoff', 'Waiting sign-off', r => r.status === 'completed'], ['closed', 'Closed', r => ['closed', 'cancelled'].includes(r.status)]];
  const f = tabs.find(t => t[0] === ui.reqTab) || tabs[0];
  const rows = mine.filter(f[2]);
  return `<div class="card"><div class="card-header d-flex flex-wrap gap-2 align-items-center"><ul class="nav nav-pills">${tabs.map(([id, l, fn]) => `<li class="nav-item"><a class="nav-link py-1 ${ui.reqTab === id ? 'active bg-dark' : 'text-dark'}" href="#" data-action="req-tab" data-tab="${id}">${l} <span class="badge bg-light text-dark">${mine.filter(fn).length}</span></a></li>`).join('')}</ul>
    <a href="#/services" class="btn btn-primary btn-sm ms-auto"><i class="bi bi-plus-lg"></i> New request</a></div>
    <div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>ID</th><th>Service</th><th>Plant</th><th>Urgency</th><th>Date</th><th>Assigned</th><th>Status</th></tr></thead><tbody>
    ${rows.map(r => `<tr class="row-link" data-href="#/request/${r.id}"><td class="fw-semibold">${r.id}</td><td>${esc(reqTitle(r))}${r.custom ? ' <span class="chip">Custom</span>' : ''}</td><td>${esc(plantOf(r).name)}</td><td>${urgBadge(r.urgency)}</td><td>${fmtDate(r.date)}</td><td>${r.assigned.map(id => avatar(empById(id).name, 'sm')).join(' ') || '<span class="text-muted small">—</span>'}</td><td>${stBadge(r.status)}</td></tr>`).join('') || '<tr><td colspan="7" class="text-center text-muted py-4">Nothing here.</td></tr>'}
    </tbody></table></div></div>`;
}
function viewClientContracts() {
  const list = state.contracts.filter(c => c.clientId === session.userId);
  return `<div class="row g-3">${list.map(c => `<div class="col-lg-6"><div class="card h-100"><div class="card-body"><div class="d-flex justify-content-between"><div><div class="small text-muted">${c.id}</div><h5 class="fw-bold">${esc(c.title)}</h5></div><span class="chip good">Active</span></div>
      <div class="small text-muted mb-3">${fmtDate(c.start)} to ${fmtDate(c.end)} · ${esc(clientById(c.clientId).plants.find(p => p.id === c.plantId).name)}</div>
      <div class="d-flex justify-content-between small mb-1"><span>Visits done</span><b>${c.visitsDone} of ${c.visitsTotal}</b></div><div class="mini-progress mb-3"><div style="width:${c.visitsDone / c.visitsTotal * 100}%"></div></div>
      <div class="p-3 rounded" style="background:var(--ff-orange-soft)"><i class="bi bi-calendar-event text-orange"></i> Next visit <b>${fmtDate(c.nextVisit)}</b> (in ${daysUntil(c.nextVisit)} days). A job is created automatically and the team is assigned 3 days before.</div>
    </div></div></div>`).join('') || '<div class="col"><div class="card card-body text-muted">No maintenance contracts yet. Ask us about an AMC to cut breakdowns.</div></div>'}
    <div class="col-12"><div class="card card-body d-md-flex flex-md-row justify-content-between align-items-center gap-3"><div><h6 class="fw-bold mb-1">Want fewer breakdowns?</h6><div class="text-muted small">An annual maintenance contract gives you scheduled visits, priority response and one fixed yearly price.</div></div><button class="btn btn-outline-primary" data-action="request-svc" data-id="maint-amc">Ask for an AMC quote</button></div></div></div>`;
}

/* ---------------- request detail (client + admin) ---------------- */
function viewRequestDetail(id) {
  const r = reqById(id);
  if (!r) return '<div class="alert alert-warning">Request not found.</div>';
  const role = session.role;
  if (role === 'client' && r.clientId !== session.userId) return '<div class="alert alert-warning">Request not found.</div>';
  const cl = clientById(r.clientId), p = plantOf(r), cat = reqCat(r);
  const actions = [];
  if (role === 'client') {
    if (r.status === 'completed') actions.push(`<button class="btn btn-success w-100 mb-2" data-action="rate" data-id="${r.id}"><i class="bi bi-check2-circle"></i> Confirm job done & rate</button>`);
    if (['new', 'review'].includes(r.status)) actions.push(`<button class="btn btn-outline-danger w-100" data-action="cancel-req" data-id="${r.id}">Cancel request</button>`);
  } else {
    if (r.custom && r.status === 'new') actions.push(`<button class="btn btn-outline-secondary w-100 mb-2" data-action="mark-review" data-id="${r.id}"><i class="bi bi-eye"></i> Mark as under review</button>`);
    if (['new', 'review', 'assigned'].includes(r.status)) actions.push(`<button class="btn btn-primary w-100 mb-2" data-action="assign" data-id="${r.id}"><i class="bi bi-person-plus"></i> ${r.assigned.length ? 'Reassign' : 'Assign employee'}</button>`);
    if (r.custom && ['new', 'review'].includes(r.status)) actions.push(`<button class="btn btn-outline-primary w-100 mb-2" data-action="convert-svc" data-id="${r.id}"><i class="bi bi-plus-square"></i> Add as a new catalog service</button>`);
    if (r.status === 'on_hold') actions.push(`<button class="btn btn-outline-primary w-100 mb-2" data-action="resume" data-id="${r.id}">Resume job</button>`);
    if (r.status === 'completed') actions.push(`<button class="btn btn-outline-success w-100 mb-2" data-action="admin-close" data-id="${r.id}">Close on client's behalf</button>`);
    if (OPEN.includes(r.status)) actions.push(`<button class="btn btn-outline-danger w-100" data-action="cancel-req" data-id="${r.id}">Cancel request</button>`);
  }
  const report = r.report ? `<div class="card mb-3"><div class="card-header"><i class="bi bi-file-earmark-check text-success"></i> Job report</div><div class="card-body">
      <p>${esc(r.report.work)}</p><div class="row small g-2 mb-2"><div class="col-sm-4"><span class="text-muted">Hours worked</span><br><b>${r.report.hours}</b></div><div class="col-sm-4"><span class="text-muted">Parts used</span><br><b>${esc(r.report.parts || '—')}</b></div><div class="col-sm-4"><span class="text-muted">Submitted</span><br><b>${fmtDT(r.report.at)}</b></div></div>
      ${r.report.photos?.length ? `<div class="mb-2">${r.report.photos.map(f => `<span class="chip"><i class="bi bi-image"></i>${esc(f)}</span>`).join('')}</div>` : ''}
      ${r.report.safety ? `<div class="mb-2"><span class="chip good"><i class="bi bi-cone-striped"></i>Safety checklist completed</span></div>` : ''}
      <div class="d-flex align-items-end gap-3 mt-2"><div><div class="small text-muted">Client representative</div><b>${esc(r.report.signedBy || '—')}</b></div>${r.report.signature ? `<img src="${r.report.signature}" alt="signature" style="height:60px;border-bottom:1px solid #ccc">` : '<span class="small text-muted fst-italic">signed on device</span>'}</div>
      ${r.rating ? `<hr><div>${stars(r.rating)} <b>${r.rating}/5</b> ${r.ratingComment ? `<span class="text-muted">“${esc(r.ratingComment)}”</span>` : ''}</div>` : ''}
    </div></div>` : '';
  const back = role === 'client' ? '#/requests' : '#/requests';
  return `<a href="${back}" class="small text-muted text-decoration-none"><i class="bi bi-arrow-left"></i> Back to requests</a>
    <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 my-3"><div><div class="text-muted small">${r.id} · created ${ago(r.createdAt)}</div><h4 class="fw-bold mb-1">${esc(reqTitle(r))} ${r.custom ? '<span class="chip warn">Custom request</span>' : ''}</h4><div>${stBadge(r.status)} <span class="ms-2">${urgBadge(r.urgency)}</span>${role === 'admin' ? ` <span class="ms-2">${slaInfo(r)}</span>` : ''}</div></div></div>
    <div class="row g-3">
      <div class="col-xl-8">
        <div class="card mb-3"><div class="card-body">${stepper(r.status)}</div></div>
        <div class="card mb-3"><div class="card-header">Request details</div><div class="card-body"><div class="row g-3 small">
          <div class="col-sm-6"><span class="text-muted">Client</span><br><b>${esc(cl.name)}</b> · ${esc(cl.contact)} <a href="tel:${cl.phone}">${cl.phone}</a></div>
          <div class="col-sm-6"><span class="text-muted">Plant</span><br><b>${esc(p.name)}</b><br>${esc(p.address)}</div>
          <div class="col-sm-4"><span class="text-muted">Trade</span><br><b>${cat ? cat.name : 'Not set'}</b></div>
          <div class="col-sm-4"><span class="text-muted">Preferred date</span><br><b>${fmtDate(r.date)}</b></div>
          <div class="col-sm-4"><span class="text-muted">People needed</span><br><b>${r.people}</b></div>
          <div class="col-12"><span class="text-muted">Description</span><p class="mb-0 fs-6">${esc(r.description)}</p></div>
          ${r.attachments.length ? `<div class="col-12">${r.attachments.map(f => `<span class="chip"><i class="bi bi-paperclip"></i>${esc(f)}</span>`).join('')}</div>` : ''}
        </div></div></div>
        ${report}
        <div class="card"><div class="card-header">Messages</div><div class="card-body"><div class="chat mb-3">${r.messages.map(m => `<div class="msg ${m.from === me().name ? 'me' : ''}"><div class="who">${esc(m.from)} · ${ago(m.at)}</div>${esc(m.text)}</div>`).join('') || '<div class="text-muted small">No messages yet.</div>'}</div>
          <form data-form="msg" class="d-flex gap-2"><input type="hidden" name="id" value="${r.id}"><input class="form-control" name="text" placeholder="Write a message…" required autocomplete="off"><button class="btn btn-primary"><i class="bi bi-send"></i></button></form></div></div>
      </div>
      <div class="col-xl-4">
        ${actions.length ? `<div class="card mb-3"><div class="card-header">Actions</div><div class="card-body">${actions.join('')}</div></div>` : ''}
        <div class="card mb-3"><div class="card-header">Assigned team</div><div class="card-body">${teamCards(r)}</div></div>
        <div class="card"><div class="card-header">Activity log</div><div class="card-body"><ul class="tl">${[...r.history].reverse().map(h => `<li><b>${STATUS[h.status]}</b> · ${esc(h.by)}${h.note ? `<div class="text-muted">${esc(h.note)}</div>` : ''}<div class="text-muted small">${fmtDT(h.at)}</div></li>`).join('')}</ul></div></div>
      </div>
    </div>`;
}

/* ---------------- ADMIN views ---------------- */
function viewAdminDashboard() {
  const R = state.requests, E = state.employees;
  const open = R.filter(r => OPEN.includes(r.status));
  const unassigned = R.filter(r => ['new', 'review'].includes(r.status));
  const emergencies = open.filter(r => r.urgency === 'Emergency');
  const avail = E.filter(e => e.status === 'available').length;
  const certIssues = E.filter(e => certState(e).cls !== 'good');
  const resp = R.map(responseHours).filter(x => x !== null);
  const recent = R.flatMap(r => r.history.map(h => ({ ...h, r }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);
  return `${emergencies.filter(r => !r.assigned.length).map(r => `<div class="alert alert-danger d-flex justify-content-between align-items-center"><div><i class="bi bi-exclamation-octagon-fill"></i> <b>Emergency:</b> ${esc(clientById(r.clientId).name)} — ${esc(reqTitle(r))} (${esc(plantOf(r).city)}). ${slaInfo(r)}</div><button class="btn btn-danger btn-sm" data-action="assign" data-id="${r.id}">Assign now</button></div>`).join('')}
    <div class="row g-3 mb-3">
      <div class="col-6 col-xl-3">${kpi('Open requests', open.length, 'bi-inbox', '#2563eb', `${emergencies.length} emergency`)}</div>
      <div class="col-6 col-xl-3">${kpi('Waiting to be assigned', unassigned.length, 'bi-hourglass-split', '#f59e0b', `${R.filter(r => r.custom && ['new', 'review'].includes(r.status)).length} custom requests`)}</div>
      <div class="col-6 col-xl-3">${kpi('Available workforce', `${avail}/${E.length}`, 'bi-people', '#16a34a', `${E.filter(e => e.status === 'on_job').length} on jobs now`)}</div>
      <div class="col-6 col-xl-3">${kpi('Avg. time to assign', resp.length ? avg(resp).toFixed(1) + ' h' : '—', 'bi-stopwatch', '#7c3aed', 'target: within SLA')}</div>
    </div>
    <div class="row g-3">
      <div class="col-xl-8"><div class="card h-100"><div class="card-header d-flex justify-content-between">Needs your action <a href="#/requests" class="small">Open inbox</a></div>
        <div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>Request</th><th>Client</th><th>Urgency</th><th>Response clock</th><th></th></tr></thead><tbody>
        ${unassigned.sort((a, b) => SLA_HOURS[a.urgency] - SLA_HOURS[b.urgency]).map(r => `<tr class="row-link" data-href="#/request/${r.id}"><td><b>${esc(reqTitle(r))}</b>${r.custom ? ' <span class="chip warn">Custom</span>' : ''}<div class="small text-muted">${r.id} · ${ago(r.createdAt)}</div></td><td>${esc(clientById(r.clientId).name)}<div class="small text-muted">${esc(plantOf(r).city)}</div></td><td>${urgBadge(r.urgency)}</td><td>${slaInfo(r)}</td><td><button class="btn btn-sm btn-primary" data-action="assign" data-id="${r.id}">Assign</button></td></tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted py-4">All caught up.</td></tr>'}
        </tbody></table></div></div></div>
      <div class="col-xl-4"><div class="card h-100"><div class="card-header">Workforce status</div><div class="card-body"><canvas id="chWorkforce" height="200"></canvas>
        ${certIssues.length ? `<div class="alert alert-warning small mt-3 mb-0"><i class="bi bi-patch-exclamation"></i> <b>${certIssues.length} employees</b> have certificates expired or expiring within 30 days. <a href="#/workforce">Review</a></div>` : ''}</div></div></div>
      <div class="col-xl-8"><div class="card h-100"><div class="card-header">Open requests by trade</div><div class="card-body"><canvas id="chByTrade" height="120"></canvas></div></div></div>
      <div class="col-xl-4"><div class="card h-100"><div class="card-header">Recent activity</div><div class="card-body"><ul class="tl">${recent.map(h => `<li><a href="#/request/${h.r.id}" class="text-dark"><b>${h.r.id}</b></a> ${STATUS[h.status].toLowerCase()} · ${esc(h.by)}<div class="text-muted small">${ago(h.at)}</div></li>`).join('')}</ul></div></div></div>
    </div>`;
}
function drawAdminDashboardCharts() {
  const E = state.employees;
  const el1 = $('#chWorkforce');
  if (el1) charts.push(new Chart(el1, { type: 'doughnut', data: { labels: ['Available', 'On a job', 'On leave'], datasets: [{ data: ['available', 'on_job', 'leave'].map(s => E.filter(e => e.status === s).length), backgroundColor: ['#16a34a', '#f59e0b', '#dc2626'] }] }, options: { aspectRatio: 1.5, plugins: { legend: { position: 'bottom' } }, cutout: '65%' } }));
  const el2 = $('#chByTrade');
  if (el2) { const open = state.requests.filter(r => OPEN.includes(r.status)); const cats = state.catalog;
    charts.push(new Chart(el2, { type: 'bar', data: { labels: cats.map(c => c.name.split(' ')[0]), datasets: [{ label: 'Open requests', data: cats.map(c => open.filter(r => reqCat(r)?.id === c.id).length), backgroundColor: cats.map(c => c.color), borderRadius: 6 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } })); }
}
function viewAdminRequests() {
  const R = [...state.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const tabs = [['all', 'All', () => true], ['new', 'Unassigned', r => ['new', 'review'].includes(r.status)], ['custom', 'Custom', r => r.custom], ['emergency', 'Emergency', r => r.urgency === 'Emergency' && OPEN.includes(r.status)],
    ['progress', 'In progress', r => ['assigned', 'accepted', 'on_way', 'in_progress', 'on_hold'].includes(r.status)], ['done', 'Completed', r => ['completed', 'closed'].includes(r.status)]];
  const f = tabs.find(t => t[0] === ui.adminTab) || tabs[0];
  const q = ui.adminQ.toLowerCase();
  const rows = R.filter(f[2]).filter(r => !q || (r.id + reqTitle(r) + clientById(r.clientId).name + plantOf(r).city).toLowerCase().includes(q));
  return `<div class="card"><div class="card-header d-flex flex-wrap gap-2 align-items-center"><ul class="nav nav-pills">${tabs.map(([id, l, fn]) => `<li class="nav-item"><a class="nav-link py-1 ${ui.adminTab === id ? 'active bg-dark' : 'text-dark'}" href="#" data-action="admin-tab" data-tab="${id}">${l} <span class="badge bg-light text-dark">${R.filter(fn).length}</span></a></li>`).join('')}</ul>
    <input class="form-control form-control-sm ms-auto" style="max-width:240px" placeholder="Search ID, client, city" data-input="admin-search" value="${esc(ui.adminQ)}"></div>
    <div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>ID</th><th>Request</th><th>Client / plant</th><th>Urgency</th><th>Response clock</th><th>Assigned</th><th>Status</th><th></th></tr></thead><tbody id="adminRows">
    ${rows.map(r => `<tr class="row-link" data-href="#/request/${r.id}"><td class="fw-semibold">${r.id}</td><td>${esc(reqTitle(r))}${r.custom ? ' <span class="chip warn">Custom</span>' : ''}<div class="small text-muted">${ago(r.createdAt)}</div></td><td>${esc(clientById(r.clientId).name)}<div class="small text-muted">${esc(plantOf(r).name)}</div></td><td>${urgBadge(r.urgency)}</td><td>${slaInfo(r)}</td><td>${r.assigned.map(id => avatar(empById(id).name, 'sm')).join(' ') || '<span class="text-muted small">—</span>'}</td><td>${stBadge(r.status)}</td>
      <td>${['new', 'review'].includes(r.status) ? `<button class="btn btn-sm btn-primary" data-action="assign" data-id="${r.id}">Assign</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="8" class="text-center text-muted py-4">No requests.</td></tr>'}
    </tbody></table></div></div>`;
}

/* smart matching */
function matchScore(e, r, catId) {
  let score = 0; const why = [];
  const city = plantOf(r).city;
  if (catId && e.skills.includes(catId)) { score += 40; why.push(['good', 'Right skill']); } else why.push(['bad', 'Different trade']);
  if (e.city === city) { score += 25; why.push(['good', 'Same city']); } else why.push(['warn', e.city]);
  if (e.status === 'available') { score += 20; why.push(['good', 'Free now']); } else if (e.status === 'on_job') { score += 5; why.push(['warn', 'On a job']); } else why.push(['bad', 'On leave']);
  score += Math.max(0, Math.round((e.rating - 4) * 10));
  const c = certState(e);
  if (c.cls === 'bad') { score -= 30; why.push(['bad', 'Cert expired']); } else if (c.cls === 'warn') why.push(['warn', 'Cert expiring']); else { score += 5; why.push(['good', 'Certified']); }
  return { score: Math.max(0, Math.min(100, score)), why, blocked: e.status === 'leave' || c.cls === 'bad' };
}
function assignModal(id, catOverride) {
  const r = reqById(id);
  const catId = catOverride || reqCat(r)?.id || '';
  ui.assignSel = [...r.assigned];
  const list = state.employees.map(e => ({ e, ...matchScore(e, r, catId) })).sort((a, b) => b.score - a.score).slice(0, 10);
  openModal(`Assign: ${esc(reqTitle(r))}`, `<div class="modal-body">
      <div class="d-flex flex-wrap gap-3 small p-2 rounded mb-3" style="background:var(--ff-bg)"><span><i class="bi bi-buildings"></i> ${esc(clientById(r.clientId).name)}</span><span><i class="bi bi-geo-alt"></i> ${esc(plantOf(r).city)}</span><span><i class="bi bi-calendar"></i> ${fmtDate(r.date)}</span><span><i class="bi bi-people"></i> ${r.people} needed</span>${urgBadge(r.urgency)}</div>
      <div class="d-flex align-items-center gap-2 mb-3"><label class="small fw-semibold text-nowrap">Match by trade</label><select class="form-select form-select-sm" data-change="assign-cat" data-id="${r.id}">${state.catalog.map(c => `<option value="${c.id}" ${c.id === catId ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
      <div class="small text-muted mb-2"><i class="bi bi-stars text-orange"></i> Best matches first, ranked by skill, city, availability, rating and valid certificates.</div>
      ${list.map(({ e, score, why, blocked }) => `<label class="match ${blocked ? 'off' : ''}"><input type="checkbox" class="form-check-input mt-2" data-check="assign-emp" value="${e.id}" ${r.assigned.includes(e.id) ? 'checked' : ''} ${blocked ? 'disabled' : ''}>${avatar(e.name)}
        <div class="flex-grow-1"><div class="d-flex justify-content-between"><b>${esc(e.name)}</b><span class="small fw-bold ${score >= 70 ? 'text-success' : 'text-muted'}">${score}% match</span></div><div class="small text-muted">${esc(e.trade)} · ${stars(e.rating)} ${e.rating.toFixed(1)} · ${e.jobs} jobs</div>
        <div class="match-bar my-1"><div style="width:${score}%"></div></div><div>${why.map(([c, t]) => `<span class="chip ${c}">${esc(t)}</span>`).join('')}</div></div></label>`).join('')}
    </div><div class="modal-footer"><span class="small text-muted me-auto" id="assignCount">${ui.assignSel.length} selected</span><button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" data-action="do-assign" data-id="${r.id}">Assign & notify</button></div>`, { size: 'modal-lg' });
}
function viewWorkforce() {
  const E = state.employees;
  const q = ui.wfQ.toLowerCase();
  const rows = E.filter(e => (!q || (e.name + e.trade + e.city).toLowerCase().includes(q)) && (!ui.wfTrade || e.trade === ui.wfTrade) && (!ui.wfCity || e.city === ui.wfCity) && (!ui.wfStatus || e.status === ui.wfStatus));
  const trades = [...new Set(E.map(e => e.trade))].sort(), cities = [...new Set(E.map(e => e.city))].sort();
  return `<div class="row g-3 mb-3">
      <div class="col-6 col-xl-3">${kpi('Employees', E.length, 'bi-people', '#2563eb', 'sample of the full workforce')}</div>
      <div class="col-6 col-xl-3">${kpi('Available now', E.filter(e => e.status === 'available').length, 'bi-person-check', '#16a34a')}</div>
      <div class="col-6 col-xl-3">${kpi('On jobs', E.filter(e => e.status === 'on_job').length, 'bi-person-gear', '#f59e0b')}</div>
      <div class="col-6 col-xl-3">${kpi('Certificate alerts', E.filter(e => certState(e).cls !== 'good').length, 'bi-patch-exclamation', '#dc2626', 'expired or expiring in 30 days')}</div></div>
    <div class="card"><div class="card-header d-flex flex-wrap gap-2 align-items-center">
      <input class="form-control form-control-sm" style="max-width:200px" placeholder="Search name" data-input="wf-search" value="${esc(ui.wfQ)}">
      <select class="form-select form-select-sm" style="max-width:190px" data-change="wf-trade"><option value="">All trades</option>${trades.map(t => `<option ${ui.wfTrade === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <select class="form-select form-select-sm" style="max-width:150px" data-change="wf-city"><option value="">All cities</option>${cities.map(t => `<option ${ui.wfCity === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <select class="form-select form-select-sm" style="max-width:150px" data-change="wf-status"><option value="">Any status</option>${Object.entries(EMP_STATUS).map(([k, [l]]) => `<option value="${k}" ${ui.wfStatus === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="ms-auto d-flex gap-2"><button class="btn btn-sm btn-outline-secondary" data-action="import-excel"><i class="bi bi-file-earmark-excel"></i> Import from Excel</button><button class="btn btn-sm btn-primary" data-action="add-emp"><i class="bi bi-plus-lg"></i> Add employee</button></div></div>
    <div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>Employee</th><th>Trade</th><th>City</th><th>Status</th><th>Rating</th><th>Jobs</th><th>Certificates</th></tr></thead><tbody>
    ${rows.map(e => { const c = certState(e), [sl, sc] = EMP_STATUS[e.status]; return `<tr class="row-link" data-action="emp-profile" data-id="${e.id}"><td><div class="d-flex align-items-center gap-2">${avatar(e.name, 'sm')}<div><b>${esc(e.name)}</b><div class="small text-muted">${e.id.toUpperCase()} · ${e.experience} yrs</div></div></div></td><td>${esc(e.trade)}</td><td>${e.city}</td><td><span class="chip ${sc}">${sl}</span></td><td>${stars(e.rating)} ${e.rating.toFixed(1)}</td><td>${e.jobs}</td><td><span class="chip ${c.cls}">${c.text}</span></td></tr>`; }).join('') || '<tr><td colspan="7" class="text-center text-muted py-4">No matches.</td></tr>'}
    </tbody></table></div></div>`;
}
function empProfileModal(id) {
  const e = empById(id), [sl, sc] = EMP_STATUS[e.status];
  const jobs = state.requests.filter(r => r.assigned.includes(id));
  openModal(esc(e.name), `<div class="modal-body"><div class="d-flex gap-3 align-items-center mb-3">${avatar(e.name, 'lg')}<div><h5 class="fw-bold mb-0">${esc(e.name)}</h5><div class="text-muted">${esc(e.trade)} · ${e.city} · ${e.experience} yrs experience</div><span class="chip ${sc}">${sl}</span> ${stars(e.rating)} ${e.rating.toFixed(1)}</div></div>
    <div class="mb-3"><div class="small text-muted mb-1">Skills</div>${e.skills.map(s => `<span class="chip">${catById(s).name}</span>`).join('')}</div>
    <div class="mb-3"><div class="small text-muted mb-1">Certificates</div>${e.certs.map(c => { const d = daysUntil(c.expires); return `<div class="d-flex justify-content-between border rounded p-2 mb-1 small"><span><i class="bi bi-patch-check"></i> ${esc(c.name)}</span><span class="chip ${d < 0 ? 'bad' : d <= 30 ? 'warn' : 'good'}">${d < 0 ? 'Expired ' + fmtDate(c.expires) : 'Valid to ' + fmtDate(c.expires)}</span></div>`; }).join('')}</div>
    <div><div class="small text-muted mb-1">Jobs in the system</div>${jobs.map(r => `<div class="d-flex justify-content-between small border-bottom py-1"><a href="#/request/${r.id}" data-bs-dismiss="modal">${r.id} · ${esc(reqTitle(r))}</a>${stBadge(r.status)}</div>`).join('') || '<div class="small text-muted">None</div>'}</div>
    <div class="small text-muted mt-3"><i class="bi bi-telephone"></i> ${e.phone}</div></div>`);
}
function viewClients() {
  return `<div class="card"><div class="card-header d-flex justify-content-between align-items-center">Client companies <button class="btn btn-sm btn-primary" data-action="demo-only" data-msg="In the full version you can invite a new client company here."><i class="bi bi-plus-lg"></i> Add client</button></div><div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>Company</th><th>Industry</th><th>Contact</th><th>Plants</th><th>Open requests</th><th>Avg rating given</th><th>Contract</th></tr></thead><tbody>
    ${state.clients.map(c => { const rs = state.requests.filter(r => r.clientId === c.id); const rated = rs.filter(r => r.rating).map(r => r.rating); const ct = state.contracts.filter(k => k.clientId === c.id);
      return `<tr><td><div class="d-flex align-items-center gap-2">${avatar(c.name, 'sm')}<b>${esc(c.name)}</b></div></td><td>${c.industry}</td><td>${esc(c.contact)}<div class="small text-muted">${esc(c.role)}</div></td><td>${c.plants.map(p => `<div class="small">${esc(p.name)}</div>`).join('')}</td><td>${rs.filter(r => OPEN.includes(r.status)).length}</td><td>${rated.length ? stars(avg(rated)) + ' ' + avg(rated).toFixed(1) : '<span class="text-muted small">—</span>'}</td><td>${ct.length ? `<span class="chip good">${ct.length} AMC</span>` : '<span class="chip">None</span>'}</td></tr>`; }).join('')}
    </tbody></table></div></div>`;
}
function viewAdminServices() {
  return `<div class="d-flex justify-content-between align-items-center mb-3"><div class="text-muted">Turn services on or off, or add new ones. Changes show in the client portal straight away.</div><button class="btn btn-primary" data-action="add-svc"><i class="bi bi-plus-lg"></i> Add service</button></div>
    <div class="row g-3">${state.catalog.map(c => `<div class="col-lg-6 col-xxl-4"><div class="card h-100"><div class="card-header d-flex align-items-center gap-2"><i class="bi ${c.icon}" style="color:${c.color}"></i>${c.name}<span class="badge bg-light text-dark ms-auto">${c.services.length}</span></div><ul class="list-group list-group-flush">
      ${c.services.map(s => `<li class="list-group-item d-flex justify-content-between align-items-center"><div class="${s.active ? '' : 'text-muted text-decoration-line-through'}">${esc(s.name)}</div><div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" data-check="svc-toggle" value="${s.id}" ${s.active ? 'checked' : ''}></div></li>`).join('')}
    </ul></div></div>`).join('')}</div>`;
}
function viewReports() {
  const R = state.requests;
  const resp = R.map(responseHours).filter(x => x !== null);
  const withSla = R.filter(r => assignedAt(r));
  const met = withSla.filter(r => responseHours(r) <= SLA_HOURS[r.urgency]).length;
  const rated = R.filter(r => r.rating);
  const top = [...state.employees].sort((a, b) => b.rating - a.rating || b.jobs - a.jobs).slice(0, 6);
  return `<div class="row g-3 mb-3">
      <div class="col-6 col-xl-3">${kpi('Requests in system', R.length, 'bi-card-list', '#2563eb')}</div>
      <div class="col-6 col-xl-3">${kpi('Response SLA met', withSla.length ? Math.round(met / withSla.length * 100) + '%' : '—', 'bi-alarm', '#16a34a', `${met} of ${withSla.length} assigned in time`)}</div>
      <div class="col-6 col-xl-3">${kpi('Avg. time to assign', resp.length ? avg(resp).toFixed(1) + ' h' : '—', 'bi-stopwatch', '#7c3aed')}</div>
      <div class="col-6 col-xl-3">${kpi('Client rating', rated.length ? avg(rated.map(r => r.rating)).toFixed(1) + ' / 5' : '—', 'bi-star', '#f59e0b', `${rated.length} rated jobs`)}</div></div>
    <div class="row g-3"><div class="col-xl-6"><div class="card h-100"><div class="card-header">Requests by client</div><div class="card-body"><canvas id="chByClient" height="180"></canvas></div></div></div>
      <div class="col-xl-6"><div class="card h-100"><div class="card-header">Requests by status</div><div class="card-body"><canvas id="chByStatus" height="180"></canvas></div></div></div>
      <div class="col-12"><div class="card"><div class="card-header d-flex justify-content-between">Top-rated employees <button class="btn btn-sm btn-outline-secondary" data-action="demo-only" data-msg="In the full version every report downloads as Excel or PDF."><i class="bi bi-download"></i> Export</button></div><div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>Employee</th><th>Trade</th><th>City</th><th>Rating</th><th>Jobs done</th></tr></thead><tbody>
        ${top.map(e => `<tr><td><div class="d-flex align-items-center gap-2">${avatar(e.name, 'sm')}${esc(e.name)}</div></td><td>${esc(e.trade)}</td><td>${e.city}</td><td>${stars(e.rating)} ${e.rating.toFixed(1)}</td><td>${e.jobs}</td></tr>`).join('')}</tbody></table></div></div></div></div>`;
}
function drawReportCharts() {
  const R = state.requests;
  const a = $('#chByClient');
  if (a) charts.push(new Chart(a, { type: 'bar', data: { labels: state.clients.map(c => c.name), datasets: [{ label: 'Requests', data: state.clients.map(c => R.filter(r => r.clientId === c.id).length), backgroundColor: '#2563eb', borderRadius: 6 }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } } }));
  const b = $('#chByStatus');
  const sts = Object.keys(STATUS).filter(s => R.some(r => r.status === s));
  if (b) charts.push(new Chart(b, { type: 'doughnut', data: { labels: sts.map(s => STATUS[s]), datasets: [{ data: sts.map(s => R.filter(r => r.status === s).length), backgroundColor: COLORS }] }, options: { plugins: { legend: { position: 'right' } }, cutout: '60%' } }));
}

/* ---------------- EMPLOYEE portal ---------------- */
function myJobs() { return state.requests.filter(r => r.assigned.includes(session.userId)); }
function isNewForMe(r) { return r.status === 'assigned' && !(r.acceptedBy || []).includes(session.userId); }
function jobRow(r) {
  const p = plantOf(r);
  return `<tr class="row-link" data-href="#/job/${r.id}"><td class="fw-semibold">${r.id}</td><td>${esc(reqTitle(r))}<div class="small text-muted">${reqCat(r)?.name || ''}</div></td><td>${esc(clientById(r.clientId).name)}<div class="small text-muted">${esc(p.name)}, ${esc(p.city)}</div></td><td>${fmtDate(r.date)}</td><td>${urgBadge(r.urgency)}</td><td>${stBadge(r.status)}</td><td class="text-end"><a href="#/job/${r.id}" class="btn btn-sm btn-outline-primary">Open</a></td></tr>`;
}
function jobTable(rows, empty) {
  return `<div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>ID</th><th>Job</th><th>Client / plant</th><th>Date</th><th>Urgency</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(jobRow).join('') || `<tr><td colspan="7" class="text-center text-muted py-4">${empty}</td></tr>`}</tbody></table></div>`;
}
function viewEmpJobs() {
  const e = me().emp, J = myJobs();
  const fresh = J.filter(isNewForMe);
  const active = J.filter(r => ['assigned', 'accepted', 'on_way', 'in_progress', 'on_hold'].includes(r.status) && !fresh.includes(r));
  const waiting = J.filter(r => r.status === 'completed');
  const today = active.find(r => ['on_way', 'in_progress'].includes(r.status)) || active[0];
  return `<div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2"><div><h4 class="fw-bold mb-0">Hello, ${esc(e.name.split(' ')[0])}</h4><div class="text-muted">${esc(e.trade)} · ${e.city}</div></div>
      ${today ? `<a href="#/job/${today.id}" class="btn btn-primary"><i class="bi bi-play-circle"></i> Continue current job (${today.id})</a>` : ''}</div>
    <div class="row g-3 mb-4">
      <div class="col-6 col-xl-3">${kpi('New jobs for you', fresh.length, 'bi-bell', '#f59e0b', fresh.length ? 'accept or decline' : 'nothing new')}</div>
      <div class="col-6 col-xl-3">${kpi('Active jobs', active.length, 'bi-briefcase', '#2563eb')}</div>
      <div class="col-6 col-xl-3">${kpi('Waiting client sign-off', waiting.length, 'bi-pen', '#7c3aed')}</div>
      <div class="col-6 col-xl-3">${kpi('My rating', e.rating.toFixed(1) + ' / 5', 'bi-star', '#f59e0b', `${e.jobs} jobs done`)}</div>
    </div>
    ${fresh.length ? `<div class="card mb-3 border-2" style="border-color:var(--ff-orange)"><div class="card-header text-orange"><i class="bi bi-bell-fill"></i> New jobs assigned to you</div><div class="card-body">${fresh.map(r => { const p = plantOf(r); return `<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 border rounded-3 p-3 mb-2"><div><div class="fw-bold">${esc(reqTitle(r))} <span class="text-muted small">${r.id}</span></div><div class="small text-muted">${esc(clientById(r.clientId).name)} · ${esc(p.name)}, ${esc(p.city)} · ${fmtDate(r.date)} · ${urgBadge(r.urgency)}</div></div>
        <div class="d-flex gap-2"><a href="#/job/${r.id}" class="btn btn-sm btn-light">Details</a><button class="btn btn-sm btn-outline-danger" data-action="emp-decline" data-id="${r.id}">Decline</button><button class="btn btn-sm btn-success" data-action="emp-accept" data-id="${r.id}"><i class="bi bi-check-lg"></i> Accept</button></div></div>`; }).join('')}</div></div>` : ''}
    <div class="card mb-3"><div class="card-header">My active jobs</div>${jobTable(active, 'No active jobs right now.')}</div>
    ${waiting.length ? `<div class="card"><div class="card-header">Waiting for client sign-off</div>${jobTable(waiting, '')}</div>` : ''}`;
}
function viewEmpJob(id) {
  const r = reqById(id);
  if (!r || !r.assigned.includes(session.userId)) return '<div class="alert alert-warning">Job not found.</div>';
  const cl = clientById(r.clientId), p = plantOf(r);
  let actions = '';
  if (isNewForMe(r)) actions = `<button class="btn btn-success w-100 mb-2" data-action="emp-accept" data-id="${r.id}"><i class="bi bi-check-lg"></i> Accept job</button><button class="btn btn-outline-danger w-100" data-action="emp-decline" data-id="${r.id}">Decline</button>`;
  else if (r.status === 'assigned' || r.status === 'accepted') actions = `<button class="btn btn-primary w-100" data-action="emp-step" data-step="on_way" data-id="${r.id}"><i class="bi bi-truck"></i> I'm on the way</button>`;
  else if (r.status === 'on_way') actions = `<button class="btn btn-primary w-100" data-action="emp-safety" data-id="${r.id}"><i class="bi bi-geo-alt"></i> Arrived — start work</button><div class="small text-muted mt-2">You will complete the safety checklist first.</div>`;
  else if (r.status === 'in_progress') actions = `<button class="btn btn-success w-100 mb-2" data-action="emp-report" data-id="${r.id}"><i class="bi bi-clipboard-check"></i> Complete job & submit report</button><button class="btn btn-outline-secondary w-100" data-action="emp-hold" data-id="${r.id}"><i class="bi bi-pause-circle"></i> Put on hold</button>`;
  else if (r.status === 'on_hold') actions = `<button class="btn btn-primary w-100" data-action="emp-step" data-step="in_progress" data-id="${r.id}"><i class="bi bi-play-fill"></i> Resume work</button>`;
  else if (r.status === 'completed') actions = `<div class="alert alert-success small mb-0">Report sent. Waiting for the client to confirm.</div>`;
  else if (r.status === 'closed') actions = `<div class="alert alert-secondary small mb-0">Job closed${r.rating ? ` · client rated ${stars(r.rating)} ${r.rating}/5` : ''}.</div>`;
  const report = r.report ? `<div class="card mb-3"><div class="card-header"><i class="bi bi-file-earmark-check text-success"></i> Your job report</div><div class="card-body small"><p class="fs-6">${esc(r.report.work)}</p>
      <div class="row g-2"><div class="col-sm-4"><span class="text-muted">Hours</span><br><b>${r.report.hours}</b></div><div class="col-sm-4"><span class="text-muted">Parts</span><br><b>${esc(r.report.parts || '—')}</b></div><div class="col-sm-4"><span class="text-muted">Signed by</span><br><b>${esc(r.report.signedBy)}</b></div></div>
      ${r.report.signature ? `<img src="${r.report.signature}" alt="signature" class="mt-2" style="height:60px;border-bottom:1px solid #ccc">` : ''}</div></div>` : '';
  return `<a href="#/jobs" class="small text-muted text-decoration-none"><i class="bi bi-arrow-left"></i> Back to my jobs</a>
    <div class="my-3"><div class="text-muted small">${r.id} · assigned ${ago(assignedAt(r) || r.createdAt)}</div><h4 class="fw-bold mb-1">${esc(reqTitle(r))}</h4><div>${stBadge(r.status)} <span class="ms-2">${urgBadge(r.urgency)}</span></div></div>
    <div class="row g-3">
      <div class="col-xl-8">
        <div class="card mb-3"><div class="card-body">${stepper(r.status)}</div></div>
        <div class="card mb-3"><div class="card-header">What to do</div><div class="card-body"><p class="fs-6">${esc(r.description)}</p>
          <div class="row g-3 small"><div class="col-sm-4"><span class="text-muted">Trade</span><br><b>${reqCat(r)?.name || 'Not set'}</b></div><div class="col-sm-4"><span class="text-muted">Date</span><br><b>${fmtDate(r.date)}</b></div><div class="col-sm-4"><span class="text-muted">Team size</span><br><b>${r.people}</b></div></div>
          ${r.attachments.length ? `<div class="mt-3">${r.attachments.map(f => `<span class="chip"><i class="bi bi-paperclip"></i>${esc(f)}</span>`).join('')}</div>` : ''}
          ${r.safety ? `<div class="mt-2"><span class="chip good"><i class="bi bi-cone-striped"></i>Safety checklist done ${fmtDT(r.safety.at)}</span></div>` : ''}</div></div>
        ${report}
        <div class="card"><div class="card-header">Messages with client and office</div><div class="card-body"><div class="chat mb-3">${r.messages.map(m => `<div class="msg ${m.from === me().name ? 'me' : ''}"><div class="who">${esc(m.from)} · ${ago(m.at)}</div>${esc(m.text)}</div>`).join('') || '<div class="text-muted small">No messages yet.</div>'}</div>
          <form data-form="msg" class="d-flex gap-2"><input type="hidden" name="id" value="${r.id}"><input class="form-control" name="text" placeholder="Write a message…" required autocomplete="off"><button class="btn btn-primary"><i class="bi bi-send"></i></button></form></div></div>
      </div>
      <div class="col-xl-4">
        <div class="card mb-3"><div class="card-header">Next step</div><div class="card-body">${actions}</div></div>
        <div class="card mb-3"><div class="card-header">Site and contact</div><div class="card-body small">
          <div class="mb-2"><i class="bi bi-buildings text-muted"></i> <b>${esc(cl.name)}</b></div>
          <div class="mb-2"><i class="bi bi-geo-alt text-muted"></i> ${esc(p.name)}<br><span class="ms-3 text-muted">${esc(p.address)}</span><br><a class="ms-3" href="https://maps.google.com/?q=${encodeURIComponent(p.address)}" target="_blank" rel="noopener">Open in Google Maps</a></div>
          <div><i class="bi bi-person text-muted"></i> ${esc(cl.contact)}, ${esc(cl.role)}<br><a class="ms-3" href="tel:${cl.phone}">${cl.phone}</a></div></div></div>
        <div class="card"><div class="card-header">Team on this job</div><div class="card-body">${teamCards(r)}</div></div>
      </div>
    </div>`;
}
function viewEmpHistory() {
  const J = myJobs().filter(r => r.status === 'closed').sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="card"><div class="card-header">Completed jobs</div><div class="table-responsive"><table class="table mb-0 align-middle"><thead><tr><th>ID</th><th>Job</th><th>Client</th><th>Date</th><th>Client rating</th><th>Comment</th></tr></thead><tbody>
    ${J.map(r => `<tr class="row-link" data-href="#/job/${r.id}"><td class="fw-semibold">${r.id}</td><td>${esc(reqTitle(r))}</td><td>${esc(clientById(r.clientId).name)}</td><td>${fmtDate(r.date)}</td><td>${r.rating ? stars(r.rating) + ' ' + r.rating : '—'}</td><td class="small text-muted">${esc(r.ratingComment || '')}</td></tr>`).join('') || '<tr><td colspan="6" class="text-center text-muted py-4">No completed jobs yet.</td></tr>'}
    </tbody></table></div></div>`;
}
function viewEmpProfile() {
  const e = me().emp, [sl, sc] = EMP_STATUS[e.status];
  return `<div class="row g-3"><div class="col-lg-4"><div class="card h-100"><div class="card-body text-center">${avatar(e.name, 'lg')}<h5 class="fw-bold mt-3 mb-0">${esc(e.name)}</h5><div class="text-muted">${esc(e.trade)} · ${e.city}</div><span class="chip ${sc} mt-2">${sl}</span>
      <div class="row mt-4"><div class="col"><div class="fw-bold fs-4">${e.rating.toFixed(1)}</div><div class="small text-muted">Rating</div></div><div class="col"><div class="fw-bold fs-4">${e.jobs}</div><div class="small text-muted">Jobs</div></div><div class="col"><div class="fw-bold fs-4">${e.experience}</div><div class="small text-muted">Years</div></div></div>
      <hr><div class="small"><i class="bi bi-telephone"></i> ${e.phone}</div>
      <button class="btn btn-outline-secondary btn-sm mt-3" data-action="emp-avail">${e.status === 'leave' ? 'Mark myself available' : 'Mark myself on leave'}</button></div></div></div>
    <div class="col-lg-8"><div class="card mb-3"><div class="card-header">Skills</div><div class="card-body">${e.skills.map(s => `<span class="chip">${catById(s).name}</span>`).join('')}</div></div>
      <div class="card"><div class="card-header">Certificates</div><div class="card-body">${e.certs.map(c => { const d = daysUntil(c.expires); return `<div class="d-flex justify-content-between align-items-center border rounded p-2 mb-2"><span><i class="bi bi-patch-check"></i> ${esc(c.name)}</span><span class="chip ${d < 0 ? 'bad' : d <= 30 ? 'warn' : 'good'}">${d < 0 ? 'Expired ' + fmtDate(c.expires) : 'Valid to ' + fmtDate(c.expires)}</span></div>`; }).join('')}
        ${e.certs.some(c => daysUntil(c.expires) <= 30) ? '<div class="alert alert-warning small mt-2 mb-0">Renew soon. Jobs are not assigned to anyone with an expired certificate.</div>' : ''}</div></div></div></div>`;
}

/* ---------------- signature pad ---------------- */
function initSignature() {
  const cv = $('#sigPad'); if (!cv) return;
  const r = cv.getBoundingClientRect(); cv.width = r.width; cv.height = r.height;
  const ctx = cv.getContext('2d'); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#0f1b2d';
  let down = false;
  const pos = ev => { const b = cv.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  cv.onpointerdown = ev => { down = true; cv.dataset.signed = '1'; ctx.beginPath(); ctx.moveTo(...pos(ev)); };
  cv.onpointermove = ev => { if (!down) return; ctx.lineTo(...pos(ev)); ctx.stroke(); };
  window.onpointerup = () => { down = false; };
}

/* ---------------- actions ---------------- */
const ACTIONS = {
  scroll: (el, e) => { e.preventDefault(); document.getElementById(el.dataset.target)?.scrollIntoView({ behavior: 'smooth' }); },
  'fill-email': (el, e) => { e.preventDefault(); $('#loginEmail').value = el.dataset.email; $('#loginError').classList.add('d-none'); },
  'toggle-pw': el => { const i = $('#loginPw'); i.type = i.type === 'password' ? 'text' : 'password'; el.innerHTML = `<i class="bi ${i.type === 'password' ? 'bi-eye' : 'bi-eye-slash'}"></i>`; },
  logout: (el, e) => { e.preventDefault(); session = null; save(); go('#/login'); toast('Signed out'); },
  reset: (el, e) => { e.preventDefault(); if (!confirm('Reset all demo data to the starting sample?')) return; state = seedState(); save(); route(); toast('Demo data reset'); },
  'toggle-sidebar': () => $('#sidebar').classList.toggle('open'),
  'read-all': (el, e) => { e.preventDefault(); state.notifications.filter(n => n.to === myKey()).forEach(n => n.read = true); save(); route(); },
  notif: el => { state.notifications[+el.dataset.i].read = true; save(); },
  'demo-only': el => toast(el.dataset.msg, 'bi-info-circle-fill'),
  'svc-cat': el => { ui.svcCat = el.dataset.cat; route(); },
  'request-svc': el => openModal('Request a service', requestForm({ svcId: el.dataset.id })),
  'custom-request': () => openModal('Describe a custom need', requestForm({ custom: true })),
  emergency: () => openModal('<span class="text-danger"><i class="bi bi-exclamation-octagon"></i> Report a breakdown</span>', requestForm({ svcId: 'maint-breakdown', urgency: 'Emergency' })),
  'req-tab': (el, e) => { e.preventDefault(); ui.reqTab = el.dataset.tab; route(); },
  'admin-tab': (el, e) => { e.preventDefault(); ui.adminTab = el.dataset.tab; route(); },
  'cancel-req': el => {
    const r = reqById(el.dataset.id); if (!confirm(`Cancel ${r.id}?`)) return;
    setStatus(r, 'cancelled', 'Cancelled by ' + me().name);
    if (session.role === 'client') notify('admin', `${r.id} was cancelled by the client`, `#/request/${r.id}`);
    else notify('client:' + r.clientId, `${r.id} was cancelled by FactoryFix`, `#/request/${r.id}`);
    save(); route(); toast(`${r.id} cancelled`);
  },
  'mark-review': el => { const r = reqById(el.dataset.id); setStatus(r, 'review', 'Admin is reviewing the custom request'); notify('client:' + r.clientId, `${r.id} is being reviewed by our team`, `#/request/${r.id}`); save(); route(); toast('Marked as under review'); },
  assign: (el, e) => { e.stopPropagation(); assignModal(el.dataset.id); },
  'do-assign': el => {
    const r = reqById(el.dataset.id), ids = ui.assignSel;
    if (!ids.length) return toast('Select at least one employee', 'bi-exclamation-circle-fill');
    const prev = r.assigned;
    r.assigned = [...ids]; r.acceptedBy = (r.acceptedBy || []).filter(i => ids.includes(i));
    setStatus(r, 'assigned', 'Assigned to ' + ids.map(i => empById(i).name).join(', '));
    ids.filter(i => !prev.includes(i)).forEach(i => notify('emp:' + i, `New job assigned: ${reqTitle(r)} at ${plantOf(r).name}`, `#/job/${r.id}`));
    notify('client:' + r.clientId, `${r.id}: ${ids.map(i => empById(i).name).join(', ')} assigned to your request`, `#/request/${r.id}`);
    save(); closeModal(); route(); toast(`Assigned and notified ${ids.length} employee${ids.length > 1 ? 's' : ''}`);
  },
  'convert-svc': el => {
    const r = reqById(el.dataset.id);
    openModal('Add as a catalog service', `<form data-form="add-svc"><div class="modal-body"><p class="small text-muted">Turn this custom request into a standard service, so other clients can request it directly.</p>${svcFields(r.category, r.title, r.description)}</div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary">Add service</button></div></form>`);
  },
  resume: el => { const r = reqById(el.dataset.id); setStatus(r, 'in_progress', 'Resumed'); save(); route(); },
  'admin-close': el => { const r = reqById(el.dataset.id); setStatus(r, 'closed', 'Closed by admin'); freeEmployees(r); save(); route(); toast(`${r.id} closed`); },
  rate: el => {
    const r = reqById(el.dataset.id);
    openModal('Confirm & rate the work', `<form data-form="rate"><input type="hidden" name="id" value="${r.id}"><div class="modal-body text-center"><p>Was <b>${esc(reqTitle(r))}</b> completed to your satisfaction?</p>
      <div class="star-input mb-3">${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" id="st${n}" value="${n}" ${n === 5 ? 'checked' : ''}><label for="st${n}">★</label>`).join('')}</div>
      <textarea class="form-control" name="comment" rows="2" placeholder="Any comments for the team? (optional)"></textarea></div>
      <div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Not yet</button><button class="btn btn-success">Confirm & close job</button></div></form>`);
  },
  'emp-profile': el => empProfileModal(el.dataset.id),
  'import-excel': () => openModal('Import employees from Excel', `<div class="modal-body"><p>Upload your HR sheet and FactoryFix creates all employee profiles at once. Columns: Name, CNIC, Trade, City, Phone, Certificates, Expiry dates.</p><input type="file" class="form-control mb-2" accept=".xlsx,.csv"><div class="small text-muted">Demo only: no file is uploaded.</div></div><div class="modal-footer"><button class="btn btn-light" data-bs-dismiss="modal">Close</button><button class="btn btn-primary" data-action="demo-only" data-msg="In the full version, thousands of employees import in one go.">Import</button></div>`),
  'add-emp': () => openModal('Add employee', `<form data-form="add-emp"><div class="modal-body"><div class="row g-3">
      <div class="col-sm-6"><label class="form-label">Full name</label><input class="form-control" name="name" required></div>
      <div class="col-sm-6"><label class="form-label">Trade</label><select class="form-select" name="trade">${[...new Set(state.employees.map(e => e.trade))].sort().map(t => `<option>${t}</option>`).join('')}</select></div>
      <div class="col-sm-6"><label class="form-label">City</label><select class="form-select" name="city">${['Lahore', 'Karachi', 'Faisalabad', 'Multan', 'Islamabad'].map(c => `<option>${c}</option>`).join('')}</select></div>
      <div class="col-sm-6"><label class="form-label">Skills</label><select class="form-select" name="skill">${state.catalog.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
      <div class="col-sm-6"><label class="form-label">Certificate</label><input class="form-control" name="cert" placeholder="e.g. PEC Registration"></div>
      <div class="col-sm-6"><label class="form-label">Valid until</label><input type="date" class="form-control" name="certExp"></div></div></div>
      <div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary">Add employee</button></div></form>`),
  'add-svc': () => openModal('Add service', `<form data-form="add-svc"><div class="modal-body">${svcFields('', '', '')}</div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary">Add service</button></div></form>`),
  'emp-avail': () => {
    const e = me().emp;
    if (e.status === 'on_job') return toast('You are on a job. Finish it before changing availability.', 'bi-info-circle-fill');
    e.status = e.status === 'leave' ? 'available' : 'leave'; save(); route();
    toast(e.status === 'leave' ? 'Marked on leave. No new jobs will be assigned.' : 'You are available for new jobs.');
  },
  'emp-accept': el => {
    const r = reqById(el.dataset.id), e = me().emp;
    r.acceptedBy = [...(r.acceptedBy || []), e.id];
    setStatus(r, 'accepted', `${e.name} accepted`); e.status = 'on_job';
    notify('admin', `${e.name} accepted ${r.id}`, `#/request/${r.id}`);
    notify('client:' + r.clientId, `${e.name} confirmed your job ${r.id} for ${fmtDate(r.date)}`, `#/request/${r.id}`);
    save(); route(); toast('Job accepted');
  },
  'emp-decline': el => openModal('Decline job', `<form data-form="decline"><input type="hidden" name="id" value="${el.dataset.id}"><div class="modal-body"><label class="form-label">Reason</label><select class="form-select" name="reason"><option>Already on another job</option><option>Too far from my location</option><option>Not my skill</option><option>Sick / personal</option></select></div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">Back</button><button class="btn btn-danger">Decline job</button></div></form>`),
  'emp-step': el => {
    const r = reqById(el.dataset.id), st = el.dataset.step;
    setStatus(r, st, st === 'on_way' ? 'Travelling to site' : 'Work resumed');
    if (st === 'on_way') notify('client:' + r.clientId, `${me().name} is on the way to ${plantOf(r).name}`, `#/request/${r.id}`);
    save(); route(); toast(STATUS[st]);
  },
  'emp-safety': el => openModal('Safety checklist', `<form data-form="safety"><input type="hidden" name="id" value="${el.dataset.id}"><div class="modal-body"><p class="small text-muted">Tick every item before starting work.</p>
      ${['I am wearing full PPE (helmet, shoes, gloves, glasses)', 'Permit to work is signed by the plant', 'Machine is isolated and locked out (LOTO)', 'Work area is clear and safe'].map((t, i) => `<div class="form-check border rounded p-3 ps-5 mb-2"><input class="form-check-input" type="checkbox" required id="sf${i}"><label class="form-check-label" for="sf${i}">${t}</label></div>`).join('')}
      </div><div class="modal-footer"><button class="btn btn-primary w-100">Start work</button></div></form>`),
  'emp-hold': el => openModal('Put job on hold', `<form data-form="hold"><input type="hidden" name="id" value="${el.dataset.id}"><div class="modal-body"><label class="form-label">Reason</label><select class="form-select" name="reason"><option>Waiting for spare parts</option><option>Waiting for client to stop the machine</option><option>Need extra team members</option><option>Waiting for permit</option></select></div><div class="modal-footer"><button class="btn btn-warning w-100">Put on hold</button></div></form>`),
  'emp-report': el => {
    const r = reqById(el.dataset.id), cl = clientById(r.clientId);
    openModal('Job report', `<form data-form="report"><input type="hidden" name="id" value="${r.id}"><div class="modal-body">
      <div class="mb-3"><label class="form-label fw-semibold">What did you do?</label><textarea class="form-control" name="work" rows="3" required placeholder="e.g. Installed panel, terminated 24 cables, megger test OK"></textarea></div>
      <div class="row g-2 mb-3"><div class="col-5"><label class="form-label fw-semibold">Hours</label><input type="number" class="form-control" name="hours" min="0.5" step="0.5" value="4" required></div><div class="col-7"><label class="form-label fw-semibold">Parts used</label><input class="form-control" name="parts" placeholder="optional"></div></div>
      <div class="mb-3"><label class="form-label fw-semibold">Before / after photos</label><input type="file" class="form-control" name="photos" accept="image/*" multiple></div>
      <div class="mb-2"><label class="form-label fw-semibold">Client representative</label><input class="form-control" name="signedBy" value="${esc(cl.contact)}" required></div>
      <label class="form-label fw-semibold">Client signature</label><canvas id="sigPad" class="sig-pad"></canvas><a href="#" class="small" data-action="sig-clear">Clear</a>
      </div><div class="modal-footer"><button class="btn btn-success w-100">Submit report</button></div></form>`, { onShow: initSignature });
  },
  'sig-clear': (el, e) => { e.preventDefault(); const cv = $('#sigPad'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); delete cv.dataset.signed; },
};
function svcFields(cat, name, desc) {
  return `<div class="mb-3"><label class="form-label">Category</label><select class="form-select" name="cat">${state.catalog.map(c => `<option value="${c.id}" ${c.id === cat ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
    <div class="mb-3"><label class="form-label">Service name</label><input class="form-control" name="name" value="${esc(name)}" required></div>
    <div class="mb-1"><label class="form-label">Short description</label><textarea class="form-control" name="desc" rows="2" required>${esc(desc)}</textarea></div>`;
}
function freeEmployees(r) {
  r.assigned.forEach(id => {
    const e = empById(id);
    const busy = state.requests.some(x => x !== r && x.assigned.includes(id) && ['accepted', 'on_way', 'in_progress', 'on_hold'].includes(x.status));
    if (e.status === 'on_job' && !busy) e.status = 'available';
  });
}

/* ---------------- forms ---------------- */
const FORMS = {
  'quick-search': (f, d) => {
    const id = (d.get('q') || '').trim().toUpperCase().replace(/^(FF)?-?/, 'FF-');
    const r = reqById(id);
    const mine = r && (PORTAL === 'admin' || (PORTAL === 'client' && r.clientId === session.userId) || (PORTAL === 'employee' && r.assigned.includes(session.userId)));
    if (!mine) return toast(`No request ${esc(id)} found`, 'bi-exclamation-circle-fill');
    f.reset(); go(`#/${PORTAL === 'employee' ? 'job' : 'request'}/${r.id}`);
  },
  enquiry: (f, d) => {
    state.notifications.unshift({ to: 'admin', text: `Website enquiry: ${d.get('company')} — ${d.get('service')} (${d.get('urgency')}, ${d.get('city')})`, link: '#/dashboard', at: nowIso(), read: false });
    save();
    $('#enquiryBox').innerHTML = `<div class="text-center py-5"><i class="bi bi-check-circle-fill text-success" style="font-size:3rem"></i><h4 class="fw-bold mt-3">Thank you, ${esc(d.get('name'))}</h4><p class="text-muted">We received your request for <b>${esc(d.get('service'))}</b>. ${d.get('urgency') === 'Emergency' ? 'Our emergency team will call you within 4 hours.' : 'Our team will contact you within 1 working day.'}</p></div>`;
  },
  login: (f, d) => {
    const role = d.get('role'), email = (d.get('email') || '').trim().toLowerCase();
    const err = msg => { const el = $('#loginError'); el.textContent = msg; el.classList.remove('d-none'); };
    if (!email) return err('Please enter your email address.');
    let userId = null;
    if (role === 'admin') {
      if (email !== ADMIN_ACCOUNT.email || d.get('password') !== ADMIN_ACCOUNT.password) return err('Email or password is incorrect.');
      userId = 'admin';
    } else if (role === 'client') {
      const c = state.clients.find(x => x.email.toLowerCase() === email);
      if (!c) return err('No client account found with this email.');
      userId = c.id;
    } else {
      const e = state.employees.find(x => x.email.toLowerCase() === email);
      if (!e) return err('No employee account found with this email.');
      userId = e.id;
    }
    session = { role, userId }; save();
    go('#/' + HOME[role]);
  },
  'new-request': (f, d) => {
    const c = me().client;
    const custom = !!d.get('custom');
    const files = [...f.querySelector('[name=files]').files].map(x => x.name);
    const r = {
      id: 'FF-' + (++state.seq), clientId: c.id, plantId: d.get('plantId'), serviceId: custom ? null : d.get('svcId'), custom,
      category: custom ? (d.get('category') || null) : undefined, title: custom ? d.get('title') : undefined,
      urgency: d.get('urgency'), description: d.get('description'), date: new Date(d.get('date')).toISOString(), people: +d.get('people') || 1,
      status: 'new', assigned: [], createdAt: nowIso(), attachments: files, history: [], messages: [],
    };
    r.history.push({ at: r.createdAt, status: 'new', by: c.contact, note: custom ? 'Custom request' : '' });
    state.requests.push(r);
    notify('admin', `${r.urgency === 'Emergency' ? 'Emergency: ' : r.custom ? 'New custom request: ' : 'New request: '}${c.name} — ${reqTitle(r)}`, `#/request/${r.id}`);
    save(); closeModal(); go(`#/request/${r.id}`);
    toast(`${r.id} sent. Our team will assign an expert within ${SLA_HOURS[r.urgency]} hours.`);
  },
  msg: (f, d) => {
    const r = reqById(d.get('id')), role = session.role;
    r.messages.push({ from: me().name, role, text: d.get('text'), at: nowIso() });
    if (role === 'client') notify('admin', `Message from ${me().name} on ${r.id}`, `#/request/${r.id}`);
    else notify('client:' + r.clientId, `New message on ${r.id}`, `#/request/${r.id}`);
    save(); route();
  },
  rate: (f, d) => {
    const r = reqById(d.get('id')), n = +d.get('rating');
    r.rating = n; r.ratingComment = d.get('comment');
    setStatus(r, 'closed', `Rated ${n}/5`);
    r.assigned.forEach(id => { const e = empById(id); e.rating = Math.round(((e.rating * e.jobs) + n) / (e.jobs + 1) * 10) / 10; e.jobs++; notify('emp:' + id, `${r.id} closed — client rated ${n}/5`, '#/history'); });
    freeEmployees(r);
    notify('admin', `${clientById(r.clientId).name} closed ${r.id} with ${n}/5`, `#/request/${r.id}`);
    save(); closeModal(); route(); toast('Thank you! Job closed.');
  },
  'add-svc': (f, d) => {
    const c = catById(d.get('cat'));
    c.services.push({ id: 'x-' + Date.now(), name: d.get('name'), desc: d.get('desc'), active: true });
    save(); closeModal(); route(); toast(`“${d.get('name')}” added to ${c.name}`);
  },
  'add-emp': (f, d) => {
    const id = 'e' + (state.employees.length + 1 + Math.floor(Math.random() * 1000));
    state.employees.push({ id, name: d.get('name'), email: d.get('name').trim().toLowerCase().replace(/\s+/g, '.') + '@factoryfix.demo', trade: d.get('trade'), skills: [d.get('skill')], city: d.get('city'), status: 'available', rating: 4.5, jobs: 0, experience: 1, phone: '+92 300 0000000',
      certs: d.get('cert') ? [{ name: d.get('cert'), expires: d.get('certExp') ? new Date(d.get('certExp')).toISOString() : new Date(Date.now() + 365 * 864e5).toISOString() }] : [{ name: 'Induction', expires: new Date(Date.now() + 365 * 864e5).toISOString() }] });
    save(); closeModal(); route(); toast(`${d.get('name')} added to the workforce`);
  },
  decline: (f, d) => {
    const r = reqById(d.get('id')), e = me().emp;
    r.assigned = r.assigned.filter(i => i !== e.id);
    setStatus(r, r.assigned.length ? 'assigned' : 'review', `${e.name} declined: ${d.get('reason')}`);
    notify('admin', `${e.name} declined ${r.id} (${d.get('reason')}). Please reassign.`, `#/request/${r.id}`);
    save(); closeModal(); go('#/jobs'); toast('Job declined. The office has been told.');
  },
  safety: (f, d) => {
    const r = reqById(d.get('id'));
    r.safety = { at: nowIso(), by: me().name };
    setStatus(r, 'in_progress', 'Safety checklist completed');
    notify('client:' + r.clientId, `${me().name} has arrived and started work on ${r.id}`, `#/request/${r.id}`);
    save(); closeModal(); route(); toast('Safety checklist saved. Work started.');
  },
  hold: (f, d) => { const r = reqById(d.get('id')); setStatus(r, 'on_hold', d.get('reason')); notify('admin', `${r.id} on hold: ${d.get('reason')}`, `#/request/${r.id}`); save(); closeModal(); route(); },
  report: (f, d) => {
    const r = reqById(d.get('id')), cv = $('#sigPad');
    if (!cv.dataset.signed) return toast('Please ask the client to sign', 'bi-exclamation-circle-fill');
    r.report = { by: session.userId, at: nowIso(), work: d.get('work'), hours: +d.get('hours'), parts: d.get('parts'), photos: [...f.querySelector('[name=photos]').files].map(x => x.name), signedBy: d.get('signedBy'), signature: cv.toDataURL('image/png'), safety: !!r.safety };
    setStatus(r, 'completed', 'Job report submitted');
    notify('client:' + r.clientId, `${r.id} is complete. Please confirm and rate.`, `#/request/${r.id}`);
    notify('admin', `${me().name} completed ${r.id}`, `#/request/${r.id}`);
    save(); closeModal(); route(); toast('Report submitted. Great work!');
  },
};

/* ---------------- event wiring ---------------- */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-action]');
  if (a && ACTIONS[a.dataset.action]) {
    if (a.tagName === 'A' && !['notif', 'logout'].includes(a.dataset.action)) e.preventDefault();
    if (a.tagName === 'TR' || a.closest('tr.row-link')) e.stopPropagation();
    return ACTIONS[a.dataset.action](a, e);
  }
  const row = e.target.closest('[data-href]');
  if (row && !e.target.closest('a,button,input,label')) go(row.dataset.href);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  FORMS[f.dataset.form](f, new FormData(f));
});
document.addEventListener('input', e => {
  const k = e.target.dataset.input;
  if (!k) return;
  const map = { 'svc-search': 'svcQ', 'admin-search': 'adminQ', 'wf-search': 'wfQ' };
  ui[map[k]] = e.target.value;
  const pos = e.target.selectionStart;
  route();
  const el = document.querySelector(`[data-input="${k}"]`);
  if (el) { el.focus(); el.setSelectionRange(pos, pos); }
});
document.addEventListener('change', e => {
  const k = e.target.dataset.change, c = e.target.dataset.check;
  if (k === 'wf-trade') { ui.wfTrade = e.target.value; route(); }
  if (k === 'wf-city') { ui.wfCity = e.target.value; route(); }
  if (k === 'wf-status') { ui.wfStatus = e.target.value; route(); }
  if (k === 'assign-cat') assignModal(e.target.dataset.id, e.target.value);
  if (c === 'assign-emp') {
    ui.assignSel = [...document.querySelectorAll('[data-check="assign-emp"]:checked')].map(x => x.value);
    $('#assignCount').textContent = ui.assignSel.length + ' selected';
  }
  if (c === 'svc-toggle') { const s = findSvc(e.target.value).s; s.active = e.target.checked; save(); route(); toast(`${s.name} ${s.active ? 'shown to' : 'hidden from'} clients`); }
});
window.addEventListener('hashchange', route);
window.addEventListener('storage', ev => { if (ev.key === LS_KEY) { load(); route(); } });

if (window.Chart) { Chart.defaults.font.family = 'Inter, system-ui, sans-serif'; Chart.defaults.color = '#64748b'; Chart.defaults.borderColor = '#eef1f6'; }
load();
route();
