import type { MetadataRoute } from 'next';

/** Lets phones "Add to Home Screen" with the Desconservices name and icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Desconservices',
    short_name: 'Desconservices',
    description: 'Industrial workforce services — client, admin and engineer portals.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8f7fa',
    theme_color: '#7367f0',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
