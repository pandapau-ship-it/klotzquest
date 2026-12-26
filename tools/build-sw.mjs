// Schreibt sw.js mit der Liste aller App-Dateien und einer Version aus deren Inhalt.
// Die Sprachpakete (assets/stimme/*.bin) lädt js/stimme.js selbst nach.
// Nach jeder Änderung an der App ausführen: npm run sw
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
export function build() {
  const files = ['index.html', 'manifest.webmanifest'];
  for (const dir of ['css', 'js', 'assets', 'vendor']) for (const f of readdirSync(root + dir, { recursive: true, withFileTypes: true })) {
    if (f.isFile() && !f.name.includes('LICENSE') && !f.name.endsWith('.bin')) files.push(`${f.parentPath}/${f.name}`.slice(root.length));
  }
  files.sort();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(readFileSync(root + f));
  return `// Automatisch erzeugt von tools/build-sw.mjs. Nicht von Hand ändern.
const CACHE = 'klotzquest-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(['./', ...files], null, 1)};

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
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(root + 'sw.js', build());
