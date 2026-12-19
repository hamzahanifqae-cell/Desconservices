/* FactoryFix demo — sample data. Everything here is fictional demo data. */

function daysFromNow(d, h = 0) {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(t.getHours() + h);
  return t.toISOString();
}
function hoursAgo(h) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

// Demo admin sign-in (client and employee portals sign in with email only for now)
const ADMIN_ACCOUNT = { email: 'admin@factoryfix.demo', password: 'FF-muJjFUva', name: 'Operations Admin' };

const SERVICE_CATALOG = [
  { id: 'elec', name: 'Electrical', icon: 'bi-lightning-charge', color: '#f59e0b', services: [
    { id: 'elec-panel', name: 'Panel & switchgear installation', desc: 'Install, upgrade and test LT/HT panels, MCCs and switchgear.' },
    { id: 'elec-cable', name: 'Cabling & wiring', desc: 'Power and control cabling, cable trays and terminations.' },
    { id: 'elec-motor', name: 'Motor installation & rewinding', desc: 'Install, align, rewind and test industrial motors.' },
    { id: 'elec-trafo', name: 'Transformer maintenance', desc: 'Oil testing, filtration, tap changer and bushing service.' },
    { id: 'elec-earth', name: 'Earthing & lightning protection', desc: 'Earth pits, resistance testing and lightning arrestors.' },
    { id: 'elec-light', name: 'Factory lighting', desc: 'High-bay LED lighting design and installation.' } ] },
  { id: 'mech', name: 'Mechanical', icon: 'bi-gear-wide-connected', color: '#3b82f6', services: [
    { id: 'mech-install', name: 'Machine installation & alignment', desc: 'Erection, levelling and laser alignment of machines.' },
    { id: 'mech-rotating', name: 'Pumps, compressors & gearboxes', desc: 'Overhaul and repair of rotating equipment.' },
    { id: 'mech-conveyor', name: 'Conveyor maintenance', desc: 'Belt, roller, drive and tracking repairs.' },
    { id: 'mech-boiler', name: 'Boiler maintenance', desc: 'Tube repair, burner tuning and safety valve service.' },
    { id: 'mech-bearing', name: 'Bearing & seal replacement', desc: 'Bearing change, mechanical seals and lubrication.' } ] },
  { id: 'inst', name: 'Instrumentation & Automation', icon: 'bi-cpu', color: '#8b5cf6', services: [
    { id: 'inst-cal', name: 'Instrument calibration', desc: 'Pressure, temperature, flow and level calibration with certificates.' },
    { id: 'inst-plc', name: 'PLC & SCADA programming', desc: 'Siemens, Allen-Bradley, Mitsubishi programming and fault finding.' },
    { id: 'inst-panel', name: 'Control panel building', desc: 'Design and build of control and VFD panels.' },
    { id: 'inst-valve', name: 'Sensor & control valve repair', desc: 'Transmitters, actuators and positioners.' } ] },
  { id: 'weld', name: 'Piping, Welding & Fabrication', icon: 'bi-fire', color: '#ef4444', services: [
    { id: 'weld-pipe', name: 'Pipe installation', desc: 'Process, steam and utility piping.' },
    { id: 'weld-weld', name: 'Welding (TIG, MIG, Arc)', desc: 'Qualified welders for carbon steel, SS and alloy.' },
    { id: 'weld-steel', name: 'Steel structure fabrication', desc: 'Platforms, sheds, supports and ducting.' },
    { id: 'weld-tank', name: 'Tank repair', desc: 'Storage tank inspection, repair and coating.' } ] },
  { id: 'hvac', name: 'HVAC & Refrigeration', icon: 'bi-snow', color: '#06b6d4', services: [
    { id: 'hvac-chiller', name: 'Chiller & AC maintenance', desc: 'Chiller, AHU and package unit service.' },
    { id: 'hvac-cold', name: 'Cold room installation', desc: 'Cold storage rooms and freezers for food plants.' },
    { id: 'hvac-duct', name: 'Ventilation & duct work', desc: 'Exhaust, fresh-air and duct installation.' } ] },
  { id: 'civil', name: 'Civil & Building', icon: 'bi-bricks', color: '#a16207', services: [
    { id: 'civil-found', name: 'Machine foundations', desc: 'Design and casting of machine foundations.' },
    { id: 'civil-floor', name: 'Factory floor repair', desc: 'Epoxy and concrete floor repair.' },
    { id: 'civil-paint', name: 'Painting & coating', desc: 'Industrial painting and anti-corrosion coating.' },
    { id: 'civil-insul', name: 'Insulation', desc: 'Hot and cold insulation of pipes and vessels.' } ] },
  { id: 'maint', name: 'Plant Maintenance', icon: 'bi-tools', color: '#10b981', services: [
    { id: 'maint-breakdown', name: 'Breakdown (emergency) repair', desc: 'A team on site fast when a line stops.' },
    { id: 'maint-pm', name: 'Preventive maintenance contract', desc: 'Scheduled visits to stop breakdowns before they happen.' },
    { id: 'maint-amc', name: 'Annual maintenance contract (AMC)', desc: 'One yearly contract covering all plant maintenance.' },
    { id: 'maint-shutdown', name: 'Plant shutdown / turnaround', desc: 'Planned shutdown with a large multi-trade team.' } ] },
  { id: 'test', name: 'Testing & Inspection', icon: 'bi-search', color: '#ec4899', services: [
    { id: 'test-thermo', name: 'Thermography (heat imaging)', desc: 'Find hot spots in panels and motors before they fail.' },
    { id: 'test-vib', name: 'Vibration analysis', desc: 'Predict bearing and alignment failures.' },
    { id: 'test-oil', name: 'Oil analysis', desc: 'Lab analysis of lubricants and transformer oil.' },
    { id: 'test-ndt', name: 'NDT (weld testing)', desc: 'UT, RT, MPI and DPT by certified inspectors.' },
    { id: 'test-energy', name: 'Energy audit', desc: 'Find where the plant wastes electricity and fuel.' } ] },
  { id: 'proj', name: 'Projects & Installation', icon: 'bi-diagram-3', color: '#6366f1', services: [
    { id: 'proj-line', name: 'New production line setup', desc: 'Full install of a new line, all trades.' },
    { id: 'proj-relocate', name: 'Machine relocation', desc: 'Dismantle, move and re-commission machines.' },
    { id: 'proj-revamp', name: 'Plant revamp & upgrade', desc: 'Upgrade old plant sections to new standards.' },
    { id: 'proj-comm', name: 'Commissioning', desc: 'Testing and start-up of new equipment.' } ] },
  { id: 'man', name: 'Manpower Supply', icon: 'bi-people', color: '#64748b', services: [
    { id: 'man-skilled', name: 'Skilled workers (daily / monthly)', desc: 'Electricians, fitters, welders on flexible terms.' },
    { id: 'man-super', name: 'Supervisors', desc: 'Experienced site supervisors and foremen.' },
    { id: 'man-hse', name: 'Safety officers (HSE)', desc: 'NEBOSH-qualified safety officers for your site.' } ] },
];

