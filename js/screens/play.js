// Spielrunde: links die 3D-Welt, rechts die Aufgabe. Fehler kommen am Ende der Runde noch einmal.
import { h, icon, coin, stars, dialog, toast } from '../ui/dom.js';
import { drawView } from '../ui/views.js';
import { taskCard } from '../ui/task.js';
import { stage } from '../stage.js';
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
  const queue = tasks.map((task) => ({ task, again: false }));
  const items = [];
  let solved = 0, coins = 0, row = 0, ms = 0, card = null, done = false, timer = 0;

  const scene = h('div.scene');
  const steps = h('div.steps', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-label': 'Fortschritt' }, tasks.map(() => h('i')));
  const coinCount = h('b', {}, '0');
  const slot = h('div.taskslot');
  const feedback = h('div.feedback', { 'aria-live': 'polite' });
  const el = h('main.play', {},
    h('header.playbar', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Runde beenden', onclick: leave }, icon('close')), steps, h('span.pill', {}, coin(), coinCount),
      !mix && h('button.iconbtn', { type: 'button', 'aria-label': 'So geht’s', onclick: () => introDialog(world) }, icon('help'))),
    scene, h('div.panel', {}, slot, feedback));
  const course = { hop: async () => {}, oops: async () => {}, finish: async () => {} };

  function next() {
    feedback.replaceChildren();
    feedback.className = 'feedback';
    if (!queue.length) return finish();
    const entry = queue.shift();
    const { task } = entry;
    let tries = 0, first = null;
    const t0 = Date.now();
    let mitBeispiel = false;
    card = taskCard(task, { instant: true, onsubmit, onexample: subject.beispiel && (() => exampleDialog(subject, task, () => (mitBeispiel = true))) });
    slot.replaceChildren(card.el);
    card.el.querySelector('h1').focus({ preventScroll: true });
    el.querySelector('.panel').scrollTop = 0;

    async function onsubmit(given) {
      tries++;
      const ok = isCorrect(task, given);
      const tag = ok ? null : subject.diagnose(task, given);
      if (tries === 1) {
        first = given;
        const dt = Math.min(Date.now() - t0, 120000);
        ms += dt;
        if (!entry.again) items.push({ w: task.world, s: task.skill, t: task.text, g: show(given), a: show(task.answer), ok: ok ? 1 : 0, tag, ms: dt, ...(mitBeispiel ? { b: 1 } : {}) });
        if (ok) store.solveMistake(p, task);
        else if (!entry.again) store.addMistake(p, subject.id, task);
      }
      const last = tries >= 2 || task.options?.length === 2;
      card.mark(given, !ok && last);
      if (ok) {
        card.noExample();
        const plus = tries === 1 && !entry.again ? 5 : 2;
        coins += plus;
        row = tries === 1 ? row + 1 : 0;
        coinCount.textContent = coins;
        snd('good');
        steps.children[solved].className = tries === 1 && !entry.again ? 'voll' : 'halb';
        solved++;
        course.hop();
        say('gut', row >= 3 ? `${row} richtig in Folge!` : LOB[(items.length + solved) % LOB.length], tries > 1 ? task.explain : null);
        timer = setTimeout(next, tries > 1 ? 2600 : 1150);
      } else {
        row = 0;
        snd('bad');
        course.oops();
        const hilfe = task.view.line ? null : task.help; // Zahlenstrahl nicht doppelt zeigen
        const tipp = tag ? subject.fehler[tag].kind : null;
        if (!last) {
          say('tipp', tipp ?? 'Noch nicht ganz.', task.hint, hilfe, h('button.btn.go', { type: 'button', onclick: again }, 'Nochmal versuchen'));
        } else {
          // Zweimal falsch: Lösung zeigen. Beim ersten Durchgang kommt die Aufgabe am Ende noch einmal.
          if (!entry.again) queue.push({ task, again: true });
          else steps.children[solved].className = 'halb', solved++, course.hop(false);
          say('loesung', `Richtig ist: ${show(task.answer)}`, task.explain, hilfe, h('button.btn.go', { type: 'button', onclick: next }, 'Weiter'));
        }
      }
      steps.setAttribute('aria-valuenow', solved);
      function again() {
        feedback.replaceChildren();
        feedback.className = 'feedback';
        card.retry(given);
      }
    }
  }

  function say(art, titel, text, help, knopf) {
    feedback.className = `feedback an ${art}`;
    feedback.replaceChildren(h('div', {}, h('strong', {}, icon(art === 'gut' ? 'check' : 'bulb'), titel), text && h('p', {}, text), help && drawView(help)), knopf ?? '');
    knopf?.focus({ preventScroll: true });
    if (knopf) feedback.scrollIntoView({ block: 'nearest' });
  }

  const record = (aborted) => {
    const score = items.filter((i) => i.ok).length;
    return store.addSession(p, { kind: mix ? 'mix' : 'level', subject: subject.id, world: world?.id ?? null, level: level ?? null, start, ms, score, total: aborted ? items.length : total, coins, items, ...(aborted ? { aborted: true } : {}) });
  };

  function leave() {
    if (done || !items.length) return go(back());
    dialog({ title: 'Runde beenden?', body: h('p', {}, 'Deine Münzen behältst du. Das Level zählt aber noch nicht als geschafft.'), actions: [{ label: 'Weiterspielen', cls: 'go' }, { label: 'Beenden', run: () => go(back()) }] });
  }
  const back = () => (mix ? '#/' : `#/welt/${subject.id}/${world.id}`);

  function finish() {
    done = true;
    const score = items.filter((i) => i.ok).length;
    const n = store.starsFor(score, total);
    coins += n * 5;
    record(false);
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
      Object.assign(course, stage.course(scene, p.avatar, mix ? 'arena' : world.theme, total));
      document.addEventListener('keydown', onkey);
      next();
      if (!mix && !p.intro[`${subject.id}/${world.id}`]) {
        p.intro[`${subject.id}/${world.id}`] = 1;
        store.save();
        introDialog(world);
      }
    },
    leave() {
      clearTimeout(timer);
      document.removeEventListener('keydown', onkey);
      if (!done && items.length) record(true);
    },
  };
}
