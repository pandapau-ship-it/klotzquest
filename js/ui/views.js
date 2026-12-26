// Zeichnet die Anschauung einer Aufgabe. `slot(i)` liefert das Eingabefeld für { s: i }.
import { h } from './dom.js';

const cell = (x, slot) => (x && typeof x === 'object' ? slot(x.s) : h('span.num', {}, String(x)));
const VIEWS = {
  nachbarn: (v, slot) => h('div.v-nachbarn', {},
    h('div', {}, cell(v.left, slot), h('small', {}, v.labels[0])), h('div', {}, h('span.num.big', {}, v.n)), h('div', {}, cell(v.right, slot), h('small', {}, v.labels[1]))),

  gleichung: (v, slot) => h('div.v-zeile', {}, v.parts.map((p) => cell(p, slot))),
  wort: (v, slot) => h('div.v-stapel', {}, h('p.wort', {}, v.word), cell(v.slot, slot)),
  raetsel: (v, slot) => h('div.v-stapel', {}, h('p.raetsel', {}, v.text), cell(v.slot, slot)),
  folge: (v, slot) => h('div.v-folge', {}, v.items.map((x) => cell(x, slot))),
  gross: (v) => h('div.v-stapel', {}, h('span.num.big', {}, v.text), v.line && line(v.line)),
  runden: (v, slot) => h('div.v-stapel', {}, h('div.v-zeile', {}, h('span.num.big', {}, v.n), h('span.num.big', {}, '≈'), cell(v.slot, slot)), v.line && line(v.line)),
  beides: (v, slot) => h('div.v-beides', {}, ['Zehner', 'Hunderter'].map((name, i) => h('div.v-zeile', {}, h('small', {}, `auf ${name}`), h('span.num', {}, `${v.n} ≈`), cell(v.slots[i], slot)))),

  bloecke: (v, slot) => h('div.v-stapel', {}, h('div.bloecke', { role: 'img', 'aria-label': 'Bausteine aus Hunderterplatten, Zehnerstangen und Einerwürfeln' },
    h('div.b-h', {}, Array.from({ length: v.h }, () => h('i'))), h('div.b-z', {}, Array.from({ length: v.z }, () => h('i'))), h('div.b-e', {}, Array.from({ length: v.e }, () => h('i')))), v.slot && cell(v.slot, slot)),
  tabelle: (v, slot) => tabelle(v.d.map((x) => cell(x, slot))),
  plaettchen: (v, slot) => h('div.v-stapel', {}, tabelle(v.d.map((n) => h('div.plaettchen', {}, Array.from({ length: n }, () => h('i'))))), v.slot && cell(v.slot, slot)),

  tafel: (v, slot) => {
    const cols = Math.max(...v.cells.map((c) => c.c)) + 1;
    return h('div.v-tafel', { style: { '--cols': cols } }, v.cells.map((c) => h('div.feld', { style: { 'grid-row': c.r + 1, 'grid-column': c.c + 1 } }, cell(c.n, slot))));
  },
  kompass: () => h('div.v-tafel.kompass', { style: { '--cols': 3 }, role: 'img', 'aria-label': 'nach oben minus 10, nach unten plus 10, nach links minus 1, nach rechts plus 1' },
    [['− 10', 1, 2], ['− 1', 2, 1], ['Zahl', 2, 2], ['+ 1', 2, 3], ['+ 10', 3, 2]].map(([t, r, c]) => h('div.feld', { style: { 'grid-row': r, 'grid-column': c } }, h('span.num', {}, t)))),
  leporello: (v) => h('div.leporello', { 'aria-hidden': 'true' }, Array.from({ length: 10 }, (_, i) => h('div', { class: i === v.an ? 'an' : '' }, h('b', {}, i * 100 + 1), h('i'), h('b', {}, i * 100 + 100)))),
  line: (v, slot, input) => line(v, slot, input),

  // Große Ziffern einzeln. `an` hebt Stellen hervor, `namen` schreibt H, Z, E dazu. Mit `slot` wird jede Ziffer ein Knopf.
  ziffern: (v, slot) => h('div.v-ziffern', {}, v.d.map((z, i) => {
    const k = 'HZE'[i], b = slot !== nurText ? slot(k) : h('span', {});
    b.classList.add('ziff', ...(v.an ? [v.an.includes(k) ? 'an' : 'leise'] : []));
    b.append(String(z));
    return h('div', {}, b, v.namen && h('small', {}, ['Hunderter', 'Zehner', 'Einer'][i]));
  })),
  aufab: (v) => h('div.v-aufab', {}, [['abrunden', [0, 1, 2, 3, 4]], ['aufrunden', [5, 6, 7, 8, 9]]].map(([name, l]) => h('div', { class: name }, h('b', {}, name), h('div', {}, l.map((z) => h('span', { class: v.an === undefined ? '' : v.an === z ? 'an' : 'leise' }, z)))))),
  tausch: (v) => h('div.v-tausch', {}, VIEWS.bloecke({ h: 0, z: 0, e: 0, ...v.von }), h('span.num.big', {}, '='), VIEWS.bloecke({ h: 0, z: 0, e: 0, ...v.zu })),
};