const CLIENTS = [
  { id: 'c1', name: 'Northstar Textiles', industry: 'Textile', contact: 'Usman Tariq', email: 'usman.tariq@northstar.demo', role: 'Maintenance Manager', phone: '+92 300 1112233',
    plants: [ { id: 'p1', name: 'Faisalabad Weaving Unit', city: 'Faisalabad', address: 'Sargodha Road, Faisalabad' },
              { id: 'p2', name: 'Lahore Dyeing Unit', city: 'Lahore', address: 'Sundar Industrial Estate, Lahore' } ] },
  { id: 'c2', name: 'Ravi Steel Works', industry: 'Steel', contact: 'Hamza Qureshi', email: 'hamza.qureshi@ravisteel.demo', role: 'Plant Head', phone: '+92 321 4445566',
    plants: [ { id: 'p3', name: 'Lahore Rolling Mill', city: 'Lahore', address: 'Kot Lakhpat, Lahore' } ] },
  { id: 'c3', name: 'GreenField Foods', industry: 'Food processing', contact: 'Sara Khan', email: 'sara.khan@greenfieldfoods.demo', role: 'Engineering Lead', phone: '+92 333 7778899',
    plants: [ { id: 'p4', name: 'Karachi Processing Plant', city: 'Karachi', address: 'Port Qasim, Karachi' },
              { id: 'p5', name: 'Multan Packing Plant', city: 'Multan', address: 'Industrial Estate, Multan' } ] },
  { id: 'c4', name: 'Margalla Cement', industry: 'Cement', contact: 'Imran Malik', email: 'imran.malik@margallacement.demo', role: 'Maintenance GM', phone: '+92 345 2223344',
    plants: [ { id: 'p6', name: 'Islamabad Grinding Unit', city: 'Islamabad', address: 'I-9 Industrial Area, Islamabad' } ] },
  { id: 'c5', name: 'Sindh Polymers', industry: 'Plastics', contact: 'Ayesha Siddiqui', email: 'ayesha.siddiqui@sindhpolymers.demo', role: 'Operations Manager', phone: '+92 302 5556677',
    plants: [ { id: 'p7', name: 'Karachi Extrusion Plant', city: 'Karachi', address: 'SITE Area, Karachi' } ] },
];

