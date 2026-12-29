/* Sample data for the Desconservices demo. All companies and people are fictional. */
/* eslint-disable */
export type CatalogCategory = { id: string; name: string; icon: string; color: string; services: { id: string; name: string; desc: string }[] };
export type SampleClient = { id: string; name: string; industry: string; contact: string; email: string; role: string; phone: string; plants: { id: string; name: string; city: string; address: string }[] };
export type EmployeeRow = [string, string, string, string[], string, string, number, number, [string, number][]];

export const SERVICE_CATALOG: CatalogCategory[] = [
  { id: 'bclean', name: 'Boiler cleaning', icon: 'bi-droplet', color: '#06b6d4', services: [
    { id: 'bclean-chem', name: 'Boiler chemical cleaning', desc: 'Removal of scale and deposits from the water side with chemicals.' },
    { id: 'bclean-mech', name: 'Boiler mechanical cleaning', desc: 'Tube brushing and removal of soot and scale by hand and machine.' } ] },
  { id: 'bassess', name: 'Boiler assessment', icon: 'bi-clipboard-check', color: '#01549b', services: [
    { id: 'bassess-health', name: 'Boiler health check', desc: 'Overall check of the boiler, its fittings and safety devices.' },
    { id: 'bassess-thick', name: 'Boiler hardness and thickness inspection', desc: 'Hardness and thickness readings of tubes, shell and drum.' },
    { id: 'bassess-cert', name: 'Third-party inspection and certification by the Boiler Board', desc: 'Boiler Board inspection and certificate, arranged for your boiler.' } ] },
  { id: 'instr', name: 'Instruments', icon: 'bi-rulers', color: '#8b5cf6', services: [
    { id: 'inst-cal', name: 'Instrument calibration', desc: 'Pressure, temperature, flow and level calibration with certificates.' },
    { id: 'instr-repair', name: 'Instrument repair', desc: 'Repair of gauges, transmitters, switches and controllers.' },
    { id: 'instr-install', name: 'Instrument installation', desc: 'Fitting, wiring and testing of new instruments.' } ] },
  { id: 'repair', name: 'Repairs and maintenance', icon: 'bi-wrench-adjustable', color: '#ef4444', services: [
    { id: 'repair-valve', name: 'Valve repair', desc: 'Repair of steam, water and safety valves.' },
    { id: 'repair-pipe', name: 'Piping repair', desc: 'Repair of leaking, worn or damaged steam and water pipes.' },
    { id: 'repair-ei', name: 'Electrical and instrumentation (E&I) repair and maintenance', desc: 'Fault finding, repair and upkeep of electrical and instrument systems.' } ] },
  { id: 'beng', name: 'Boiler engineering', icon: 'bi-fire', color: '#f59e0b', services: [
    { id: 'beng-auto', name: 'Boiler system automation', desc: 'Automatic control of burner, water level and steam pressure.' },
    { id: 'beng-reverse', name: 'Boiler reverse engineering', desc: 'Measuring and drawing existing boiler parts so they can be made again.' },
    { id: 'beng-capacity', name: 'Boiler capacity enhancement', desc: 'Changes to the boiler system for more steam output.' } ] },
  { id: 'cond', name: 'Condensate recovery', icon: 'bi-recycle', color: '#10b981', services: [
    { id: 'cond-install', name: 'Condensate recovery system installation', desc: 'New system that returns hot condensate to the boiler feed tank.' },
    { id: 'cond-upgrade', name: 'Condensate recovery system upgrade', desc: 'Improvement of an existing condensate system.' } ] },
  { id: 'water', name: 'Water quality', icon: 'bi-water', color: '#3b82f6', services: [
    { id: 'water-chem', name: 'Water chemistry inspection', desc: 'Testing of boiler, feed and cooling water with a report.' } ] },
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
    { id: 'inst-plc', name: 'PLC & SCADA programming', desc: 'Siemens, Allen-Bradley, Mitsubishi programming and fault finding.' },
    { id: 'inst-panel', name: 'Control panel building', desc: 'Design and build of control and VFD panels.' },
    { id: 'inst-valve', name: 'Sensor & control valve repair', desc: 'Transmitters, actuators and positioners.' } ] },
  { id: 'weld', name: 'Piping, Welding & Fabrication', icon: 'bi-fire', color: '#ef4444', services: [
    { id: 'weld-pipe', name: 'Pipe installation', desc: 'Process, steam and utility piping.' },
    { id: 'weld-weld', name: 'Welding (TIG, MIG, Arc)', desc: 'Qualified welders for carbon steel, SS and alloy.' },
    { id: 'weld-steel', name: 'Steel structure fabrication', desc: 'Platforms, sheds, supports and ducting.' },
    { id: 'weld-tank', name: 'Tank repair', desc: 'Storage tank inspection, repair and coating.' } ] },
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

