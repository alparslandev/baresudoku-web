const CACHE = 'bs-{{HASH}}';
const FILES = ['/', '/app.js', '/weekly.json', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/games/sudoku.webp', '/games/cat.webp', '/games/solitaire.webp', '/games/meow.webp'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/stats')) return;
  if (e.request.mode !== 'navigate') {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
    return;
  }
  e.respondWith(caches.match(url.pathname).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(url.pathname, copy));
    }
    return res;
  }).catch(() => caches.match('/'))));
});
