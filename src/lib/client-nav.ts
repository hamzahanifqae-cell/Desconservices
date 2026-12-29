/** The client portal's menu. `done`: finished jobs that wait for the client's answer. */
export const clientNav = (done = 0) => [
  { href: '/client', label: 'Dashboard', tab: 'Home', icon: 'bi-grid-1x2' },
  { href: '/client/services', label: 'Request a service', tab: 'Services', icon: 'bi-plus-square' },
  { href: '/client/requests', label: 'My requests', tab: 'Requests', icon: 'bi-card-checklist', badge: done, badgeClass: 'bg-warning text-dark' },
  { href: '/client/contracts', label: 'Maintenance contracts', short: 'Contracts', icon: 'bi-calendar2-check' },
  { href: '/client/profile', label: 'My profile', icon: 'bi-person-badge' },
];
