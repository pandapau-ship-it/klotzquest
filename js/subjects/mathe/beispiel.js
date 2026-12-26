// Vorgerechnetes Beispiel zu einer Aufgabe: dieselbe Art, aber andere Zahlen, damit die Lösung nicht verraten wird.
import * as G from './generators.js';
import { makeRng } from '../../rng.js';

const abstand = (labels) => labels[1] - labels[0];
const strahlOpts = ({ view: v }) => ({ span: v.max - v.min, step: v.step, lab: abstand(v.labels), mult: v.step });
const nullen = (t) => ({ nullen: String(t.data.n).includes('0') });

function rundenWie(t) {
  const base = t.skill === 'rundenZ' ? 10 : 100;
  if (t.data.z !== undefined) return (r) => G.rundenRueckwaerts(r, { base });
  const art = base === 10 && t.data.n < 100 ? 'klein' : 'gross';
  return t.input === 'choice' ? (r) => G.aufOderAb(r, { base, art }) : (r) => G.runden(r, { base, art, linie: true });
}

// Wie entsteht eine ähnliche Aufgabe?
const NEU = {
  nachbarzahl: (t) => (r) => G.nachbarzahl(r, { cross: [0, 9].includes(t.data.n % 10) }),
  nachbarzehner: () => G.nachbarzehner,
  nachbarhunderter: () => G.nachbarhunderter,
  bloecke: (t) => (r) => G.bloecke(r, nullen(t)),
  tafelLesen: (t) => (r) => G.tafelLesen(r, nullen(t)),
  tafelSchreiben: (t) => (r) => G.tafelSchreiben(r, nullen(t)),
  zerlegen: () => G.zerlegen,
  wort: () => G.wort,
  durcheinander: () => G.durcheinander,
  plaettchenDazu: () => G.plaettchenDazu,
  tafelLuecken: () => G.tafelLuecken,
  ausschnitt: (t) => (r) => G.ausschnitt(r, { form: t.view.cells.length > 3 ? 'gross' : 'klein' }),
  raetsel: () => G.raetsel,
  leporello: (t) => (r) => G.leporello(r, { rand: t.data.n % 100 < 2 }),
  strahlLesen: (t) => (r) => G.strahlLesen(r, strahlOpts(t)),
  strahlSetzen: (t) => (r) => G.strahlSetzen(r, strahlOpts(t)),
  schritte: (t) => (r) => G.schritte(r, t.data),
  rundenZ: rundenWie,
  rundenH: rundenWie,
  rundenBeides: () => G.beidesRunden,
};

const hze = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
const zahl = (n, ein, viele) => `${n === 1 ? 'einen' : n} ${n === 1 ? ein : viele}`;
const stellenSatz = (n) => {
  const [h, z, e] = hze(n);
  return `Schreib die Ziffern hintereinander: ${h}, ${z}, ${e}. Fertig ist die ${n}!`;
};
const leer = (n) => {
  const [, z, e] = hze(n);
  return z && e ? null : `${z ? 'Einer' : 'Zehner'} gibt es keine. Aufgepasst, da schreibst du eine 0!`;
};
function rundeSchritte(n, base) {
  const p = base === 10 ? n % 10 : Math.floor(n / 10) % 10, lo = Math.floor(n / base) * base;
  return [
    `Die ${n} liegt zwischen ${lo} und ${lo + base}.`,
    `Schau auf die ${base === 10 ? 'Einerstelle' : 'Zehnerstelle'}. Was steht da? Eine ${p}!`,
    p < 5 ? `Die ${p} ist kleiner als 5. Also geht es runter: Du rundest ab.` : p === 5 ? 'Genau eine 5! Und bei einer 5 rundest du immer auf.' : `Die ${p} ist größer als 5. Also geht es hoch: Du rundest auf.`,
    `${n} ≈ ${G.runde(n, base)}`,
  ];
}
// Von einem bekannten Feld Schritt für Schritt zu den leeren Feldern.
function tafelSchritte(t) {
  const bekannt = t.view.cells.map((c) => ({ ...c, wert: typeof c.n === 'number' ? c.n : t.answer[c.n.s], da: typeof c.n === 'number' }));
  const weg = [];
  while (weg.length < t.answer.length) {
    let best = null;
    for (const a of bekannt.filter((c) => c.da)) for (const b of bekannt.filter((c) => !c.da)) {
      const d = Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
      if (!best || d < best.d) best = { a, b, d };
    }
    const { a, b } = best, dr = b.r - a.r, dc = b.c - a.c;
    weg.push(`Von ${a.wert} aus ${[richtung(dr, 'nach unten', 'nach oben', 10), richtung(dc, 'nach rechts', 'nach links', 1)].filter(Boolean).join(', dann ')}. Da steht die ${b.wert}!`);
    b.da = true;
  }
  return weg;
}
const richtung = (d, plus, minus, wert) => (d ? `${Math.abs(d) === 1 ? 'ein Feld' : `${Math.abs(d)} Felder`} ${d > 0 ? plus : minus}: ${Math.abs(d) * wert} ${d > 0 ? 'mehr' : 'weniger'}` : '');

