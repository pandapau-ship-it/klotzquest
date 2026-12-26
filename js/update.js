// Hält die App aktuell: sucht beim Öffnen und Zurückkehren nach einer neuen Version und lädt sie von selbst,
// aber nie mitten in einer Runde.
const sw = globalThis.navigator?.serviceWorker;
let reg = null, neu = false, zuletzt = 0, darf = () => false, melden = () => {};
let beruehrt = false; // solange niemand getippt hat, stört Neuladen auch in einer Runde nicht

export function start(darfNeuLaden, beiNeuer) {
  if (!sw) return;
  darf = darfNeuLaden;
  melden = beiNeuer;
  addEventListener('pointerdown', () => (beruehrt = true), { once: true, capture: true });
  const lief = !!sw.controller; // beim allerersten Besuch ist nichts zu erneuern
  sw.addEventListener('controllerchange', () => {
    neu = lief || neu;
    if (neu && !laden()) melden('bereit');
  });
  sw.addEventListener('message', (e) => e.ports[0]?.postMessage('macht die Seite selbst'));
  sw.startMessages();
  // Von allein sucht Chrome erst spät nach einer neuen Fassung, deshalb gleich nachfragen.
  sw.register('sw.js').then((r) => {
    reg = r;
    r.addEventListener('updatefound', () => lief && melden('laedt'));
    return suchen(true);
  }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) suchen().catch(() => {}); });
}

/** Lädt eine bereitliegende neue Version, wenn gerade nichts gestört wird. */
export function laden() {
  if (!neu || (beruehrt && !darf())) return false;
  neu = false;
  location.reload();
  return true;
}

export function suchen(sofort = false) {
  if (!reg || (!sofort && Date.now() - zuletzt < 60000)) return Promise.resolve();
  zuletzt = Date.now();
  return reg.update().catch(() => { throw new Error('offline'); });
}

/** Für den Knopf im Elternbereich: 'neu' (lädt gleich), 'aktuell' oder 'offline'. */
export async function pruefen() {
  if (!reg || !navigator.onLine) return 'offline';
  try {
    await suchen(true);
  } catch {
    return 'offline';
  }
  return reg.installing || reg.waiting || neu ? 'neu' : 'aktuell';
}

export async function version() {
  const keys = globalThis.caches ? await caches.keys() : [];
  return keys.filter((k) => k.startsWith('klotzquest-')).at(-1)?.slice(11, 17) ?? null;
}
