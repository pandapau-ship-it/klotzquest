// Testmodus: wie in der Klassenarbeit. Keine Tipps, vor und zurück möglich, Auswertung am Ende. Ein angefangener Test bleibt gespeichert.
import { h, icon, coin, dialog, dauer, pct } from '../ui/dom.js';
import { taskCard } from '../ui/task.js';
import { play as snd } from '../sound.js';
import * as fx from '../effekte.js';
import { buildTest, isCorrect } from '../rounds.js';
import { checkBadges } from '../badges.js';
import { verdieneMega } from '../master.js';
import * as store from '../store.js';

const show = (v) => (v ?? []).map((x) => (x === undefined || x === null || x === '' ? '–' : String(x))).join(' · ') || '–';
const answered = (task, g) => !!g && task.answer.every((_, i) => (g[i] ?? '') !== '');
export const testRuns = (p, subject, test) => p.sessions.filter((s) => s.kind === 'test' && s.subject === subject.id && s.test === test.id);

export function testScreen({ subject, test, go }) {
  const p = store.profile();
  let run = p.running;
  if (!run || run.subject !== subject.id || run.test !== test.id) {
    run = p.running = { subject: subject.id, test: test.id, attempt: testRuns(p, subject, test).length + 1, start: Date.now(), at: 0, ms: 0, given: {}, times: {} };
  }
  const tasks = buildTest(subject, test, run.attempt);
  let card, t0 = Date.now(), done = false;

  const nav = h('nav.testnav', { 'aria-label': 'Aufgaben' });
  const slot = h('div.taskslot');
  const el = h('main.testplay', {},
    h('header.playbar', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Test unterbrechen', onclick: () => go(`#/tests/${subject.id}`) }, icon('close')), h('strong', {}, test.name), h('button.btn.klein', { type: 'button', onclick: abgeben }, 'Abgeben')),
    nav, h('div.panel', {}, slot));

  function clock() {
    const dt = Math.min(Date.now() - t0, 180000);
    run.ms += dt;
    run.times[run.at] = (run.times[run.at] ?? 0) + dt;
    t0 = Date.now();
  }
  function open(i) {
    clock();
    run.at = i;
    store.save();
    const task = tasks[i];
    card = taskCard(task, {
      given: run.given[i], submitLabel: i < tasks.length - 1 ? 'Weiter' : 'Test abgeben',
      onchange: (g) => ((run.given[i] = g), store.save(), dots()),
      onsubmit: () => (i < tasks.length - 1 ? open(i + 1) : abgeben()),
    });
    const zurueck = h('button.btn', { type: 'button', disabled: i === 0, onclick: () => open(i - 1) }, icon('back'), 'Vorherige');
    const skip = h('button.btn', { type: 'button', disabled: i === tasks.length - 1, onclick: () => open(i + 1) }, 'Nächste', icon('next'));
    slot.replaceChildren(h('p.zaehler', {}, `Aufgabe ${i + 1} von ${tasks.length}`), card.el, h('div.testfuss', {}, zurueck, skip));
    card.el.querySelector('h1').focus({ preventScroll: true });
    el.querySelector('.panel').scrollTop = 0;
    dots();
  }
  function dots() {
    nav.replaceChildren(...tasks.map((t, i) => h('button', { type: 'button', class: [i === run.at && 'jetzt', answered(t, run.given[i]) && 'da'].filter(Boolean).join(' '), 'aria-label': `Aufgabe ${i + 1}${answered(t, run.given[i]) ? ', beantwortet' : ''}`, 'aria-current': i === run.at ? 'step' : null, onclick: () => open(i) }, i + 1)));
  }
  function abgeben() {
    const offen = tasks.filter((t, i) => !answered(t, run.given[i])).length;
    dialog({
      title: 'Test abgeben?',
      body: h('p', {}, offen ? `${offen} ${offen === 1 ? 'Aufgabe ist' : 'Aufgaben sind'} noch offen. Offene Aufgaben zählen als falsch.` : 'Alle Aufgaben sind beantwortet. Danach siehst du dein Ergebnis.'),
      actions: [{ label: 'Noch nicht', cls: offen ? 'go' : '' }, { label: 'Abgeben', cls: offen ? '' : 'go', run: finish }],
    });
  }
  function finish() {
    clock();
    done = true;
    const items = tasks.map((task, i) => {
      const g = run.given[i] ?? [], da = answered(task, g), ok = da && isCorrect(task, g);
      if (!ok) store.addMistake(p, subject.id, task);
      return { w: task.world, s: task.skill, t: task.text, g: show(g), a: show(task.answer), ok: ok ? 1 : 0, tag: ok || !da ? null : subject.diagnose(task, g), ms: run.times[i] ?? 0 };
    });
    const score = items.filter((i) => i.ok).length;
    const coins = 20 + score * 3;
    p.running = null;
    const s = store.addSession(p, { kind: 'test', subject: subject.id, test: test.id, start: run.start, ms: run.ms, score, total: tasks.length, coins, items });
    if (score / tasks.length >= 0.5) verdieneMega(p, subject);
    const neu = checkBadges(p);
    store.save();
    snd('win');
    const punkte = h('b', {}, '0'), gewinn = h('b', {}, '0');
    el.replaceChildren(h('header.playbar', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Schließen', onclick: () => go(`#/tests/${subject.id}`) }, icon('close')), h('strong', {}, `${test.name}: Ergebnis`)),
      h('div.panel', {}, h('section.result.breit', {}, h('div.punkte', {}, punkte, ` von ${tasks.length}`), h('h1', { tabindex: '-1' }, score / tasks.length >= 0.9 ? 'Überragend!' : score / tasks.length >= 0.7 ? 'Richtig gut!' : score / tasks.length >= 0.5 ? 'Gut dabei!' : 'Dranbleiben lohnt sich!'),
        h('p.gewinn', {}, coin(), h('span', {}, '+ ', gewinn, ' Münzen')), neu.map((b) => h('p.gewinn.erfolg', {}, icon(b.ic), `Neuer Erfolg: ${b.name}`)),
        sessionDetail(s, subject),
        h('div.result-actions', {}, h('button.btn.go', { type: 'button', onclick: () => go(`#/tests/${subject.id}`) }, 'Fertig'), items.some((i) => !i.ok) && h('button.btn', { type: 'button', onclick: () => go(`#/mix/${subject.id}`) }, 'Fehler üben')))));
    fx.zaehle(punkte, score, { ms: 1200 });
    fx.zaehle(gewinn, coins, { ms: 1200 });
    if (score / tasks.length >= 0.5) fx.salut(score / tasks.length >= 0.9 ? 120 : 70);
  }

  const onkey = (e) => { if (!document.querySelector('dialog[open]') && !done) card?.key(e); };
  return {
    el,
    ready() { document.addEventListener('keydown', onkey); open(Math.min(run.at, tasks.length - 1)); },
    leave() {
      document.removeEventListener('keydown', onkey);
      if (!done) clock(), store.save();
    },
  };
}

// Ergebnis einer Runde: Themen-Überblick und jede Aufgabe. Wird auch im Elternbereich benutzt.
export function sessionDetail(s, subject) {
  if (!s.items) return h('p.muted', {}, `Einzelne Aufgaben sind für diese ältere Runde nicht mehr gespeichert. Dauer: ${dauer(s.ms)}.`);
  const themen = subject.worlds.map((w) => ({ w, list: s.items.filter((i) => i.w === w.id) })).filter((x) => x.list.length);
  return h('div.detail', {},
    themen.length > 1 && h('div.themen', {}, themen.map(({ w, list }) => {
      const ok = list.filter((i) => i.ok).length;
      return h('div', {}, h('span', {}, w.topic), h('span.balken', { role: 'img', 'aria-label': pct(ok / list.length) }, h('i', { style: { width: pct(ok / list.length).replace(' ', '') } })), h('b', {}, `${ok}/${list.length}`));
    })),
    h('ol.aufgaben', {}, s.items.map((i) => h('li', { class: i.ok ? 'ok' : 'no' }, icon(i.ok ? 'check' : 'close'), h('span', {}, i.t), h('span.antwort', {}, i.ok ? h('b', {}, i.a) : [h('s', {}, i.g), h('b', {}, i.a)]), i.b && h('small', {}, i.ok ? 'Mit Beispiel gelöst' : 'Beispiel angeschaut'), i.tag && subject.fehler[i.tag] && h('small', {}, subject.fehler[i.tag].eltern)))));
}
