// Grundprinzipien: Übersicht und die einzelnen kurzen Lektionen. Erst zeigen, dann Mini-Aufgaben zum Antippen.
import { h, icon, coin } from '../ui/dom.js';
import { drawView } from '../ui/views.js';
import { stage } from '../stage.js';
import { play as snd, canSpeak, speak, hush } from '../sound.js';
import { makeRng } from '../rng.js';
import { koennen } from '../stats.js';
import { getWorld } from '../subjects/index.js';
import { checkBadges } from '../badges.js';
import * as fx from '../effekte.js';
import * as store from '../store.js';

export const grundKey = (subject, g) => `${subject.id}/${g.id}`;
export const geschafft = (p, subject) => subject.grund.filter((g) => p.grund[grundKey(subject, g)]).length;
const LOB = ['Genau!', 'Stark!', 'Richtig!', 'Super!', 'Klasse!'];

export function grundScreen({ subject, go }) {
  const p = store.profile(), n = geschafft(p, subject);
  return {
    el: h('main.page', {},
      h('div.hello', {}, h('h1', {}, 'Tricks'), h('span.chip', {}, icon('check'), `${n} von ${subject.grund.length} verstanden`)),
      h('p.lead', {}, 'Hier lernst du, wie die Aufgaben funktionieren. Jeder Trick dauert nur etwa zwei Minuten.'),
      h('ol.levels.grundliste', {}, subject.grund.map((g) => {
        const da = p.grund[grundKey(subject, g)];
        return h('li', {}, h('button.level', { type: 'button', onclick: () => go(`#/grund/${subject.id}/${g.id}`) }, h('span.zeichen', { 'aria-hidden': 'true' }, g.zeichen),
          h('span.level-text', {}, h('b', {}, g.name), h('small', {}, `Hilft dir bei: ${getWorld(subject, g.welt).topic}`)), da ? h('span.haken', { role: 'img', 'aria-label': 'Verstanden' }, icon('check')) : h('span.playbtn', {}, icon('play'))));
      }))),
  };
}

