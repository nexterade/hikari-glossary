// Network-first for same-origin GET; cached copy is used only when offline.
const CACHE = 'glossary-0.4.0';
const SHELL = ['./', 'index.html', 'assets/style.css', 'assets/store.js', 'assets/engines.js', 'assets/fx.js', 'assets/i18n.js', 'assets/widgets.js', 'assets/app.js', 'favicon.svg', 'data/glossary.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('glossary-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = url.pathname.endsWith('glossary.json') ? url.pathname : e.request;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return r;
  }).catch(() => caches.match(key, { ignoreSearch: true })));
});
