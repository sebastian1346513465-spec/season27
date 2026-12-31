// Fresh copy when online, last good copy when not.
const C = 's27-v5';
const FILES = ['./', 'styles.css', 'manifest.webmanifest', 'js/app.js', 'js/core.js', 'js/art.js', 'js/pets.js', 'js/sound.js', 'js/glass.js', 'js/scenes.js', 'js/onboard.js', 'js/play.js', 'js/content.js', 'js/coach.js', 'js/sync.js',  'fonts/onest.woff2', 'icons/icon-192.png', ...['fox', 'turtle', 'owl', 'shiba', 'butterfly', 'hummer', 'crow', 'dolphin', 'jelly', 'shark', 'orca', 'whale', 'jaguar', 'stag', 'wolf', 'trex', 'dragon', 'hellwolf', 'sc-dust', 'sc-stars', 'sc-rain', 'sc-snow', 'sc-fire', 'sc-aurora', 'sc-warp', 'fin-natural', 'fin-glass', 'fin-obsidian', 'fin-pearl', 'fin-mercury', 'fin-chrome', 'fin-ruby', 'fin-gold'].map(n => `img/${n}.webp`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => caches.open('s27-models-1')).then(c => c.addAll(['vendor/peerjs.min.js', 'vendor/three.min.js', 'pets/hellwolf.glb'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== 's27-models-1' && x.startsWith('s27-')).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  // Models and the 3D library never change under the same name, so the saved copy is used straight away.
  if (/\/(pets|vendor)\//.test(u.pathname)) return e.respondWith(caches.open('s27-models-1').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
