/* ByTicket — service worker. Siempre intenta la versión nueva de internet
   y solo usa la caché si no hay conexión (así nunca se mezclan versiones).
   HECHO POR @BYALVARO__ */
const VERSION = 'byticket-v4';
const IMG = 'byticket-img-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname === 'api.github.com') return; // los datos van directos a GitHub
  // Fotos de productos y fuentes: caché primero (no cambian)
  if (/imgix\.net$/.test(url.hostname) || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    const name = /imgix/.test(url.hostname) ? IMG : VERSION;
    e.respondWith(caches.open(name).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit))));
    return;
  }
  if (url.origin !== location.origin) return;
  // App y catálogo: primero internet, si falla la caché
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req.mode === 'navigate' ? './' : req, cp)); }
    return r;
  }).catch(() => caches.open(VERSION).then(c => c.match(req.mode === 'navigate' ? './' : req).then(hit => hit || c.match(req, { ignoreSearch: true })))));
});
