// Automatisch erzeugt von tools/build-sw.mjs. Nicht von Hand ändern.
const CACHE = 'klotzquest-fd1bac1bf03d';
const FILES = [
 "./",
 "assets/arena.webp",
 "assets/eis.webp",
 "assets/fabrik.webp",
 "assets/icon-192.png",
 "assets/icon-512.png",
 "assets/insel.webp",
 "assets/turm.webp",
 "assets/vulkan.webp",
 "assets/zucker.webp",
 "css/app.css",
 "index.html",
 "js/app.js",
 "js/badges.js",
 "js/items.js",
 "js/rng.js",
 "js/rounds.js",
 "js/runner.js",
 "js/scenes.js",
 "js/screens/bonus.js",
 "js/screens/hub.js",
 "js/screens/parents.js",
 "js/screens/play.js",
 "js/screens/test.js",
 "js/sound.js",
 "js/stage.js",
 "js/stats.js",
 "js/store.js",
 "js/subjects/index.js",
 "js/subjects/mathe/beispiel.js",
 "js/subjects/mathe/diagnose.js",
 "js/subjects/mathe/generators.js",
 "js/subjects/mathe/index.js",
 "js/subjects/mathe/zahlwort.js",
 "js/ui/dom.js",
 "js/ui/example.js",
 "js/ui/task.js",
 "js/ui/views.js",
 "manifest.webmanifest",
 "vendor/montserrat.woff2",
 "vendor/three.js"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('klotzquest-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
