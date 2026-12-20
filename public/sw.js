/* Shows a friendly page when there is no connection.
   Only the files below are stored on the phone. Pages, jobs and pictures are never stored, so nothing private stays behind. */
const CACHE = 'desconservices-offline-1';
const FILES = ['/offline.html', '/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('desconservices-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')));
  else if (new URL(e.request.url).pathname === '/icon-192.png') e.respondWith(fetch(e.request).catch(() => caches.match('/icon-192.png')));
});
