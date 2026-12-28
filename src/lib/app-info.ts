/* Each portal installs on a phone as its own app, so an engineer's icon opens the engineer portal. */
import type { Metadata, MetadataRoute, Viewport } from 'next';
import type { Role } from './format';

const APPS: Record<Role, { name: string; short: string; description: string; shortcuts: [string, string][] }> = {
  client: { name: 'Desconservices', short: 'Desconservices', description: 'Request engineers for your plant and follow every job.', shortcuts: [['Request a service', '/client/services'], ['My requests', '/client/requests']] },
  employee: { name: 'Desconservices Jobs', short: 'Descon Jobs', description: 'Your jobs, site details and reports.', shortcuts: [['My jobs', '/employee'], ['Job history', '/employee/history']] },
  admin: { name: 'Desconservices Office', short: 'Descon Office', description: 'Requests, workforce and clients in one place.', shortcuts: [['Requests', '/admin/requests'], ['Workforce', '/admin/workforce']] },
};
export const isPortal = (v: string): v is Role => Object.hasOwn(APPS, v);

export function portalManifest(role: Role): MetadataRoute.Manifest {
  const a = APPS[role];
  return {
    id: `/${role}`, name: a.name, short_name: a.short, description: a.description,
    start_url: `/${role}`,
    scope: `/${role}`, // files open outside the scope, so the phone shows them with its own "Done" button
    display: 'standalone', orientation: 'portrait', lang: 'en', categories: ['business', 'productivity'],
    background_color: '#f8f7fa', theme_color: '#ffffff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
    shortcuts: a.shortcuts.map(([name, url]) => ({ name, url, icons: [{ src: '/icon-192.png', sizes: '192x192' }] })),
  };
}

export const portalMetadata = (role: Role): Metadata => ({
  manifest: `/app-manifest/${role}`,
  applicationName: APPS[role].name,
  appleWebApp: { capable: true, title: APPS[role].short, statusBarStyle: 'default' },
  formatDetection: { telephone: false },
});

export const appViewport: Viewport = {
  width: 'device-width', initialScale: 1,
  viewportFit: 'cover',                  // draw behind the notch; the styles keep content clear of it
  interactiveWidget: 'resizes-content',  // the keyboard pushes the message box up instead of covering it
  themeColor: '#ffffff',
};