// [id, name, trade, categories, city, status, rating, jobsDone, certs [name, daysToExpiry]]
const EMPLOYEE_ROWS = [
  ['e1', 'Bilal Ahmed', 'Electrical Engineer', ['elec', 'test'], 'Lahore', 'available', 4.8, 126, [['PEC Registration', 410], ['HV Safety Authorisation', 22]]],
  ['e2', 'Kamran Shah', 'Electrician', ['elec'], 'Faisalabad', 'on_job', 4.6, 211, [['Electrical Safety (LOTO)', 180]]],
  ['e3', 'Ali Raza', 'Mechanical Engineer', ['mech', 'maint'], 'Lahore', 'available', 4.7, 98, [['PEC Registration', 300]]],
  ['e4', 'Fahad Iqbal', 'Fitter / Millwright', ['mech', 'maint'], 'Karachi', 'available', 4.5, 174, [['Rigging & Lifting', 95]]],
  ['e5', 'Zainab Hussain', 'Instrumentation Engineer', ['inst'], 'Lahore', 'on_job', 4.9, 87, [['Siemens S7 Certified', 520], ['PEC Registration', 260]]],
  ['e6', 'Naveed Akhtar', 'Instrument Technician', ['inst'], 'Karachi', 'available', 4.4, 143, [['Calibration Level 2', -12]]],
  ['e7', 'Rashid Mehmood', 'Welder', ['weld'], 'Karachi', 'on_job', 4.6, 260, [['ASME IX Welder Qualification', 140]]],
  ['e8', 'Shahid Nawaz', 'Pipe Fitter', ['weld'], 'Lahore', 'available', 4.3, 155, [['Working at Height', 60]]],
  ['e9', 'Omer Farooq', 'HVAC Technician', ['hvac'], 'Karachi', 'available', 4.7, 119, [['Refrigerant Handling', 330]]],
  ['e10', 'Asad Javed', 'Civil Engineer', ['civil', 'proj'], 'Islamabad', 'available', 4.5, 64, [['PEC Registration', 200]]],
  ['e11', 'Hina Aslam', 'NDT Inspector', ['test', 'weld'], 'Lahore', 'available', 4.9, 92, [['ASNT Level II (UT, RT)', 15]]],
  ['e12', 'Tariq Mahmood', 'Project Engineer', ['proj', 'maint', 'mech'], 'Lahore', 'on_job', 4.6, 58, [['PMP', 600]]],
  ['e13', 'Saad Butt', 'HSE Officer', ['man'], 'Lahore', 'available', 4.8, 77, [['NEBOSH IGC', 700]]],
  ['e14', 'Junaid Anwar', 'Electrician', ['elec'], 'Karachi', 'available', 4.2, 188, [['Electrical Safety (LOTO)', 45]]],
  ['e15', 'Waqas Ali', 'Electrician', ['elec'], 'Multan', 'available', 4.5, 132, [['Electrical Safety (LOTO)', 250]]],
  ['e16', 'Usama Khalid', 'Mechanical Engineer', ['mech', 'maint'], 'Karachi', 'on_job', 4.7, 105, [['PEC Registration', 380]]],
  ['e17', 'Imtiaz Hussain', 'Fitter / Millwright', ['mech'], 'Faisalabad', 'available', 4.4, 199, [['Rigging & Lifting', 210]]],
  ['e18', 'Adeel Shafiq', 'Instrument Technician', ['inst'], 'Lahore', 'leave', 4.6, 121, [['Calibration Level 2', 90]]],
  ['e19', 'Nadeem Sarwar', 'Welder', ['weld'], 'Lahore', 'available', 4.5, 230, [['ASME IX Welder Qualification', 25]]],
  ['e20', 'Faisal Rehman', 'HVAC Technician', ['hvac'], 'Lahore', 'available', 4.3, 98, [['Refrigerant Handling', 150]]],
  ['e21', 'Mubashir Khan', 'Electrical Engineer', ['elec', 'proj'], 'Karachi', 'available', 4.7, 81, [['PEC Registration', 365]]],
  ['e22', 'Yasir Arafat', 'Electrician', ['elec'], 'Islamabad', 'on_job', 4.4, 167, [['Electrical Safety (LOTO)', 120]]],
  ['e23', 'Kashif Mirza', 'Mechanical Engineer', ['mech', 'maint'], 'Multan', 'available', 4.6, 72, [['PEC Registration', 240]]],
  ['e24', 'Sana Tahir', 'Instrumentation Engineer', ['inst'], 'Karachi', 'available', 4.8, 69, [['Allen-Bradley Certified', 410]]],
  ['e25', 'Arslan Haider', 'Pipe Fitter', ['weld'], 'Karachi', 'leave', 4.2, 140, [['Working at Height', -5]]],
  ['e26', 'Rizwan Ashraf', 'Fitter / Millwright', ['mech', 'maint'], 'Islamabad', 'available', 4.5, 186, [['Rigging & Lifting', 75]]],
  ['e27', 'Ahmed Nisar', 'NDT Inspector', ['test'], 'Karachi', 'available', 4.6, 88, [['ASNT Level II (MT, PT)', 300]]],
  ['e28', 'Hassan Raza', 'Civil Engineer', ['civil'], 'Lahore', 'available', 4.4, 51, [['PEC Registration', 410]]],
  ['e29', 'Moiz Uddin', 'HSE Officer', ['man'], 'Karachi', 'on_job', 4.7, 66, [['NEBOSH IGC', 500]]],
  ['e30', 'Danish Saleem', 'Electrician', ['elec'], 'Lahore', 'available', 4.6, 203, [['Electrical Safety (LOTO)', 330]]],
];