// Die Erklärung in kurzen Schritten. Sie wird auch vorgelesen.
const SCHRITTE = {
  nachbarzahl: ({ data: { n } }) => [`Geh einen Schritt zurück: Vor der ${n} kommt die ${n - 1}. Das ist der Vorgänger.`, `Und jetzt einen Schritt weiter: Nach der ${n} kommt die ${n + 1}. Das ist der Nachfolger!`],
  nachbarzehner: (t) => nachbarSchritte(t, 'Zehner', 'einer 0'),
  nachbarhunderter: (t) => nachbarSchritte(t, 'Hunderter', 'zwei Nullen'),
  bloecke: ({ data: { n } }) => {
    const [h, z, e] = hze(n);
    return [`Du siehst ${zahl(h, 'Hunderter', 'Hunderter')}. Das sind schon ${h * 100}!`, z ? `Dazu ${zahl(z, 'Zehner', 'Zehner')}. Das sind ${z * 10}.` : null, e ? `Und ${zahl(e, 'Einer', 'Einer')}.` : null, leer(n), `Alles zusammen ist das die ${n}!`];
  },
  tafelLesen: ({ data: { n } }) => {
    const [h, z, e] = hze(n);
    return [`Zähle die Plättchen: ${h} bei H, ${z} bei Z und ${e} bei E.`, leer(n), stellenSatz(n)];
  },
  tafelSchreiben: ({ data: { n } }) => {
    const [h, z, e] = hze(n);
    return [`Die ${n} hat drei Ziffern. Und jede bekommt ihren eigenen Platz!`, `Vorne die ${h}: Das sind die Hunderter.`, `In der Mitte die ${z}: Das sind die Zehner.`, `Hinten die ${e}: Das sind die Einer.`];
  },
  zerlegen: ({ data: { n } }) => {
    const [h, z, e] = hze(n);
    return [`${h * 100} hat ${zahl(h, 'Hunderter', 'Hunderter')}. Vorne steht die ${h}.`, z ? `${z * 10} hat ${zahl(z, 'Zehner', 'Zehner')}. In die Mitte kommt die ${z}.` : null, e ? `Hinten steht die ${e} bei den Einern.` : null, leer(n), `Zusammengesetzt ist das die ${n}!`];
  },
  wort: ({ data: { n } }) => {
    const [h, z, e] = hze(n), rest = n % 100;
    return [`Vorne hörst du ${h === 1 ? 'einhundert' : `${h} hundert`}. Also kommt die ${h} nach vorne.`, z > 1 && e ? `Dann hörst du ${rest}. Du hörst zuerst die ${e}, schreibst aber zuerst die ${z}.` : `Danach hörst du ${rest}.`, leer(n), `Geschafft! Die Zahl heißt ${n}.`];
  },
  durcheinander: ({ data: { n } }) => {
    const [h, z, e] = hze(n);
    return [`Suche zuerst die Hunderter: ${h}.`, z ? `Dann die Zehner: ${z}.` : null, e ? `Dann die Einer: ${e}.` : null, leer(n), stellenSatz(n)];
  },
  plaettchenDazu: (t) => {
    const alt = Number(t.view.d.join('')), plus = t.data.n - alt, name = { 100: 'Hundertern', 10: 'Zehnern', 1: 'Einern' }[plus];
    return [`In der Tafel liegt die ${alt}.`, `Ein Plättchen mehr bei den ${name} bedeutet: ${plus} mehr.`, `${alt} + ${plus} = ${t.data.n}`];
  },
  tafelLuecken: tafelSchritte,
  ausschnitt: tafelSchritte,
  raetsel: ({ data: { n, dr, dc }, answer: [a] }) => [
    `Los geht es bei der ${n}.`,
    `Gehe ${richtung(dr, 'nach unten', 'nach oben', 10)}. Das ist ${n + dr * 10}.`,
    dc ? `Gehe ${richtung(dc, 'nach rechts', 'nach links', 1)}. Das ist ${a}.` : null,
    `Rätsel gelöst! Meine Zahl heißt ${a}.`,
  ],
  leporello: ({ data: { n }, answer: [a] }) => [`Jedes Feld endet mit einem vollen Hunderter.`, n % 100 === 0 ? `Die ${n} ist selbst ein voller Hunderter. Sie ist die letzte Zahl auf ihrem Feld.` : `Der nächste volle Hunderter nach ${n} ist ${Math.ceil(n / 100) * 100}.`, `Also steht die ${n} auf dem Feld ${a}.`],
  strahlLesen: strahlSchritte,
  strahlSetzen: strahlSchritte,
  schritte: (t) => {
    const f = t.view.items.map((x) => (typeof x === 'number' ? x : t.answer[x.s])), plus = f[1] > f[0], s = t.data.step;
    return [`Von ${f[0]} zu ${f[1]} ${plus ? 'kommen' : 'gehen'} ${s} ${plus ? 'dazu' : 'weg'}.`, `So geht es weiter: ${[2, 3, 4].map((i) => `${f[i - 1]} ${plus ? '+' : '−'} ${s} = ${f[i]}`).join(', ')}.`, `Prüfe am Ende: Nach ${f[4]} kommt ${f[5]}. Passt genau!`];
  },
  rundenZ: (t) => rundenErklaert(t, 10),
  rundenH: (t) => rundenErklaert(t, 100),
  rundenBeides: ({ data: { n } }) => {
    const e = n % 10, z = Math.floor(n / 10) % 10, wort = (p) => (p < 5 ? 'abrunden' : 'aufrunden');
    return [`Auf Zehner: Schau auf die Einerstelle. Dort steht eine ${e}, also ${wort(e)}. ${n} ≈ ${G.runde(n, 10)}`, `Auf Hunderter: Nimm wieder die ${n}. Schau auf die Zehnerstelle. Dort steht eine ${z}, also ${wort(z)}. ${n} ≈ ${G.runde(n, 100)}`];
  },
};
function nachbarSchritte({ data: { n }, answer: [a, b] }, name, ende) {
  return [`Volle ${name} enden mit ${ende}.`, `Gehe von ${n} zurück bis zum vollen ${name}: ${a}.`, `Gehe von ${n} weiter bis zum vollen ${name}: ${b}.`];
}
function strahlSchritte({ view: v, answer: [n] }) {
  const von = Math.max(...v.labels.filter((x) => x < n)), k = (n - von) / v.step;
  return [`Von einem Strich zum nächsten sind es ${v.step}.`, `Starte bei der ${von}.`, `Zähle ${k === 1 ? 'einen Strich' : `${k} Striche`} nach rechts. Und da ist sie, die ${n}!`];
}
function rundenErklaert(t, base) {
  if (t.data.z === undefined) {
    const s = rundeSchritte(t.data.n, base);
    return t.input === 'choice' ? s.slice(0, 3) : s;
  }
  const { z } = t.data, h = base / 2, [a] = t.answer;
  return [`Gesucht ist eine Zahl, die nah genug an ${z} liegt.`, `Von ${z - h} bis ${z + h - 1} wird alles zu ${z} gerundet.`, `Die ${a} liegt dazwischen. Die anderen Zahlen nicht. Also ist sie es!`];
}

