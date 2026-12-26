// Aufgaben-Generatoren. Jede Aufgabe ist reines JSON und lässt sich speichern:
// { skill, prompt, text, view, input: 'slots'|'choice'|'line', answer: [], options?, hint, explain, help?, data }
// In `view` steht { s: i } für das i-te leere Feld.
import { zahlwort } from './zahlwort.js';

export const runde = (n, base) => Math.floor(n / base + 0.5) * base;
const s = (i) => ({ s: i });
const stelle = (base) => (base === 10 ? 'Einerstelle' : 'Zehnerstelle');
const ziel = (base) => (base === 10 ? 'Zehner' : 'Hunderter');
const pruefziffer = (n, base) => (base === 10 ? n % 10 : Math.floor(n / 10) % 10);

// Gedruckte Zahlen der Arbeitsblätter, damit Bekanntes wieder auftaucht.
const BLATT = {
  klein: [45, 21, 73, 75, 92, 67, 83, 66, 84, 55, 17, 11, 46, 33, 29, 72, 99, 32, 88, 74, 44, 63, 51, 12, 91, 43, 87, 65, 22, 64, 89, 31, 25, 95, 71, 78, 15, 28, 85, 49, 13, 96, 76, 82, 56, 58],
  gross: [259, 321, 134, 601, 566, 378, 141, 676, 843, 263, 777, 831, 423, 256, 649, 982, 666, 792, 731, 238, 305, 349, 413, 787, 156, 652, 473, 993, 641, 475, 396, 776, 648, 444, 234, 552, 345, 121, 373, 809, 292, 267, 183, 466, 684, 517, 346, 767, 933, 829, 872, 299, 232, 888, 374, 651, 452, 791, 243, 887, 133, 465, 622, 164, 489, 525, 795, 534, 849, 699, 432, 123, 801, 435, 367],
};

/* ---------- Nachbarn ---------- */

export function nachbarzahl(r, { cross = false } = {}) {
  const n = cross
    ? r.pick([r.int(1, 9) * 100, r.int(2, 9) * 100 - 1, r.int(11, 98) * 10, r.int(11, 98) * 10 - 1])
    : r.int(1, 9) * 100 + r.int(0, 9) * 10 + r.int(2, 8);
  return {
    skill: 'nachbarzahl', data: { n, base: 1 },
    prompt: 'Wie heißen die Nachbarzahlen?', text: `Nachbarzahlen von ${n}`,
    view: { v: 'nachbarn', n, left: s(0), right: s(1), labels: ['Vorgänger', 'Nachfolger'] },
    input: 'slots', answer: [n - 1, n + 1],
    hint: 'Der Vorgänger ist 1 kleiner. Der Nachfolger ist 1 größer.',
    explain: `Eins zurück ist ${n - 1}, eins weiter ist ${n + 1}.`,
  };
}

function nachbarStufe(r, base) {
  let n;
  do n = r.int(base === 10 ? 101 : 110, 989); while (n % base === 0);
  const lo = Math.floor(n / base) * base;
  const name = base === 10 ? 'Nachbarzehner' : 'Nachbarhunderter';
  return {
    skill: base === 10 ? 'nachbarzehner' : 'nachbarhunderter', data: { n, base },
    prompt: `Wie heißen die ${name}?`, text: `${name} von ${n}`,
    view: { v: 'nachbarn', n, left: s(0), right: s(1), labels: ['davor', 'danach'] },
    input: 'slots', answer: [lo, lo + base],
    hint: base === 10
      ? 'Nachbarzehner enden immer auf 0. Welcher Zehner kommt vor der Zahl, welcher danach?'
      : 'Nachbarhunderter enden immer auf 00. Welcher Hunderter kommt vor der Zahl, welcher danach?',
    explain: `${n} liegt zwischen ${lo} und ${lo + base}.`,
    help: { v: 'line', min: lo, max: lo + base, step: base / 10, labels: [], mark: n },
  };
}
export const nachbarzehner = (r) => nachbarStufe(r, 10);
export const nachbarhunderter = (r) => nachbarStufe(r, 100);

/* ---------- Stellenwert ---------- */

const hze = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
function zahlHZE(r, nullen) {
  if (nullen) return r.chance(0.5) ? r.int(1, 9) * 100 + r.int(1, 9) : r.int(1, 9) * 100 + r.int(1, 9) * 10;
  return r.int(1, 9) * 100 + r.int(1, 9) * 10 + r.int(1, 9);
}
const zerlegt = (n) => {
  const [h, z, e] = hze(n);
  return `${h} Hunderter, ${z} Zehner und ${e} Einer ergeben ${n}.`;
};