function buildEmployees() {
  return EMPLOYEE_ROWS.map(([id, name, trade, skills, city, status, rating, jobs, certs], i) => ({
    id, name, trade, skills, city, status, rating, jobs,
    email: name.toLowerCase().replace(/\s+/g, '.') + '@factoryfix.demo',
    phone: '+92 3' + String(10 + i).padStart(2, '0') + ' ' + String(1000000 + i * 7919).slice(0, 7),
    experience: 3 + (i * 7) % 15,
    certs: certs.map(([n, d]) => ({ name: n, expires: daysFromNow(d) })),
  }));
}

function ev(at, status, by, note) { return { at, status, by, note: note || '' }; }

function buildRequests() {
  return [
    { id: 'FF-1004', clientId: 'c1', plantId: 'p2', serviceId: 'elec-panel', custom: false, urgency: 'Urgent',
      description: 'New 400A MCC panel for the dyeing line extension. Panel is on site; needs installation, cabling and testing.',
      date: daysFromNow(1), people: 1, status: 'assigned', assigned: ['e1'], createdAt: hoursAgo(5),
      attachments: ['mcc-single-line.pdf'],
      history: [ev(hoursAgo(5), 'new', 'Usman Tariq'), ev(hoursAgo(3), 'assigned', 'Admin', 'Assigned to Bilal Ahmed')],
      messages: [{ from: 'Usman Tariq', role: 'client', text: 'Panel arrived yesterday, please bring the testing kit.', at: hoursAgo(4) }] },
    { id: 'FF-1007', clientId: 'c2', plantId: 'p3', serviceId: 'test-thermo', custom: false, urgency: 'Normal',
      description: 'Quarterly thermography of main LT panels and 6 large motors in the rolling mill.',
      date: daysFromNow(2), people: 1, status: 'accepted', assigned: ['e1'], createdAt: hoursAgo(30),
      attachments: [],
      history: [ev(hoursAgo(30), 'new', 'Hamza Qureshi'), ev(hoursAgo(26), 'assigned', 'Admin', 'Assigned to Bilal Ahmed'), ev(hoursAgo(20), 'accepted', 'Bilal Ahmed')],
      messages: [] },
    { id: 'FF-1008', clientId: 'c1', plantId: 'p1', serviceId: null, custom: true, category: 'mech', urgency: 'Urgent',
      title: 'Steam leak in stenter machine heat exchanger',
      description: 'Heat exchanger on stenter #3 is leaking steam at the flange. Not sure if it needs welding or a gasket change. Machine is running at half speed.',
      date: daysFromNow(1), people: 2, status: 'new', assigned: [], createdAt: hoursAgo(2),
      attachments: ['leak-photo-1.jpg', 'leak-photo-2.jpg'],
      history: [ev(hoursAgo(2), 'new', 'Usman Tariq', 'Custom request')], messages: [] },
    { id: 'FF-1009', clientId: 'c3', plantId: 'p4', serviceId: 'maint-breakdown', custom: false, urgency: 'Emergency',
      description: 'Main air compressor tripped on high temperature. Packing line is stopped.',
      date: daysFromNow(0), people: 2, status: 'new', assigned: [], createdAt: hoursAgo(1),
      attachments: ['compressor-alarm.jpg'],
      history: [ev(hoursAgo(1), 'new', 'Sara Khan')], messages: [] },
    { id: 'FF-1010', clientId: 'c2', plantId: 'p3', serviceId: 'test-vib', custom: false, urgency: 'Normal',
      description: 'Vibration check on the main mill gearbox. Operators hear a new noise.',
      date: daysFromNow(4), people: 1, status: 'review', assigned: [], createdAt: hoursAgo(20),
      attachments: [],
      history: [ev(hoursAgo(20), 'new', 'Hamza Qureshi'), ev(hoursAgo(18), 'review', 'Admin', 'Checking analyser availability')], messages: [] },
    { id: 'FF-1003', clientId: 'c1', plantId: 'p2', serviceId: 'inst-plc', custom: false, urgency: 'Urgent',
      description: 'PLC on jet dyeing machine #2 shows communication fault with HMI. Recipe cannot be loaded.',
      date: daysFromNow(-1), people: 1, status: 'completed', assigned: ['e5'], createdAt: hoursAgo(50),
      attachments: [],
      history: [ev(hoursAgo(50), 'new', 'Usman Tariq'), ev(hoursAgo(48), 'assigned', 'Admin', 'Assigned to Zainab Hussain'), ev(hoursAgo(47), 'accepted', 'Zainab Hussain'),
                ev(hoursAgo(30), 'on_way', 'Zainab Hussain'), ev(hoursAgo(29), 'in_progress', 'Zainab Hussain'), ev(hoursAgo(26), 'completed', 'Zainab Hussain')],
      report: { by: 'e5', at: hoursAgo(26), work: 'Replaced faulty Profibus connector and updated HMI driver. Loaded and tested 12 recipes with the operator.', hours: 3, parts: 'Profibus connector x1', photos: ['plc-before.jpg', 'plc-after.jpg'], signedBy: 'Usman Tariq', signature: null },
      messages: [{ from: 'Zainab Hussain', role: 'employee', text: 'Fault fixed, please confirm from your side.', at: hoursAgo(26) }] },
    { id: 'FF-1001', clientId: 'c1', plantId: 'p1', serviceId: 'elec-motor', custom: false, urgency: 'Urgent',
      description: '75 kW loom motor burnt. Needs rewinding and re-installation.',
      date: daysFromNow(0), people: 1, status: 'in_progress', assigned: ['e2'], createdAt: hoursAgo(28),
      attachments: [],
      history: [ev(hoursAgo(28), 'new', 'Usman Tariq'), ev(hoursAgo(26), 'assigned', 'Admin', 'Assigned to Kamran Shah'), ev(hoursAgo(25), 'accepted', 'Kamran Shah'),
                ev(hoursAgo(6), 'on_way', 'Kamran Shah'), ev(hoursAgo(5), 'in_progress', 'Kamran Shah')], messages: [] },
    { id: 'FF-1002', clientId: 'c4', plantId: 'p6', serviceId: 'maint-pm', custom: false, urgency: 'Normal',
      description: 'Monthly preventive maintenance visit under contract: mill drives and separators.',
      date: daysFromNow(0), people: 2, status: 'in_progress', assigned: ['e22', 'e12'], createdAt: hoursAgo(72),
      attachments: [],
      history: [ev(hoursAgo(72), 'new', 'Contract schedule', 'Auto-created from AMC'), ev(hoursAgo(70), 'assigned', 'Admin', 'Assigned to Yasir Arafat, Tariq Mahmood'),
                ev(hoursAgo(68), 'accepted', 'Yasir Arafat'), ev(hoursAgo(4), 'in_progress', 'Yasir Arafat')], messages: [] },
    { id: 'FF-1005', clientId: 'c5', plantId: 'p7', serviceId: 'weld-weld', custom: false, urgency: 'Normal',
      description: 'Repair cracked support frame of extruder #1 (carbon steel).',
      date: daysFromNow(-1), people: 1, status: 'on_hold', assigned: ['e7'], createdAt: hoursAgo(60),
      attachments: [],
      history: [ev(hoursAgo(60), 'new', 'Ayesha Siddiqui'), ev(hoursAgo(55), 'assigned', 'Admin', 'Assigned to Rashid Mehmood'), ev(hoursAgo(54), 'accepted', 'Rashid Mehmood'),
                ev(hoursAgo(30), 'in_progress', 'Rashid Mehmood'), ev(hoursAgo(28), 'on_hold', 'Rashid Mehmood', 'Waiting for client to stop the extruder')], messages: [] },
    { id: 'FF-1006', clientId: 'c3', plantId: 'p4', serviceId: 'hvac-cold', custom: false, urgency: 'Normal',
      description: 'Install 2 new cold rooms (-18°C) for frozen products.',
      date: daysFromNow(-6), people: 2, status: 'closed', assigned: ['e9'], createdAt: hoursAgo(240), rating: 4, ratingComment: 'Good work, finished one day late.',
      attachments: [],
      history: [ev(hoursAgo(240), 'new', 'Sara Khan'), ev(hoursAgo(236), 'assigned', 'Admin'), ev(hoursAgo(230), 'accepted', 'Omer Farooq'), ev(hoursAgo(200), 'in_progress', 'Omer Farooq'),
                ev(hoursAgo(130), 'completed', 'Omer Farooq'), ev(hoursAgo(120), 'closed', 'Sara Khan', 'Rated 4/5')],
      report: { by: 'e9', at: hoursAgo(130), work: 'Installed and commissioned two cold rooms. Pull-down test to -18°C passed.', hours: 46, parts: 'Supplied by client', photos: [], signedBy: 'Sara Khan', signature: null },
      messages: [] },
    { id: 'FF-0995', clientId: 'c1', plantId: 'p2', serviceId: 'elec-trafo', custom: false, urgency: 'Normal',
      description: 'Annual transformer oil test and filtration, 1000 kVA.',
      date: daysFromNow(-12), people: 1, status: 'closed', assigned: ['e1'], createdAt: hoursAgo(400), rating: 5, ratingComment: 'Very professional, clear report.',
      attachments: [],
      history: [ev(hoursAgo(400), 'new', 'Usman Tariq'), ev(hoursAgo(398), 'assigned', 'Admin'), ev(hoursAgo(397), 'accepted', 'Bilal Ahmed'), ev(hoursAgo(300), 'in_progress', 'Bilal Ahmed'),
                ev(hoursAgo(292), 'completed', 'Bilal Ahmed'), ev(hoursAgo(280), 'closed', 'Usman Tariq', 'Rated 5/5')],
      report: { by: 'e1', at: hoursAgo(292), work: 'Oil BDV test 62 kV after filtration. Silica gel replaced.', hours: 8, parts: 'Silica gel 2 kg', photos: [], signedBy: 'Usman Tariq', signature: null },
      messages: [] },
    { id: 'FF-0998', clientId: 'c2', plantId: 'p3', serviceId: 'mech-rotating', custom: false, urgency: 'Urgent',
      description: 'Cooling water pump overhaul.',
      date: daysFromNow(-8), people: 1, status: 'closed', assigned: ['e3'], createdAt: hoursAgo(300), rating: 5, ratingComment: '',
      attachments: [],
      history: [ev(hoursAgo(300), 'new', 'Hamza Qureshi'), ev(hoursAgo(296), 'assigned', 'Admin'), ev(hoursAgo(295), 'accepted', 'Ali Raza'), ev(hoursAgo(280), 'completed', 'Ali Raza'), ev(hoursAgo(270), 'closed', 'Hamza Qureshi', 'Rated 5/5')],
      report: { by: 'e3', at: hoursAgo(280), work: 'Replaced impeller wear ring and mechanical seal. Vibration within limits.', hours: 7, parts: 'Mechanical seal, wear ring', photos: [], signedBy: 'Hamza Qureshi', signature: null },
      messages: [] },
  ];
}

