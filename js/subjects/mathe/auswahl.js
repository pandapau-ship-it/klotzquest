// Drei Antworten zu einer Aufgabe, für die Levels in der 3D-Welt. Die falschen kommen aus typischen Denkfehlern.
import { makeRng } from '../../rng.js';
import { runde } from './generators.js';

const zahl = (h, z, e) => h * 100 + z * 10 + e;

function stellenFallen(n) {
  const h = Math.floor(n / 100), z = Math.floor(n / 10) % 10, e = n % 10;
  return [zahl(h, e, z), zahl(z, h, e), Number(String(n).replaceAll('0', '')), n + 10, n + 100, n - 10, n + 1];
}

// Jede Falle ist eine ganze Antwort. Die vorderen sind die lehrreichsten.
const FALLEN = {
  nachbarzahl: ({ data: { n } }) => [[n - 10, n + 10], [n - 1, n + 2], [n - 2, n + 1]],
  nachbarzehner: ({ data: { n, base }, answer: [lo, hi] }) => [[n - base, n + base], [lo - base, lo], [hi, hi + base]],
  bloecke: ({ data }) => stellenFallen(data.n),
  tafelLesen: ({ data }) => stellenFallen(data.n),
  zerlegen: ({ data }) => stellenFallen(data.n),
  wort: ({ data }) => stellenFallen(data.n),
  durcheinander: ({ data }) => stellenFallen(data.n),
  plaettchenDazu: ({ data }) => stellenFallen(data.n),
  raetsel: ({ data: { n, dr, dc } }) => [n - dr * 10 + dc, dc ? n + dr * 10 - dc : n + dr, n + dc + dr * 10 + (dr > 0 ? 10 : -10)],
  strahlLesen: ({ data: { step }, answer: [a] }) => [a + step, a - step, a + 2 * step],
  runden: ({ data: { n, base }, answer: [a] }) => [a > n ? a - base : a + base, runde(n, base === 10 ? 100 : 10), a > n ? a + base : a - base],
};
FALLEN.nachbarhunderter = FALLEN.nachbarzehner;
FALLEN.rundenZ = FALLEN.rundenH = FALLEN.runden;

/** @returns {any[][]} drei vollständige Antworten in fester, gemischter Reihenfolge */
export function auswahl(task) {
  const rng = makeRng(task.text + task.answer), richtig = task.answer;
  const da = new Set([String(richtig)]), falsch = [];
  const nimm = (a) => {
    if (falsch.length === 2 || da.has(String(a)) || (task.input !== 'choice' && a.some((x) => x < 0 || x > 1010))) return;
    da.add(String(a));
    falsch.push(a);
  };
  if (task.input === 'choice') rng.shuffle(task.options).forEach((o) => nimm([o]));
  else {
    // Die beiden besten Fallen, aber nicht immer dieselben zwei.
    const fallen = (FALLEN[task.skill]?.(task) ?? []).map((f) => [f].flat());
    [...rng.shuffle(fallen.slice(0, 3)), ...fallen.slice(3)].forEach(nimm);
    for (let d = 1; falsch.length < 2; d++) nimm(richtig.map((x) => x + (d % 2 ? d : -d) * 10));
  }
  return rng.shuffle([richtig, ...falsch]);
}
