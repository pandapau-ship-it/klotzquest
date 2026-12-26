// Automatisch erzeugt von tools/build-sw.mjs. Nicht von Hand ändern.
const CACHE = 'klotzquest-c79bb34d17ab';
const FILES = [
 "./",
 "assets/arena.webp",
 "assets/bonus-holz.webp",
 "assets/bonus-lauf.webp",
 "assets/eis.webp",
 "assets/fabrik.webp",
 "assets/icon-192.png",
 "assets/icon-512.png",
 "assets/insel.webp",
 "assets/level/eis-burg.webp",
 "assets/level/eis-huepfen.webp",
 "assets/level/eis-rakete.webp",
 "assets/level/eis-riese.webp",
 "assets/level/fabrik-haus.webp",
 "assets/level/fabrik-rakete.webp",
 "assets/level/fabrik-riese.webp",
 "assets/level/fabrik-tore.webp",
 "assets/level/insel-haus.webp",
 "assets/level/insel-huepfen.webp",
 "assets/level/insel-riese.webp",
 "assets/level/insel-tore.webp",
 "assets/level/turm-rennen.webp",
 "assets/level/turm-tiere.webp",
 "assets/level/turm-tore.webp",
 "assets/level/turm-turm.webp",
 "assets/level/vulkan-burg.webp",
 "assets/level/vulkan-riese.webp",
 "assets/level/vulkan-tore.webp",
 "assets/level/vulkan-turm.webp",
 "assets/level/zucker-rennen.webp",
 "assets/level/zucker-riese.webp",
 "assets/level/zucker-tiere.webp",
 "assets/level/zucker-tore.webp",
 "assets/turm.webp",
 "assets/vulkan.webp",
 "assets/zucker.webp",
 "css/app.css",
 "index.html",
 "js/app.js",
 "js/badges.js",
 "js/chopper.js",
 "js/effekte.js",
 "js/items.js",
 "js/rng.js",
 "js/rounds.js",
 "js/runner.js",
 "js/scene-kit.js",
 "js/scenes-drin.js",
 "js/scenes.js",
 "js/screens/bonus.js",
 "js/screens/grund.js",
 "js/screens/hub.js",
 "js/screens/koennen.js",
 "js/screens/parents.js",
 "js/screens/play.js",
 "js/screens/test.js",
 "js/sound.js",
 "js/stage.js",
 "js/stats.js",
 "js/store.js",
 "js/subjects/index.js",
 "js/subjects/mathe/auswahl.js",
 "js/subjects/mathe/beispiel.js",
 "js/subjects/mathe/diagnose.js",
 "js/subjects/mathe/generators.js",
 "js/subjects/mathe/grund.js",
 "js/subjects/mathe/index.js",
 "js/subjects/mathe/zahlwort.js",
 "js/ui/dom.js",
 "js/ui/example.js",
 "js/ui/task.js",
 "js/ui/views.js",
 "js/ui/wahl.js",
 "js/update.js",
 "manifest.webmanifest",
 "vendor/montserrat.woff2",
 "vendor/three.js"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(async (keys) => {
    const alt = keys.filter((k) => k.startsWith('klotzquest-') && k !== CACHE);
    await Promise.all(alt.map((k) => caches.delete(k)));
    await self.clients.claim();
    if (alt.length) neuLaden();
  }));
});
// Offene Seiten laden sich nach einem Update selbst neu (js/update.js) und melden sich hier.
// Ganz alte Seiten können das noch nicht: Antworten sie nicht, werden sie von hier aus neu geladen.
async function neuLaden() {
  for (const c of await self.clients.matchAll({ type: 'window' })) {
    const { port1, port2 } = new MessageChannel();
    const warten = setTimeout(() => c.navigate('./').catch(() => {}), 1500);
    port1.onmessage = () => clearTimeout(warten);
    c.postMessage('update', [port2]);
  }
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
