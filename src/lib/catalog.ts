/* Choices and pictures for the service catalogue (safe for server and browser code). */

/** Services behind fixed buttons in the client portal. They can be switched off or renamed, but not deleted. */
export const CORE_SERVICES: Record<string, string> = {
  'maint-breakdown': 'the Emergency breakdown button',
  'maint-amc': 'the “Ask for an AMC quote” button',
};

export const DURATIONS = ['A few hours', 'Half a day', '1 day', '2–3 days', 'About a week', '2–4 weeks', 'More than a month', 'Agreed after a site visit'];

export const CATEGORY_ICONS = ['bi-lightning-charge', 'bi-gear-wide-connected', 'bi-cpu', 'bi-fire', 'bi-snow', 'bi-bricks', 'bi-tools', 'bi-search', 'bi-diagram-3', 'bi-people',
  'bi-wrench-adjustable', 'bi-hammer', 'bi-droplet', 'bi-water', 'bi-wind', 'bi-sun', 'bi-fuel-pump', 'bi-truck', 'bi-boxes', 'bi-cone-striped', 'bi-shield-check', 'bi-paint-bucket', 'bi-router', 'bi-recycle', 'bi-clipboard-check', 'bi-mortarboard', 'bi-rulers', 'bi-building'];
export const CATEGORY_COLORS = ['#01549b', '#3b82f6', '#06b6d4', '#10b981', '#a16207', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#6366f1', '#64748b', '#0f766e'];

/* Everything with a built-in picture. HVAC and Civil are no longer offered; their pictures stay for old requests. */
const CATEGORY_IDS = ['bclean', 'bassess', 'instr', 'repair', 'beng', 'cond', 'water', 'elec', 'mech', 'inst', 'weld', 'hvac', 'civil', 'maint', 'test', 'proj', 'man'];
const SERVICE_IDS = ['bclean-chem', 'bclean-mech', 'bassess-health', 'bassess-thick', 'bassess-cert', 'instr-repair', 'instr-install', 'repair-valve', 'repair-pipe', 'repair-ei', 'beng-auto', 'beng-reverse', 'beng-capacity', 'cond-install', 'cond-upgrade', 'water-chem',
  'elec-panel', 'elec-cable', 'elec-motor', 'elec-trafo', 'elec-earth', 'elec-light', 'mech-install', 'mech-rotating', 'mech-conveyor', 'mech-boiler', 'mech-bearing',
  'inst-cal', 'inst-plc', 'inst-panel', 'inst-valve', 'weld-pipe', 'weld-weld', 'weld-steel', 'weld-tank', 'hvac-chiller', 'hvac-cold', 'hvac-duct', 'civil-found', 'civil-floor', 'civil-paint', 'civil-insul',
  'maint-breakdown', 'maint-pm', 'maint-amc', 'maint-shutdown', 'test-thermo', 'test-vib', 'test-oil', 'test-ndt', 'test-energy', 'proj-line', 'proj-relocate', 'proj-revamp', 'proj-comm', 'man-skilled', 'man-super', 'man-hse'];
export const CUSTOM_IMAGE = '/logos/logo-custom.webp';

const resolve = (image: string | null | undefined, builtIn: string | null) => (image === '' ? null : image ? `/api/catalog/${image}` : builtIn);
/** Picture of a category or service: the uploaded one, else the built-in one, else null (icon and colour are shown). */
export const categoryImage = (id: string, image?: string | null) => resolve(image, CATEGORY_IDS.includes(id) ? `/logos/logo-${id}.webp` : null);
export const serviceImage = (id: string, image?: string | null) => resolve(image, SERVICE_IDS.includes(id) ? `/logos/svc-${id}.webp` : null);

/** Why a service must stay, or undefined when it can be deleted. The action checks the same again. */
export const keepReason = (id: string, requests: number) => CORE_SERVICES[id] ? `Used by ${CORE_SERVICES[id]}, so it can’t be deleted. Switch it off to hide it.`
  : requests ? `Used in ${requests} ${requests === 1 ? 'request' : 'requests'}, so it can’t be deleted. Switch it off to hide it.` : undefined;
