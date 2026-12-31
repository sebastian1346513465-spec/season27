// Fresh copy when online, last good copy when not.
const C = 's27-v3';
const FILES = ['./', 'styles.css', 'manifest.webmanifest', 'js/app.js', 'js/core.js', 'js/art.js', 'js/goo.js', 'js/play.js', 'js/content.js', 'js/coach.js', 'js/sync.js', 'vendor/peerjs.min.js', 'fonts/onest.woff2', 'icons/icon-192.png', ...['drop', 'koi', 'jelly', 'manta', 'serpent', 'dragon', 'shark', 'skull', 'sc-dust', 'sc-stars', 'sc-rain', 'sc-snow', 'sc-warp', 'fin-ruby', 'fin-gold', 'fin-mercury', 'fin-glass', 'fin-obsidian', 'fin-pearl', 'fin-chrome'].map(n => `img/${n}.webp`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x.startsWith('s27-')).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