const tabelle = (inhalt) => h('div.v-tabelle', {}, [['H', 'Hunderter'], ['Z', 'Zehner'], ['E', 'Einer']].map(([k, name], i) => h('div', {}, h('b', { title: name }, k), h('div.fach', {}, inhalt[i]))));

function line(v, slot, input) {
  const pos = (n) => `${((n - v.min) / (v.max - v.min)) * 100}%`;
  const count = Math.round((v.max - v.min) / v.step);
  const lab = v.labels.length > 1 ? v.labels[1] - v.labels[0] : v.max - v.min;
  const ticks = Array.from({ length: count + 1 }, (_, i) => {
    const n = v.min + i * v.step;
    const art = (n - v.min) % lab === 0 ? 'l' : (n - v.min) % (lab / 2) === 0 ? 'm' : '';
    return h('i.tick', { class: art, style: { left: pos(n) } });
  });
  const bar = h('div.bar', {}, ticks,
    v.labels.map((n) => h('span.lab', { style: { left: pos(n) } }, n)),
    v.mitte && !v.labels.includes(v.mitte) && h('span.lab.leise', { style: { left: pos(v.mitte) } }, v.mitte),
    v.mark !== undefined && h('span.mark', { style: { left: pos(v.mark) } }, h('b', {}, v.mark)),
    v.arrow && h('span.pfeil', { style: { left: pos(v.arrow.at), '--p': (v.arrow.at - v.min) / (v.max - v.min) } }, h('span.pfeil-box', {}, cell(v.arrow.slot, slot))));
  const root = h('div.v-line', { class: [v.arrow && 'mit-pfeil', v.mark !== undefined && 'mit-marke', input && 'tippen'].filter(Boolean).join(' ') }, bar);
  if (!input) return root;

  // Antippen oder ziehen: der Stein rastet auf dem nächsten Strich ein.
  const stein = h('span.stein', { hidden: true });
  bar.append(stein);
  const place = (val) => {
    stein.hidden = false;
    stein.style.left = pos(val);
    root.setAttribute('aria-valuenow', val);
  };
  const set = (n) => {
    const val = Math.max(v.min, Math.min(v.max, n));
    place(val);
    input.set(val);
  };
  const at = (e) => {
    const r = bar.getBoundingClientRect();
    set(v.min + Math.round(((e.clientX - r.left) / r.width) * count) * v.step);
  };
  let down = false;
  Object.assign(root, { tabIndex: 0 });
  root.setAttribute('role', 'slider');
  root.setAttribute('aria-label', 'Stelle auf dem Zahlenstrahl');
  root.setAttribute('aria-valuemin', v.min);
  root.setAttribute('aria-valuemax', v.max);
  root.addEventListener('pointerdown', (e) => { if (input.locked()) return; down = true; try { root.setPointerCapture(e.pointerId); } catch { /* nicht unterstützt */ } at(e); });
  root.addEventListener('pointermove', (e) => down && !input.locked() && at(e));
  root.addEventListener('pointerup', () => (down = false));
  root.addEventListener('pointercancel', () => (down = false));
  root.nudge = (d) => { if (!input.locked()) set((input.get() ?? v.min) + d * v.step); };
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault(), root.nudge(e.key === 'ArrowLeft' ? -1 : 1);
  });
  if (input.get() !== undefined) place(input.get());
  root.show = (n, cls) => bar.append(h('span.stein', { class: cls, style: { left: pos(n) } }));
  return root;
}

const nurText = () => h('span.num', {}, '?');
export const drawView = (view, slot = nurText, input) => VIEWS[view.v](view, slot, input);
