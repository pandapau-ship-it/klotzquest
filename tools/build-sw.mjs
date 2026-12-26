// Schreibt sw.js mit der Liste aller App-Dateien und einer Version aus deren Inhalt.
// Nach jeder Änderung an der App ausführen: npm run sw
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
export function build() {
  const files = ['index.html', 'manifest.webmanifest'];
  for (const dir of ['css', 'js', 'assets', 'vendor']) for (const f of readdirSync(root + dir, { recursive: true, withFileTypes: true })) {
    if (f.isFile() && !f.name.includes('LICENSE')) files.push(`${f.parentPath}/${f.name}`.slice(root.length));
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
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('klotzquest-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(root + 'sw.js', build());