export function bloecke(r, { nullen = false } = {}) {
  const n = zahlHZE(r, nullen || r.chance(0.2));
  const [h, z, e] = hze(n);
  return {
    skill: 'bloecke', data: { n }, prompt: 'Welche Zahl ist gebaut?', text: `Bausteine: ${h} H ${z} Z ${e} E`,
    view: { v: 'bloecke', h, z, e, slot: s(0) }, input: 'slots', answer: [n],
    hint: 'Große Platte = 100, Stange = 10, kleiner Würfel = 1. Zähle zuerst die Platten.', explain: zerlegt(n),
  };
}

export function tafelLesen(r, { nullen = false } = {}) {
  const n = zahlHZE(r, nullen);
  const [h, z, e] = hze(n);
  return {
    skill: 'tafelLesen', data: { n }, prompt: 'Welche Zahl zeigt die Stellenwerttafel?', text: `Stellenwerttafel: ${h} H ${z} Z ${e} E`,
    view: { v: 'plaettchen', d: [h, z, e], slot: s(0) }, input: 'slots', answer: [n],
    hint: 'Zähle die Plättchen in jeder Spalte. Eine leere Spalte wird zur 0.', explain: zerlegt(n),
  };
}

export function tafelSchreiben(r, { nullen = false } = {}) {
  const n = zahlHZE(r, nullen);
  return {
    skill: 'tafelSchreiben', data: { n }, prompt: `Trage ${n} in die Stellenwerttafel ein.`, text: `${n} in die Stellenwerttafel`,
    view: { v: 'tabelle', d: [s(0), s(1), s(2)] }, input: 'slots', answer: hze(n), maxLen: 1,
    hint: 'Vorne stehen die Hunderter, in der Mitte die Zehner, hinten die Einer.', explain: zerlegt(n),
  };
}

export function zerlegen(r) {
  const n = zahlHZE(r, r.chance(0.3));
  const teile = [Math.floor(n / 100) * 100, (Math.floor(n / 10) % 10) * 10, n % 10].filter(Boolean);
  return {
    skill: 'zerlegen', data: { n }, prompt: 'Setze die Zahl zusammen.', text: `${teile.join(' + ')} =`,
    view: { v: 'gleichung', parts: [`${teile.join(' + ')} =`, s(0)] }, input: 'slots', answer: [n],
    hint: 'Lege die Teile übereinander: erst die Hunderter, dann die Zehner, dann die Einer.', explain: `${teile.join(' + ')} = ${n}`,
  };
}

export function wort(r) {
  const n = zahlHZE(r, r.chance(0.25));
  return {
    skill: 'wort', data: { n }, prompt: 'Schreibe die Zahl mit Ziffern.', frage: 'Welche Zahl ist das?', text: `Zahlwort „${zahlwort(n)}“`,
    view: { v: 'wort', word: zahlwort(n), slot: s(0) }, input: 'slots', answer: [n],
    hint: 'Achtung: Bei den letzten beiden Ziffern hörst du die Einer zuerst, schreibst sie aber zuletzt.', explain: zerlegt(n),
  };
}

export function durcheinander(r) {
  const n = zahlHZE(r, r.chance(0.5));
  const [h, z, e] = hze(n);
  const sortiert = [[h, 'H'], [z, 'Z'], [e, 'E']].filter(([d]) => d);
  let teile;
  do teile = r.shuffle(sortiert); while (teile[0][1] === 'H'); // nie schon in der richtigen Reihenfolge
  teile = teile.map(([d, k]) => `${d}\u00a0${k}`);
  return {
    skill: 'durcheinander', data: { n }, prompt: 'Welche Zahl ist das? Achte auf die Reihenfolge.', text: `${teile.join('  ')} =`,
    view: { v: 'gleichung', parts: [...teile, '=', s(0)] }, input: 'slots', answer: [n],
    hint: 'Sortiere zuerst: H, dann Z, dann E. Fehlt eine Stelle, schreibst du dort eine 0.', explain: zerlegt(n),
  };
}

export function plaettchenDazu(r) {
  const k = r.int(0, 2);
  const wert = [100, 10, 1][k];
  const d = [r.int(1, 8), r.int(0, 8), r.int(0, 8)];
  const n = d[0] * 100 + d[1] * 10 + d[2];
  const name = ['Hundertern', 'Zehnern', 'Einern'][k];
  return {
    skill: 'plaettchenDazu', data: { n: n + wert }, prompt: `Lege 1 Plättchen zu den ${name} dazu. Wie heißt die neue Zahl?`,
    text: `${n}, dann 1 Plättchen mehr bei den ${name}`,
    view: { v: 'plaettchen', d, slot: s(0) }, input: 'slots', answer: [n + wert],
    hint: `Ein Plättchen bei den ${name} ist ${wert} wert.`, explain: `${n} + ${wert} = ${n + wert}`,
  };
}