const CONTRACTS = [
  { id: 'AMC-21', clientId: 'c1', title: 'Electrical AMC — Lahore Dyeing Unit', plantId: 'p2', start: daysFromNow(-120), end: daysFromNow(245), visitsDone: 4, visitsTotal: 12, nextVisit: daysFromNow(9) },
  { id: 'AMC-22', clientId: 'c1', title: 'Preventive maintenance — Faisalabad Weaving Unit', plantId: 'p1', start: daysFromNow(-60), end: daysFromNow(305), visitsDone: 2, visitsTotal: 12, nextVisit: daysFromNow(3) },
  { id: 'AMC-17', clientId: 'c4', title: 'Mechanical & electrical AMC', plantId: 'p6', start: daysFromNow(-200), end: daysFromNow(165), visitsDone: 7, visitsTotal: 12, nextVisit: daysFromNow(26) },
  { id: 'AMC-19', clientId: 'c3', title: 'HVAC & cold chain AMC', plantId: 'p4', start: daysFromNow(-90), end: daysFromNow(275), visitsDone: 3, visitsTotal: 12, nextVisit: daysFromNow(12) },
];

function seedState() {
  return {
    v: 3,
    session: null,
    seq: 1011,
    catalog: JSON.parse(JSON.stringify(SERVICE_CATALOG)).map(c => ({ ...c, services: c.services.map(s => ({ ...s, active: true })) })),
    clients: JSON.parse(JSON.stringify(CLIENTS)),
    employees: buildEmployees(),
    requests: buildRequests(),
    contracts: JSON.parse(JSON.stringify(CONTRACTS)),
    notifications: [
      { to: 'admin', text: 'Emergency: GreenField Foods — compressor breakdown', link: '#/request/FF-1009', at: hoursAgo(1), read: false },
      { to: 'admin', text: 'New custom request from Northstar Textiles', link: '#/request/FF-1008', at: hoursAgo(2), read: false },
      { to: 'emp:e1', text: 'New job assigned: Panel installation at Lahore Dyeing Unit', link: '#/job/FF-1004', at: hoursAgo(3), read: false },
      { to: 'client:c1', text: 'FF-1003 completed — please confirm and rate', link: '#/request/FF-1003', at: hoursAgo(26), read: false },
    ],
  };
}