// Bilder zum Beispiel: ergänzen die Aufgabe, wo eine Anschauung hilft.
function bild(t) {
  if (t.skill === 'strahlSetzen') return { view: { ...t.view, mark: t.answer[0] } };
  if (t.skill === 'leporello') return { view: { ...t.view, an: Math.ceil(t.data.n / 100) - 1 } };
  if (t.skill === 'nachbarzehner' || t.skill === 'nachbarhunderter') return { view: t.view, dazu: { ...t.help, labels: t.answer } };
  if (t.skill === 'raetsel') {
    const { n, dr, dc } = t.data, oben = Math.min(0, dr), links = Math.min(0, dc);
    const punkte = Array.from({ length: Math.abs(dr) + 1 }, (_, i) => [i * Math.sign(dr), 0]);
    if (dc) punkte.push([dr, dc]);
    return { view: t.view, dazu: { v: 'tafel', cells: punkte.map(([a, b]) => ({ r: a - oben, c: b - links, n: n + a * 10 + b })) } };
  }
  return { view: t.view };
}

const verraet = (task, x) => {
  const tabu = new Set(task.answer.map(String));
  return x.text === task.text || (task.maxLen === 1 ? String(x.answer) === String(task.answer) : x.options?.length !== 2 && x.answer.some((a) => tabu.has(String(a))));
};
/** Dieselbe Aufgabenart mit neuen Zahlen, die die Lösung von `task` nicht verraten. */
export function aehnlich(task, seed = Math.random()) {
  const neu = NEU[task.skill]?.(task);
  if (!neu) return null;
  const rng = makeRng(seed);
  let t = neu(rng);
  for (let i = 0; i < 80 && verraet(task, t); i++) t = neu(rng);
  return { ...t, world: task.world };
}

// Beispiele kommen aus einem festen Vorrat, damit es zu jedem Satz eine Aufnahme gibt. `ab` (0 bis 1) wählt, wo gesucht wird.
const VORRAT = 6;
export function beispiel(task, ab = Math.random()) {
  const neu = NEU[task.skill]?.(task);
  if (!neu) return null;
  const start = Math.floor(ab * VORRAT);
  let t;
  for (let i = 0; i < 60; i++) {
    t = neu(makeRng(`${task.skill}-${i < VORRAT ? (start + i) % VORRAT : i}`));
    if (!verraet(task, t)) break;
  }
  return { prompt: t.prompt, answer: t.answer, input: t.input, ...bild(t), schritte: SCHRITTE[t.skill](t).filter(Boolean) };
}