/* ---------- Hundertertafel / Tausenderfeld ---------- */

const TAFEL_HINT = 'Ein Feld nach unten: 10\u00a0mehr. Ein Feld nach oben: 10\u00a0weniger. Nach rechts: 1\u00a0mehr. Nach links: 1\u00a0weniger.';

export function tafelLuecken(r) {
  const h = r.int(1, 9) * 100;
  const r0 = r.int(0, 7), c0 = r.int(0, 5);
  const luecken = r.shuffle([...Array(15).keys()]).slice(0, 3).sort((a, b) => a - b);
  const cells = [], answer = [];
  for (let i = 0; i < 15; i++) {
    const row = Math.floor(i / 5), col = i % 5, n = h + (r0 + row) * 10 + c0 + col + 1;
    if (luecken.includes(i)) cells.push({ r: row, c: col, n: s(answer.length) }), answer.push(n);
    else cells.push({ r: row, c: col, n });
  }
  return {
    skill: 'tafelLuecken', data: {}, prompt: 'Welche Zahlen fehlen in der Hundertertafel?', text: `Lücken in der Hundertertafel ab ${h + r0 * 10 + c0 + 1}`,
    view: { v: 'tafel', cells }, input: 'slots', answer, hint: TAFEL_HINT, explain: TAFEL_HINT, help: { v: 'kompass' },
  };
}