export const CLIENTS: SampleClient[] = [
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

export const EMPLOYEE_ROWS: EmployeeRow[] = [
  ['e1', 'Bilal Ahmed', 'Electrical Engineer', ['elec', 'test'], 'Lahore', 'available', 4.8, 126, [['PEC Registration', 410], ['HV Safety Authorisation', 22]]],
  ['e2', 'Kamran Shah', 'Electrician', ['elec'], 'Faisalabad', 'on_job', 4.6, 211, [['Electrical Safety (LOTO)', 180]]],
  ['e3', 'Ali Raza', 'Mechanical Engineer', ['mech', 'maint'], 'Lahore', 'available', 4.7, 98, [['PEC Registration', 300]]],
  ['e4', 'Fahad Iqbal', 'Fitter / Millwright', ['mech', 'maint'], 'Karachi', 'available', 4.5, 174, [['Rigging & Lifting', 95]]],
  ['e5', 'Zainab Hussain', 'Instrumentation Engineer', ['inst'], 'Lahore', 'on_job', 4.9, 87, [['Siemens S7 Certified', 520], ['PEC Registration', 260]]],
  ['e6', 'Naveed Akhtar', 'Instrument Technician', ['inst'], 'Karachi', 'available', 4.4, 143, [['Calibration Level 2', -12]]],
  ['e7', 'Rashid Mehmood', 'Welder', ['weld'], 'Karachi', 'on_job', 4.6, 260, [['ASME IX Welder Qualification', 140]]],
  ['e8', 'Shahid Nawaz', 'Pipe Fitter', ['weld'], 'Lahore', 'available', 4.3, 155, [['Working at Height', 60]]],
  ['e9', 'Omer Farooq', 'HVAC Technician', ['mech', 'cond'], 'Karachi', 'available', 4.7, 119, [['Refrigerant Handling', 330]]],
  ['e10', 'Asad Javed', 'Civil Engineer', ['proj'], 'Islamabad', 'available', 4.5, 64, [['PEC Registration', 200]]],
  ['e11', 'Hina Aslam', 'NDT Inspector', ['test', 'weld'], 'Lahore', 'available', 4.9, 92, [['ASNT Level II (UT, RT)', 15]]],
  ['e12', 'Tariq Mahmood', 'Project Engineer', ['proj', 'maint', 'mech'], 'Lahore', 'on_job', 4.6, 58, [['PMP', 600]]],
  ['e13', 'Saad Butt', 'HSE Officer', ['man'], 'Lahore', 'available', 4.8, 77, [['NEBOSH IGC', 700]]],
  ['e14', 'Junaid Anwar', 'Electrician', ['elec'], 'Karachi', 'available', 4.2, 188, [['Electrical Safety (LOTO)', 45]]],
  ['e15', 'Waqas Ali', 'Electrician', ['elec'], 'Multan', 'available', 4.5, 132, [['Electrical Safety (LOTO)', 250]]],
  ['e16', 'Usama Khalid', 'Mechanical Engineer', ['mech', 'maint'], 'Karachi', 'on_job', 4.7, 105, [['PEC Registration', 380]]],
  ['e17', 'Imtiaz Hussain', 'Fitter / Millwright', ['mech'], 'Faisalabad', 'available', 4.4, 199, [['Rigging & Lifting', 210]]],
  ['e18', 'Adeel Shafiq', 'Instrument Technician', ['inst'], 'Lahore', 'leave', 4.6, 121, [['Calibration Level 2', 90]]],
  ['e19', 'Nadeem Sarwar', 'Welder', ['weld'], 'Lahore', 'available', 4.5, 230, [['ASME IX Welder Qualification', 25]]],
  ['e20', 'Faisal Rehman', 'HVAC Technician', ['mech', 'cond'], 'Lahore', 'available', 4.3, 98, [['Refrigerant Handling', 150]]],
  ['e21', 'Mubashir Khan', 'Electrical Engineer', ['elec', 'proj'], 'Karachi', 'available', 4.7, 81, [['PEC Registration', 365]]],
  ['e22', 'Yasir Arafat', 'Electrician', ['elec'], 'Islamabad', 'on_job', 4.4, 167, [['Electrical Safety (LOTO)', 120]]],
  ['e23', 'Kashif Mirza', 'Mechanical Engineer', ['mech', 'maint'], 'Multan', 'available', 4.6, 72, [['PEC Registration', 240]]],
  ['e24', 'Sana Tahir', 'Instrumentation Engineer', ['inst'], 'Karachi', 'available', 4.8, 69, [['Allen-Bradley Certified', 410]]],
  ['e25', 'Arslan Haider', 'Pipe Fitter', ['weld'], 'Karachi', 'leave', 4.2, 140, [['Working at Height', -5]]],
  ['e26', 'Rizwan Ashraf', 'Fitter / Millwright', ['mech', 'maint'], 'Islamabad', 'available', 4.5, 186, [['Rigging & Lifting', 75]]],
  ['e27', 'Ahmed Nisar', 'NDT Inspector', ['test'], 'Karachi', 'available', 4.6, 88, [['ASNT Level II (MT, PT)', 300]]],
  ['e28', 'Hassan Raza', 'Civil Engineer', ['proj'], 'Lahore', 'available', 4.4, 51, [['PEC Registration', 410]]],
  ['e29', 'Moiz Uddin', 'HSE Officer', ['man'], 'Karachi', 'on_job', 4.7, 66, [['NEBOSH IGC', 500]]],
  ['e30', 'Danish Saleem', 'Electrician', ['elec'], 'Lahore', 'available', 4.6, 203, [['Electrical Safety (LOTO)', 330]]],
];
