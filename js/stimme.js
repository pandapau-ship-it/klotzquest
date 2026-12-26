// Vorlesen mit der aufgenommenen Stimme. Fehlt eine Aufnahme oder kann das Gerät sie nicht laden, spricht die Gerätestimme.
// Die Aufnahmen liegen in Paketen (assets/stimme/*.bin). index.json sagt zu jedem Stück: Paket, Anfang, Länge.
import { stuecke, gesprochen } from './sprache.js';

const ORT = 'assets/stimme/', LAGER = 'klotz-stimme'; // eigener Speicher: App-Updates laden die Stimme nicht neu
let verzeichnis = null, quellen = [], uhren = [], lauf = 0;
const geladen = new Map();

const index = () => (verzeichnis ??= fetch(`${ORT}index.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).catch((e) => ((verzeichnis = null), Promise.reject(e))));
async function hole(name) {
  const url = ORT + name, lager = await globalThis.caches?.open(LAGER).catch(() => null), da = await lager?.match(url);
  if (da) return da.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  await lager?.put(url, r.clone()).catch(() => {}); // voller Speicher ist kein Grund zu schweigen
  return r.arrayBuffer();
}
function paket(name) {
  if (!geladen.has(name)) {
    if (geladen.size > 11) geladen.delete(geladen.keys().next().value);
    geladen.set(name, hole(name).catch((e) => (geladen.delete(name), Promise.reject(e))));
  }
  return geladen.get(name);
}

export function still() {
  lauf++;
  uhren.forEach(clearTimeout);
  for (const q of quellen) try { q.stop(); } catch { /* lief noch nicht */ }
  quellen = [];
  uhren = [];
}

/** Spricht mehrere Texte nacheinander. onpart(i) meldet, welcher dran ist, am Ende -1. Wirft, wenn etwas fehlt. */
export async function sprich(texte, ctx, ziel, onpart) {
  still();
  const ich = lauf, { pakete, stuecke: wo } = await index();
  const plan = texte.flatMap((t, i) => stuecke(t).map((s, k) => ({ i: k ? -1 : i, s, da: wo[s] })));
  const fehlt = plan.find((x) => !x.da);
  if (fehlt) throw new Error(`Keine Aufnahme: ${fehlt.s}`);
  const toene = await Promise.all(plan.map(async ({ da: [p, von, lang] }) => ctx.decodeAudioData((await paket(pakete[p])).slice(von, von + lang))));
  if (ich !== lauf) return;
  let t = ctx.currentTime + 0.06;
  const start = t;
  plan.forEach(({ i }, n) => {
    if (n) t += i < 0 ? 0.16 : 0.34;
    const q = ctx.createBufferSource();
    q.buffer = toene[n];
    q.connect(ziel);
    q.start(t);
    quellen.push(q);
    if (i >= 0) uhren.push(setTimeout(() => onpart?.(i), (t - start) * 1000));
    t += toene[n].duration;
  });
  uhren.push(setTimeout(() => onpart?.(-1), (t - start) * 1000 + 100));
}
/** Text für die Gerätestimme */
export const ersatz = (t) => gesprochen(t);

/** Lädt alle Pakete in Ruhe nach, damit die Stimme auch ohne Internet da ist, und räumt alte weg. */
export async function vorladen() {
  if (!globalThis.caches || navigator.connection?.saveData) return;
  try {
    const { pakete } = await index(), lager = await caches.open(LAGER), da = new Set((await lager.keys()).map((r) => r.url.split('/').pop()));
    for (const name of pakete) if (!da.has(name)) await lager.add(ORT + name);
    for (const name of da) if (!pakete.includes(name)) await lager.delete(ORT + name);
  } catch { /* offline: beim nächsten Start weiter */ }
}
