/* ============================================================
   BolBill — offline shell service worker
   Cache-first for the app shell, network-first afterwards so a
   deployed update is picked up on the next visit.
   ============================================================ */
const CACHE = 'bolbill-v9';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/util.js',
  './js/i18n.js',
  './js/data.js',
  './js/parser.js',
  './js/tools.js',
  './js/orchestrator.js',
  './js/app.js',
  './js/pwa.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((path) =>
        new Request(new URL(path, self.location).href, { cache: 'reload' })
      )))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) {
        // refresh the cache in the background, never block the paint
        fetch(req)
          .then((res) => res.ok && caches.open(CACHE).then((c) => c.put(req, res.clone())))
          .catch(() => {});
        return hit;
      }
      return fetch(req)
        .then((res) => {
          if (res.ok && req.url.startsWith(self.location.origin)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
