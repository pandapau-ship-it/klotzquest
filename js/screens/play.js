// Spielrunde: links die 3D-Welt, rechts die Aufgabe. Fehler kommen am Ende der Runde noch einmal.
import { h, icon, coin, stars, dialog, toast } from '../ui/dom.js';
import { drawView } from '../ui/views.js';
import { taskCard } from '../ui/task.js';
import { startScene, MODES } from '../scenes.js';
import { play as snd } from '../sound.js';
import { exampleDialog } from '../ui/example.js';
import { buildLevel, buildMix, isCorrect } from '../rounds.js';
import { checkBadges } from '../badges.js';
import * as store from '../store.js';

const LOB = ['Stark!', 'Richtig!', 'Super!', 'Genau!', 'Klasse!', 'Volltreffer!'];
const show = (v) => v.map(String).join(' · ');

export function introDialog(world, onclose) {
  dialog({
    title: world.topic, cls: 'intro',
    body: h('div', {}, h('div.intro-view', {}, drawView(world.intro.view)), h('ul', {}, world.intro.text.map((t) => h('li', {}, t)))),
    actions: [{ label: 'Alles klar', cls: 'go' }], onclose,
  });
}

export function playScreen({ subject, world, level, go }) {
  const p = store.profile();
  const mix = !world;
  const tasks = mix ? buildMix(subject, p) : buildLevel(world, level);
  const total = tasks.length;
  const start = Date.now();
  // Jede Aufgabe merkt sich ihren Stand, damit man vor und zurück blättern kann.
  const entries = tasks.map((task, i) => ({ task, i, again: false, tries: 0, given: [], done: false, ms: 0 }));
  let pos = 0, solved = 0, coins = 0, row = 0, card = null, done = false, timer = 0, t0 = 0;
  const results = () => entries.filter((e) => e.item).map((e) => e.item);

  // Die Kniffel-Runde wechselt die Szene von Mal zu Mal.
  const mode = mix ? Object.keys(MODES)[p.sessions.length % Object.keys(MODES).length] : world.levels[level - 1].spiel;
  const scene = h('div.scene', {}, h('p.szene-titel', {}, MODES[mode]?.text));
  const steps = h('div.steps', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-label': 'Fortschritt' }, tasks.map(() => h('i')));
  const coinCount = h('b', {}, '0');
  const slot = h('div.taskslot');
  const feedback = h('div.feedback', { 'aria-live': 'polite' });
  const prev = h('button.btn', { type: 'button', onclick: () => open(pos - 1) }, icon('back'), 'Vorherige');
  const forward = h('button.btn', { type: 'button', onclick: () => (pos < entries.length - 1 ? open(pos + 1) : advance()) });
  const nav = h('nav.blaettern', { 'aria-label': 'Aufgaben blättern' }, prev, forward);
  const el = h('main.play', {},
    h('header.playbar', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Runde beenden', onclick: leave }, icon('close')), steps, h('span.pill', {}, coin(), coinCount),
      subject.beispiel && h('button.iconbtn.info', { type: 'button', 'aria-label': 'Beispiel zeigen', onclick: example }, icon('bulb'))),
    scene, h('div.panel', {}, slot, feedback), nav);
  const course = { hop: async () => {}, oops: async () => {}, finish: async () => {} };

  // Zur nächsten offenen Aufgabe, erst nach hinten, dann von vorne. Ist keine mehr offen, kommt das Ergebnis.
  function advance() {
    let i = entries.findIndex((e, k) => k > pos && !e.done);
    if (i === -1) i = entries.findIndex((e) => !e.done);
    if (i === -1) finish();
    else open(i);
  }

  function clock() {
    const e = entries[pos];
    if (!e.done) e.ms = Math.min(e.ms + Date.now() - t0, 120000);
    t0 = Date.now();
  }

  function open(i) {
    clearTimeout(timer);
    if (t0) clock();
    t0 = Date.now();
    pos = i;
    const entry = entries[pos], { task } = entry;
    feedback.replaceChildren();
    feedback.className = 'feedback';
    card = taskCard(task, { instant: true, given: entry.given, wrong: entry.done ? null : entry.wrong, onchange: (g) => (entry.given = g), onsubmit: (g) => answer(entry, g), onexample: subject.beispiel && example });
    slot.replaceChildren(card.el);
    if (entry.done) {
      card.mark(entry.given, !entry.right);
      say(entry.right ? 'gut' : 'loesung', entry.right ? 'Schon gelöst' : `Richtig ist: ${show(task.answer)}`, task.explain, entry.right || task.view.line ? null : task.help);
    }
    paintNav();
    card.el.querySelector('h1').focus({ preventScroll: true });
    el.querySelector('.panel').scrollTop = 0;
  }

  // Fertig gelöstes Beispiel mit anderen Zahlen. Wer es vor der ersten Antwort ansieht, bekommt das im Verlauf vermerkt.
  function example() {
    if (done) return;
    clearTimeout(timer);
    const entry = entries[pos];
    exampleDialog(subject, entry.task, () => { if (!entry.tries) entry.example = true; });
  }

  function paintNav() {
    prev.disabled = pos === 0;
    const ende = pos === entries.length - 1 && entries.every((e) => e.done);
    forward.replaceChildren(ende ? 'Ergebnis' : 'Nächste', icon('next'));
    forward.disabled = pos === entries.length - 1 && !ende && entries.every((e, k) => k === pos || e.done);
    [...steps.children].forEach((s, i) => s.classList.toggle('jetzt', i === entries[pos].i));
    steps.setAttribute('aria-valuenow', solved);
  }
  const fill = (entry, cls) => {
    steps.children[entry.i].classList.add(cls);
    solved++;
  };

  function answer(entry, given) {
    const { task } = entry;
    clock();
    entry.given = given;
    entry.tries++;
    const ok = isCorrect(task, given), tag = ok ? null : subject.diagnose(task, given), first = entry.tries === 1;
    if (first && !entry.again) entry.item = { w: task.world, s: task.skill, t: task.text, g: show(given), a: show(task.answer), ok: ok ? 1 : 0, tag, ms: entry.ms, ...(entry.example ? { b: 1 } : {}) };
    if (first && ok) store.solveMistake(p, task);
    else if (first && !entry.again) store.addMistake(p, subject.id, task);

    const last = entry.tries >= 2 || task.options?.length === 2;
    card.mark(given, !ok && last);
    if (ok) {
      entry.done = entry.right = true;
      const direkt = first && !entry.again;
      coins += direkt ? 5 : 2;
      row = first ? row + 1 : 0;
      coinCount.textContent = coins;
      snd('good');
      fill(entry, direkt ? 'voll' : 'halb');
      course.hop();
      say('gut', row >= 3 ? `${row} richtig in Folge!` : LOB[(solved * 5 + row) % LOB.length], first ? null : task.explain);
      timer = setTimeout(advance, first ? 1150 : 2600);
    } else {
      row = 0;
      entry.wrong = given;
      snd('bad');
      course.oops();
      const tipp = tag ? subject.fehler[tag].kind : null;
      const hilfe = task.view.line ? null : task.help; // Zahlenstrahl nicht doppelt zeigen
      if (!last) {
        say('tipp', tipp ?? 'Noch nicht ganz.', task.hint, hilfe, h('button.btn.go', { type: 'button', onclick: again }, 'Nochmal versuchen'));
      } else {
        // Zweimal falsch: Lösung zeigen. Beim ersten Durchgang kommt die Aufgabe am Ende noch einmal.
        entry.done = true;
        if (!entry.again) entries.push({ task, i: entry.i, again: true, tries: 0, given: [], done: false, ms: 0 });
        else fill(entry, 'halb'), course.hop(false);
        say('loesung', `Richtig ist: ${show(task.answer)}`, task.explain, hilfe, h('button.btn.go', { type: 'button', onclick: advance }, 'Weiter'));
      }
    }
    paintNav();
    // Der kurze Tipp bleibt beim zweiten Versuch stehen.
    function again() {
      const kurz = feedback.querySelector('strong');
      feedback.className = 'feedback an kurz';
      feedback.replaceChildren(h('div', {}, kurz, task.input === 'slots' && task.maxLen !== 1 && h('p', {}, 'Tippe eine Ziffer an, um sie zu ändern.')));
      card.retry(given);
    }
  }

  function say(art, titel, text, help, knopf) {
    feedback.className = `feedback an ${art}`;
    feedback.replaceChildren(h('div', {}, h('strong', {}, icon(art === 'gut' ? 'check' : 'bulb'), titel), text && h('p', {}, text), help && drawView(help)), knopf ?? '');
    knopf?.focus({ preventScroll: true });
    if (knopf) feedback.scrollIntoView({ block: 'nearest' });
  }

  const record = (aborted) => {
    const items = results(), score = items.filter((i) => i.ok).length;
    return store.addSession(p, { kind: mix ? 'mix' : 'level', subject: subject.id, world: world?.id ?? null, level: level ?? null, start, ms: entries.reduce((n, e) => n + e.ms, 0), score, total: aborted ? items.length : total, coins, items, ...(aborted ? { aborted: true } : {}) });
  };

  function leave() {
    if (done || !results().length) return go(back());
    dialog({ title: 'Runde beenden?', body: h('p', {}, 'Deine Münzen behältst du. Das Level zählt aber noch nicht als geschafft.'), actions: [{ label: 'Weiterspielen', cls: 'go' }, { label: 'Beenden', run: () => go(back()) }] });
  }
  const back = () => (mix ? '#/' : `#/welt/${subject.id}/${world.id}`);

  function finish() {
    done = true;
    const items = results();
    const score = items.filter((i) => i.ok).length;
    const n = store.starsFor(score, total);
    coins += n * 5;
    record(false);
    if (!mix && n) store.earnBonus(p, subject, world);
    const bonus = !mix && n > 0 && store.bonusRounds(p, subject, world) > 0;
    const neu = checkBadges(p);
    store.save();
    snd(n ? 'win' : 'good');
    course.finish(n > 0);
    coinCount.textContent = coins;
    const falsch = items.filter((i) => !i.ok);
    const hatNext = !mix && level < world.levels.length && n > 0;
    el.classList.add('fertig');
    feedback.className = 'feedback';
    feedback.replaceChildren();
    slot.replaceChildren(h('section.result', {},
      stars(n), h('h1', { tabindex: '-1' }, n === 3 ? 'Perfekt!' : n ? 'Geschafft!' : 'Gut geübt!'),
      h('p.lead', {}, `${score} von ${total} beim ersten Versuch richtig.`, !n && !mix ? ' Ab 5 richtigen gibt es einen Stern.' : ''),
      h('p.gewinn', {}, coin(), `+ ${coins} Münzen`),
      neu.map((b) => h('p.gewinn', {}, icon(b.ic), `Neuer Erfolg: ${b.name}`)),
      falsch.length > 0 && h('details.nachlese', {}, h('summary', {}, `${falsch.length} ${falsch.length === 1 ? 'Aufgabe' : 'Aufgaben'} zum Anschauen`), h('ul', {}, falsch.map((i) => h('li', {}, h('span', {}, i.t), h('b', {}, i.a))))),
      bonus && h('button.btn.bonus-btn.gross', { type: 'button', onclick: () => go(`#/bonus/${subject.id}/${world.id}`) }, icon('bolt'), 'Bonusspiel starten'),
      h('div.result-actions', {},
        hatNext ? h('button.btn.go', { type: 'button', onclick: () => go(`#/spiel/${subject.id}/${world.id}/${level + 1}`) }, 'Nächstes Level') : h('button.btn.go', { type: 'button', onclick: () => go(back()) }, 'Fertig'),
        h('button.btn', { type: 'button', onclick: () => go(location.hash, true) }, mix ? 'Noch eine Runde' : 'Nochmal'),
        hatNext && h('button.btn', { type: 'button', onclick: () => go(back()) }, 'Zur Welt'))));
    slot.querySelector('h1').focus({ preventScroll: true });
    if (store.saveFailed()) toast('Speichern hat nicht geklappt. Ist der Speicher voll?', 'close');
  }

  const onkey = (e) => { if (!document.querySelector('dialog[open]') && !done) card?.key(e); };
  return {
    el,
    ready() {
      Object.assign(course, startScene(mode, scene, p.avatar, mix ? 'arena' : world.theme, total));
      document.addEventListener('keydown', onkey);
      open(0);
      if (!mix && !p.intro[`${subject.id}/${world.id}`]) {
        p.intro[`${subject.id}/${world.id}`] = 1;
        store.save();
        introDialog(world);
      }
    },
    leave() {
      clearTimeout(timer);
      document.removeEventListener('keydown', onkey);
      if (!done && results().length) clock(), record(true);
    },
  };
}