const FORMEN = {
  klein: [[[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [1, 1]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[0, 2], [1, 1], [2, 0]]],
  gross: [[[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 2], [1, 2], [2, 2], [2, 1], [2, 0]], [[0, 0], [1, 0], [2, 0], [3, 0]]],
};

export function ausschnitt(r, { form = 'klein' } = {}) {
  const shape = r.pick(FORMEN[form]);
  const hoehe = Math.max(...shape.map((p) => p[0])), breite = Math.max(...shape.map((p) => p[1]));
  const h = r.int(1, 9) * 100, r0 = r.int(0, 9 - hoehe), c0 = r.int(0, 9 - breite);
  const known = r.int(0, shape.length - 1);
  const wert = ([a, b]) => h + (r0 + a) * 10 + c0 + b + 1;
  const answer = [];
  const cells = shape.map((p, i) => {
    if (i === known) return { r: p[0], c: p[1], n: wert(p) };
    answer.push(wert(p));
    return { r: p[0], c: p[1], n: s(answer.length - 1) };
  });
  return {
    skill: 'ausschnitt', data: {}, prompt: 'Ergänze den Ausschnitt aus der Hundertertafel.', text: `Tafel-Ausschnitt mit ${wert(shape[known])}`,
    view: { v: 'tafel', cells }, input: 'slots', answer, hint: TAFEL_HINT, explain: TAFEL_HINT, help: { v: 'kompass' },
  };
}

const ZAHLW = ['', 'ein Feld', 'zwei Felder', 'drei Felder'];
export function raetsel(r) {
  const h = r.int(1, 9) * 100, row = r.int(3, 6), col = r.int(1, 8);
  const n = h + row * 10 + col + 1;
  let dr = 0, dc = 0, wo;
  if (r.chance(0.6)) {
    const k = r.int(1, 3);
    dr = r.pick([k, -k]);
    wo = `${ZAHLW[k]} ${dr > 0 ? 'unter' : 'über'}`;
  } else {
    dr = r.pick([1, -1]);
    dc = r.pick([1, -1]);
    wo = `ein Feld schräg ${dc > 0 ? 'rechts' : 'links'} ${dr > 0 ? 'unter' : 'über'}`;
  }
  const a = n + dr * 10 + dc;
  const teil = `${dr > 0 ? '+' : '−'} ${Math.abs(dr) * 10}${dc ? ` ${dc > 0 ? '+' : '−'} 1` : ''}`;
  return {
    skill: 'raetsel', data: { n, dr, dc }, prompt: 'Knobelei: Wie heißt meine Zahl?', text: `Meine Zahl steht ${wo} ${n}.`,
    view: { v: 'raetsel', text: `Meine Zahl steht ${wo} ${n}.`, slot: s(0) }, input: 'slots', answer: [a],
    hint: TAFEL_HINT, explain: `${n} ${teil} = ${a}`, help: { v: 'kompass' },
  };
}

export function leporello(r, { rand = false } = {}) {
  const f = r.int(1, 8); // Feld-Index 0..9
  const n = rand ? r.pick([f * 100 + 100, f * 100 + 1]) : f * 100 + r.int(5, 95);
  const name = (i) => `${i * 100 + 1} bis ${i * 100 + 100}`;
  const andere = [f - 1, f + 1, f >= 5 ? f - 3 : f + 3 > 9 ? f - 2 : f + 3].filter((i) => i >= 0 && i <= 9);
  return {
    skill: 'leporello', data: { n }, prompt: `Auf welchem Hunderterfeld im Leporello steht die ${n}?`, text: `Leporello-Feld von ${n}`,
    view: { v: 'leporello' }, input: 'choice', options: [f, ...new Set(andere)].sort((a, b) => a - b).map(name), answer: [name(f)],
    hint: 'Jedes Feld hört mit einem vollen Hunderter auf. Das erste Feld geht von 1 bis 100.', explain: `${n} steht auf dem Feld ${name(f)}.`,
  };
}

/* ---------- Zahlenstrahl ---------- */

function strahl(r, { span, step, lab, mult = step }) {
  const min = span >= 1000 ? 0 : r.int(1, Math.floor((1000 - span) / lab)) * lab;
  const max = min + span;
  let n;
  do n = min + r.int(1, span / mult - 1) * mult; while (n % lab === 0);
  const labels = [];
  for (let x = min; x <= max; x += lab) labels.push(x);
  return { n, line: { v: 'line', min, max, step, labels } };
}
const strahlHint = ({ step, labels }) =>
  `Von Strich zu Strich sind es immer ${step}. Starte bei einer Zahl, die schon dasteht, zum Beispiel bei ${labels[0]}.`;
function strahlExplain(n, { step, labels }) {
  const von = Math.max(...labels.filter((x) => x < n));
  const k = (n - von) / step;
  return `Von ${von} aus ${k === 1 ? 'ist es 1 Strich' : `sind es ${k} Striche`} nach rechts: ${n}.`;
}

export function strahlLesen(r, opts) {
  const { n, line } = strahl(r, opts);
  return {
    skill: 'strahlLesen', data: { n, step: line.step }, prompt: 'Auf welche Zahl zeigt der Pfeil?', text: `Zahlenstrahl ${line.min} bis ${line.max}: Pfeil auf ${n}`,
    view: { ...line, arrow: { at: n, slot: s(0) } }, input: 'slots', answer: [n], hint: strahlHint(line), explain: strahlExplain(n, line),
  };
}

export function strahlSetzen(r, opts) {
  const { n, line } = strahl(r, opts);
  return {
    skill: 'strahlSetzen', data: { n, step: line.step }, prompt: `Wo liegt die ${n}? Tippe auf den Zahlenstrahl.`, text: `${n} auf dem Zahlenstrahl ${line.min} bis ${line.max}`,
    view: line, input: 'line', answer: [n], hint: strahlHint(line), explain: strahlExplain(n, line),
  };
}

export function schritte(r, { step }) {
  const vor = r.chance(0.5);
  const k = 6;
  const maxStart = Math.floor((1000 - (k - 1) * step) / step);
  let start = r.int(step === 10 ? 11 : 0, maxStart) * step;
  if (step === 10) start = r.int(1, 9) * 100 - r.int(2, 4) * 10; // geht über einen Hunderter
  let folge = Array.from({ length: k }, (_, i) => start + i * step);
  if (!vor) folge.reverse();
  const answer = folge.slice(2, 5);
  return {
    skill: 'schritte', data: { step }, prompt: `Zähle in ${step}er-Schritten ${vor ? 'vorwärts' : 'rückwärts'}.`, text: `${folge[0]}, ${folge[1]}, …, ${folge[5]} (${step}er-Schritte)`,
    view: { v: 'folge', items: [folge[0], folge[1], s(0), s(1), s(2), folge[5]] }, input: 'slots', answer,
    hint: `Es ${vor ? 'kommen' : 'gehen'} jedes Mal ${step} ${vor ? 'dazu' : 'weg'}.`, explain: `So geht die Reihe: ${folge.join(', ')}.`,
  };
}

/* ---------- Runden ---------- */

function rundeStrahl(n, base) {
  const lo = Math.floor(n / base) * base;
  return { v: 'line', min: lo, max: lo + base, step: base / 10, labels: [lo, lo + base], mark: n, mitte: lo + base / 2 };
}
function rundeTexte(n, base) {
  const p = pruefziffer(n, base), lo = Math.floor(n / base) * base, r = runde(n, base);
  return {
    hint: `Schau nur auf die ${stelle(base)}: Dort steht eine ${p}. 0, 1, 2, 3, 4: abrunden. 5, 6, 7, 8, 9: aufrunden.`,
    explain: n % base === 0 ? `${n} ist schon ein voller ${ziel(base)}.` : `${n} liegt zwischen ${lo} und ${lo + base}. An der ${stelle(base)} steht ${p}, also wird ${p < 5 ? 'abgerundet' : 'aufgerundet'}: ${n} ≈ ${r}.`,
    help: rundeStrahl(n, base),
  };
}
function rundeZahl(r, base, art) {
  if (art === 'klein') return r.chance(0.6) ? r.pick(BLATT.klein) : r.int(1, 9) * 10 + r.int(1, 9);
  if (art === 'fuenf') {
    if (base === 10) return r.chance(0.6) ? r.int(10, 98) * 10 + 5 : r.int(2, 10) * 100 - r.int(1, 5);
    return r.chance(0.6) ? r.int(1, 9) * 100 + r.int(44, 56) : r.pick([r.int(950, 999), r.int(1, 9) * 100 + r.pick([5, 9, 48, 49, 50, 51])]);
  }
  let n;
  do n = r.chance(0.5) ? r.pick(BLATT.gross) : r.int(101, 998); while (n % base === 0);
  return n;
}

export function runden(r, { base, art = 'gross', linie = false }) {
  const n = rundeZahl(r, base, art);
  return {
    skill: base === 10 ? 'rundenZ' : 'rundenH', data: { n, base }, prompt: `Runde auf ganze ${ziel(base)}.`, text: `${n} ≈ (auf ${ziel(base)})`,
    view: { v: 'runden', n, slot: s(0), line: linie ? rundeStrahl(n, base) : null }, input: 'slots', answer: [runde(n, base)], ...rundeTexte(n, base),
  };
}

export function aufOderAb(r, { base, art = 'gross' }) {
  const n = rundeZahl(r, base, art);
  return {
    skill: base === 10 ? 'rundenZ' : 'rundenH', data: { n, base }, prompt: `Auf ganze ${ziel(base)}: Musst du abrunden oder aufrunden?`, text: `${n} auf ${ziel(base)}: ab- oder aufrunden?`,
    view: { v: 'gross', text: String(n), line: rundeStrahl(n, base) }, input: 'choice', options: ['abrunden', 'aufrunden'],
    answer: [pruefziffer(n, base) < 5 ? 'abrunden' : 'aufrunden'], ...rundeTexte(n, base), help: undefined,
  };
}

export function rundenRueckwaerts(r, { base }) {
  const z = base === 10 ? r.int(11, 98) * 10 : r.int(2, 9) * 100;
  const halb = base / 2;
  const ok = z + r.int(-halb, halb - 1);
  const falsch = new Set([z - halb - 1, z + halb]);
  while (falsch.size < 3) {
    const x = z + r.pick([-1, 1]) * r.int(halb + 1, base + halb - 1);
    if (runde(x, base) !== z) falsch.add(x);
  }
  const gewaehlt = ok === z ? z + 1 : ok;
  return {
    skill: base === 10 ? 'rundenZ' : 'rundenH', data: { base, z }, prompt: `Welche Zahl wird auf ${z} gerundet? (ganze ${ziel(base)})`, text: `Welche Zahl rundet man auf ${z}? (${ziel(base)})`,
    view: { v: 'gross', text: `? ≈ ${z}` }, input: 'choice', options: r.shuffle([gewaehlt, ...falsch]), answer: [gewaehlt],
    hint: `Runde jede Zahl einzeln. Schau dabei auf die ${stelle(base)}.`, explain: `Alle Zahlen von ${z - halb} bis ${z + halb - 1} werden zu ${z}. Also passt ${gewaehlt}.`,
  };
}

export function beidesRunden(r) {
  const n = rundeZahl(r, 10, r.chance(0.4) ? 'fuenf' : 'gross');
  return {
    skill: 'rundenBeides', data: { n }, prompt: 'Runde dieselbe Zahl zweimal.', text: `${n} auf Zehner und auf Hunderter`,
    view: { v: 'beides', n, slots: [s(0), s(1)] }, input: 'slots', answer: [runde(n, 10), runde(n, 100)],
    hint: 'Für Zehner schaust du auf die Einerstelle. Für Hunderter schaust du auf die Zehnerstelle. Nimm beide Male die Zahl vom Anfang.',
    explain: `Zehner: ${n} ≈ ${runde(n, 10)}. Hunderter: ${n} ≈ ${runde(n, 100)}.`,
  };
}