// `von`: die Welt, aus der das Kind kommt. Dorthin geht es danach auch wieder zurück, gleich ins passende Level.
export function lektionScreen({ subject, lektion: g, von, go }) {
  const p = store.profile(), start = Date.now(), aufgaben = g.aufgaben(makeRng(start));
  const total = g.schritte.length + aufgaben.length;
  const box = h('div.scene.lehrer'), blase = h('p.blase', { 'aria-live': 'polite' }), panel = h('div.panel');
  const steps = h('div.steps', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-label': 'Fortschritt' }, Array.from({ length: total }, () => h('i')));
  const pille = h('span.pill', {}, coin(), h('b', {}, '0'));
  const zurueck = h('button.btn', { type: 'button', onclick: () => zeige(pos - 1) }, icon('back'), 'Zurück');
  const weiter = h('button.btn.go', { type: 'button', onclick: () => (snd('tap'), zeige(pos + 1)) }, 'Weiter', icon('next'));
  const nav = h('nav.blaettern', { 'aria-label': 'Blättern' }, zurueck, weiter);
  const el = h('main.play.lektion', {}, h('header.playbar', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Beenden', onclick: () => go(von ? `#/welt/${subject.id}/${von.id}` : `#/grund/${subject.id}`) }, icon('close')), steps, pille), box, panel, nav);
  box.append(blase);
  const uebersicht = `#/grund/${subject.id}`, items = [], fertig = new Set();
  let pos = 0, figur = null, timer = 0, t0 = 0;

  const vorlesen = (t) => h('button.iconbtn', { type: 'button', 'aria-label': 'Vorlesen', onclick: () => speak(t) }, icon('speak'));
  const sagt = (t) => { if (canSpeak() && store.get().settings.sound) speak(t); };
  const kopf = (t) => h('div.prompt', {}, h('h1', { tabindex: '-1' }, t), canSpeak() && vorlesen(t));

  function zeige(i) {
    clearTimeout(timer);
    hush();
    pos = i;
    if (i >= total) return ende();
    const lernen = i < g.schritte.length;
    [...steps.children].forEach((s, k) => (s.classList.toggle('jetzt', k === i), s.classList.toggle('voll', k < i || fertig.has(k))));
    steps.setAttribute('aria-valuenow', i);
    zurueck.hidden = i === 0;
    weiter.hidden = !lernen && !fertig.has(i);
    if (lernen) {
      const s = g.schritte[i];
      blase.textContent = i ? 'Schau genau hin!' : 'Ich zeige dir einen Trick!';
      panel.replaceChildren(h('section.task.erklaerung', {}, kopf(s.text), h('div.view', {}, drawView(s.view))));
      sagt(s.text);
    } else frage(i);
    panel.querySelector('h1').focus({ preventScroll: true });
    panel.scrollTop = 0;
  }

  function frage(i) {
    const a = aufgaben[i - g.schritte.length], tipp = h('div.feedback', { 'aria-live': 'polite' });
    let versuche = 0;
    t0 = Date.now();
    blase.textContent = i === g.schritte.length ? 'Jetzt du!' : 'Und die hier?';
    const knoepfe = new Map();
    const waehle = (k) => {
      const b = knoepfe.get(k), ok = k === a.answer;
      if (!versuche++) items.push({ w: 'grund', s: g.id, t: a.prompt, g: wort(a, k), a: wort(a, a.answer), ok: ok ? 1 : 0, tag: null, ms: Math.min(Date.now() - t0, 120000) });
      if (!ok) {
        // Nichts geht verloren: Tipp ansehen und gleich noch einmal probieren.
        snd('bad');
        b.classList.add('no');
        b.disabled = true;
        fx.ruettel(b);
        blase.textContent = 'Fast! Probier es noch mal.';
        tipp.className = 'feedback an tipp';
        tipp.replaceChildren(h('div', {}, h('strong', {}, icon('bulb'), a.hint)));
        return;
      }
      b.classList.add('ok');
      for (const x of knoepfe.values()) x.disabled = true;
      fertig.add(i);
      steps.children[i].classList.add('voll');
      const [x, y] = fx.mitteVon(b);
      snd('good', fertig.size - 1);
      fx.ring(x, y, { r: 95, farbe: '#7dffb8' });
      fx.blitz(x, y, { r: 110, farbe: '#7dffb8' });
      fx.spritz(x, y, { n: 14, kraft: 400, r: 15 });
      figur?.jubel();
      blase.textContent = LOB[i % LOB.length];
      tipp.className = 'feedback an gut';
      tipp.replaceChildren(h('div', {}, h('strong', {}, icon('check'), a.explain)));
      weiter.hidden = false;
      weiter.focus({ preventScroll: true });
      timer = setTimeout(() => zeige(pos + 1), versuche > 1 ? 5000 : 3600);
    };
    const ziffer = a.input === 'ziffer' ? (k) => {
      const b = h('button', { type: 'button', 'aria-label': `${stelle(k)} Ziffer: ${wort(a, k)}`, onclick: () => waehle(k) });
      knoepfe.set(k, b);
      return b;
    } : null;
    const antworten = a.input === 'choice' && h('div.options', { class: a.options.length === 3 ? 'drei' : '' }, a.options.map((o) => {
      const b = h('button.option', { type: 'button', onclick: () => waehle(o) }, o);
      knoepfe.set(o, b);
      return b;
    }));
    panel.replaceChildren(h('section.task', {}, kopf(a.prompt), a.view && h('div.view', {}, drawView(a.view, ziffer ?? undefined)), antworten, tipp));
  }

  function ende() {
    const key = grundKey(subject, g), neu = !p.grund[key], coins = neu ? 15 : 3;
    const welt = von ?? getWorld(subject, g.welt), level = von ? koennen(p, subject).themen.find((t) => t.world === von).level : g.level, offen = level === 1 || p.levels[`${subject.id}/${welt.id}/${level - 1}`]?.stars > 0;
    p.grund[key] = { n: (p.grund[key]?.n ?? 0) + 1, t: Date.now() };
    store.addSession(p, { kind: 'grund', subject: subject.id, grund: g.id, start, ms: Date.now() - start, score: items.filter((x) => x.ok).length, total: items.length, coins, items });
    const erfolge = checkBadges(p);
    store.save();
    const naechste = subject.grund.find((x) => !p.grund[grundKey(subject, x)]), gewinn = h('b', {}, '0');
    [...steps.children].forEach((s) => (s.classList.remove('jetzt'), s.classList.add('voll')));
    nav.hidden = true;
    blase.textContent = 'Du hast es verstanden!';
    panel.replaceChildren(h('section.result', {}, h('span.haken.gross', {}, icon('check')), h('h1', { tabindex: '-1' }, 'Verstanden!'),
      h('div.merksatz', {}, h('small', {}, 'Merke dir'), h('p', {}, g.merke), canSpeak() && vorlesen(g.merke)),
      h('p.gewinn', {}, coin(), h('span', {}, '+ ', gewinn, ' Münzen')), erfolge.map((b) => h('p.gewinn.erfolg', {}, icon(b.ic), `Neuer Erfolg: ${b.name}`)),
      h('div.result-actions', {},
        h('button.btn.go', { type: 'button', onclick: () => go(offen ? `#/spiel/${subject.id}/${welt.id}/${level}` : `#/welt/${subject.id}/${welt.id}`) }, offen ? `Level ${level} spielen` : `Jetzt üben: ${welt.name}`),
        naechste && h('button.btn', { type: 'button', onclick: () => go(`#/grund/${subject.id}/${naechste.id}`) }, 'Nächster Trick'),
        h('button.btn', { type: 'button', onclick: () => go(uebersicht) }, 'Zur Übersicht'))));
    panel.querySelector('h1').focus({ preventScroll: true });
    snd('win');
    figur?.jubel();
    fx.plopp(panel.querySelector('.haken'));
    fx.zaehle(gewinn, coins);
    fx.zaehle(pille.querySelector('b'), coins, { ms: 900 });
    fx.muenzflug(...fx.mitteVon(gewinn), pille, Math.min(10, coins));
    fx.salut(neu ? 70 : 30);
  }

  return {
    el,
    ready() {
      const welt = getWorld(subject, g.welt);
      figur = stage.avatar(box, p.avatar, { themeId: welt.theme });
      stage.abstand(blase.offsetTop + blase.offsetHeight); // die Sprechblase soll den Kopf nicht verdecken
      zeige(0);
    },
    leave() {
      clearTimeout(timer);
      hush();
    },
  };
}
const stelle = (k) => ({ H: 'Vordere', Z: 'Mittlere', E: 'Hintere' })[k];
const wort = (a, k) => (a.input === 'ziffer' ? String(a.view.d['HZE'.indexOf(k)]) : k);
