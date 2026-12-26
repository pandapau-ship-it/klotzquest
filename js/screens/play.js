// Spielrunde: links die 3D-Welt, rechts die Aufgabe. Fehler kommen am Ende der Runde noch einmal.
import { h, icon, coin, stars, dialog, toast } from '../ui/dom.js';
import { drawView } from '../ui/views.js';
import { taskCard } from '../ui/task.js';
import { startScene, MODES } from '../scenes.js';
import { makeWahl, frageCard } from '../ui/wahl.js';
import { stage } from '../stage.js';
import { play as snd } from '../sound.js';
import * as fx from '../effekte.js';
import { exampleDialog } from '../ui/example.js';
import { tricksFuer } from '../stats.js';
import { buildLevel, buildMix, isCorrect } from '../rounds.js';
import { checkBadges } from '../badges.js';
import { ungesehen, verdieneMega, megaRunden } from '../master.js';
import * as store from '../store.js';

const LOB = ['Stark!', 'Richtig!', 'Super!', 'Genau!', 'Klasse!', 'Volltreffer!'];
const show = (v) => v.map(String).join(' · ');

function introDialog(world, onclose) {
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
  const daneben = Object.keys(MODES).filter((m) => !MODES[m].drin);
  const mode = mix ? daneben[p.sessions.length % daneben.length] : world.levels[level - 1].spiel;
  // Manche Levels spielen ganz in der 3D-Welt: Die Antworten stehen dort auf Toren oder Bausteinen.
  const wahl = MODES[mode].drin ? makeWahl(pick) : null;
  let busy = false;
  const scene = h('div.scene', {}, h('p.szene-titel', {}, MODES[mode].text), wahl?.el);
  const steps = h('div.steps', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-label': 'Fortschritt' }, tasks.map(() => h('i')));
  const coinCount = h('b', {}, '0');
  const pille = h('span.pill', {}, coin(), coinCount);
  const slot = h('div.taskslot');
  const feedback = h('div.feedback', { 'aria-live': 'polite' });
  const prev = h('button.btn', { type: 'button', onclick: () => open(pos - 1) }, icon('back'), 'Vorherige');
  const forward = h('button.btn', { type: 'button', onclick: () => (pos < entries.length - 1 ? open(pos + 1) : advance()) });
  const nav = h('nav.blaettern', { 'aria-label': 'Aufgaben blättern' }, prev, forward);
  const el = h('main.play', { class: wahl ? 'drin' : '' },
    h('header.playbar', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Runde beenden', onclick: leave }, icon('close')), steps, pille,
      subject.beispiel && h('button.iconbtn.info', { type: 'button', 'aria-label': 'Beispiel zeigen', onclick: example }, icon('bulb'))),
    scene, h('div.panel', {}, slot, feedback), nav);
  const course = { frage() {}, hop: async () => {}, oops: async () => {}, finish: async () => {} };

  // Richtig: Sterne sprühen aus der Antwort, die Münzen fliegen nach oben. Je länger die Serie, desto mehr ist los.
  function feiere([x, y], plus) {
    const heiss = Math.min(row, 8);
    fx.blitz(x, y, { r: 120, farbe: '#7dffb8' });
    fx.ring(x, y, { r: 95 + heiss * 8, farbe: row >= 3 ? '#ffc533' : '#7dffb8' });
    fx.spritz(x, y, { n: 10 + heiss * 2, kraft: 380 + heiss * 25, r: 15 });
    fx.schrift(x, y - 50, `+${plus}`, { r: 40 });
    fx.muenzflug(x, y, pille, plus);
    fx.zaehle(coinCount, coins, { ms: 900 });
    if (row >= 3) fx.schrift(innerWidth / 2, innerHeight * (wahl ? 0.6 : 0.3), `${row} in Folge!`, { r: 40 + heiss * 3, farbe: row >= 6 ? '#ff9ed2' : '#ffd84a', dauer: 1.2 });
    if (row === 3 || row === 5 || row === 8) snd('serie', row / 3), fx.spritz(x, y, { n: 30, art: 'konfetti', farben: fx.BUNT, kraft: 700, r: 16, dauer: 1.4 });
  }
  // Funken dort, wo die Figur in der 3D-Welt gerade ankommt
  function landung() {
    if (!stage.figur || !stage.el || done) return;
    const o = stage.figur.getWorldPosition(stage.figur.position.clone()), [x, y] = stage.ort(o.x, o.y + 0.9, o.z), b = scene.getBoundingClientRect();
    if (x > b.left && x < b.right && y > b.top && y < b.bottom) fx.spritz(x, y, { n: 9, farben: ['#ffffff', '#ffd84a', '#7dffb8'], kraft: 300, r: 13 }), fx.ring(x, y, { r: 80 });
  }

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
    busy = false;
    if (wahl) {
      entry.wahl ??= subject.auswahl(task);
      entry.weg ??= new Set();
      card = frageCard(task, { onexample: subject.beispiel && example, onkey: wahl.key });
      course.frage(entry.wahl.length, entry.done ? new Set([...entry.wahl.keys()].filter((i) => !isCorrect(task, entry.wahl[i]))) : entry.weg);
      if (entry.done) wahl.leer();
      else wahl.zeige(entry.wahl, entry.weg);
    } else card = taskCard(task, { instant: true, given: entry.given, wrong: entry.done ? null : entry.wrong, onchange: (g) => (entry.given = g), onsubmit: (g) => answer(entry, g), onexample: subject.beispiel && example });
    slot.replaceChildren(card.el);
    if (entry.done) {
      card.mark(entry.given, !entry.right);
      say(entry.right ? 'gut' : 'loesung', entry.right ? 'Schon gelöst' : `Richtig ist: ${show(task.answer)}`, task.explain, entry.right || task.view.line ? null : task.help, entry.right ? null : nochmalKnopf(entry));
    }
    paintNav();
    card.el.querySelector('h1').focus({ preventScroll: true });
    el.querySelector('.panel').scrollTop = 0;
    freiraum();
  }

  // Die Kamera soll nur den Platz unter der Fragekarte und über den Knöpfen nutzen.
  function freiraum() {
    if (!wahl) return;
    const s = scene.getBoundingClientRect();
    stage.abstand(Math.max(0, el.querySelector('.panel').getBoundingClientRect().bottom - s.top), Math.max(0, s.bottom - nav.getBoundingClientRect().top));
  }

  // Antippen in der 3D-Welt
  function pick(i) {
    const entry = entries[pos];
    if (busy || entry.done || entry.weg.has(i)) return;
    entry.nr = i;
    if (!isCorrect(entry.task, entry.wahl[i])) entry.weg.add(i);
    answer(entry, entry.wahl[i]);
  }
  // Erst zu Ende spielen, dann weiter. Hat das Kind inzwischen geblättert, bleibt es dort.
  async function spiele(entry, zaehlt) {
    busy = true;
    const i = entry.wahl.findIndex((a) => isCorrect(entry.task, a));
    wahl.zustand(i, 'ok');
    await course.hop(i, zaehlt);
    if (!stage.ok) await new Promise((r) => setTimeout(r, 1000));
    if (entries[pos] === entry && busy && !done) advance();
  }

  // Fertig gelöstes Beispiel mit anderen Zahlen. Wer es vor der ersten Antwort ansieht, bekommt das im Verlauf vermerkt.
  function example() {
    if (done) return;
    clearTimeout(timer);
    const entry = entries[pos];
    const { tag } = entry.item ?? {}, tricks = tricksFuer(subject, entry.task.world), g = tricks.find((x) => tag && x.tags.includes(tag)) ?? tricks[0];
    exampleDialog(subject, entry.task, g && { name: g.name, merke: g.merke, view: g.schritte[g.bild ?? 0].view }, () => { if (!entry.tries) entry.example = true; });
  }

  // Nach der Lösung gleich noch einmal, aber mit neuen Zahlen. Dafür kommt die Wiederholung vom Ende der Runde nach vorne.
  function nochmal(entry) {
    if (entries[pos] !== entry) return;
    const k = entries.findIndex((e) => e.again && e.i === entry.i && !e.done);
    const neu = k === -1 ? { i: entry.i, again: true, extra: true } : entries.splice(k, 1)[0];
    const hier = entries.indexOf(entry);
    entries.splice(hier + 1, 0, { i: neu.i, again: true, extra: neu.extra, task: subject.aehnlich(entry.task) ?? entry.task, tries: 0, given: [], done: false, ms: 0 });
    open(hier + 1);
  }
  const nochmalKnopf = (entry, warte = Promise.resolve()) => h('button.btn', { type: 'button', onclick: () => warte.then(() => nochmal(entry)) }, 'Nochmal rechnen');

  function paintNav() {
    prev.disabled = pos === 0;
    const ende = pos === entries.length - 1 && entries.every((e) => e.done);
    forward.replaceChildren(ende ? 'Ergebnis' : 'Nächste', icon('next'));
    forward.disabled = pos === entries.length - 1 && !ende && entries.every((e, k) => k === pos || e.done);
    [...steps.children].forEach((s, i) => s.classList.toggle('jetzt', i === entries[pos].i));
    steps.setAttribute('aria-valuenow', solved);
  }
  const fill = (entry, cls) => {
    if (entry.extra) return; // zählt schon
    const teil = steps.children[entry.i];
    teil.classList.add(cls);
    fx.puls(teil, 1.5);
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

    const last = entry.tries >= 2 || (wahl ? entry.wahl : task.options)?.length === 2;
    card.mark(given, !ok && last);
    if (ok) {
      entry.done = entry.right = true;
      const direkt = first && !entry.again;
      const plus = direkt ? 5 : 2;
      coins += plus;
      row = first ? row + 1 : 0;
      snd('good', row - 1);
      feiere(wahl ? wahl.stelle(entry.nr) : fx.mitteVon(card.el.querySelector('.slot.ok, .stein.ok, .option.ok') ?? card.el), plus);
      fill(entry, direkt ? 'voll' : 'halb');
      if (wahl) spiele(entry, !entry.extra);
      else if (!entry.extra) course.hop().then(landung);
      say('gut', row >= 3 ? `${row} richtig in Folge!` : LOB[(solved * 5 + row) % LOB.length], first ? null : task.explain);
      if (!wahl) timer = setTimeout(advance, first ? 1150 : 2600);
    } else {
      row = 0;
      entry.wrong = given;
      snd('bad');
      if (!wahl) fx.ruettel(card.el.querySelector('.view') ?? card.el);
      const falsch = course.oops(entry.nr);
      const tipp = tag ? subject.fehler[tag].kind : null;
      const hilfe = task.view.line ? null : task.help; // Zahlenstrahl nicht doppelt zeigen
      if (!last && wahl) {
        // Im Spiel geht es ohne Extra-Knopf weiter: Die falsche Antwort ist weg, die anderen bleiben.
        busy = true;
        wahl.zustand(entry.nr, 'no');
        say('tipp', tipp ?? 'Noch nicht ganz.', task.hint);
        falsch.then(() => {
          if (entries[pos] !== entry || entry.done) return;
          busy = false;
          card.retry();
          wahl.zeige(entry.wahl, entry.weg);
        });
      } else if (!last) {
        say('tipp', tipp ?? 'Noch nicht ganz.', task.hint, hilfe, h('button.btn.go', { type: 'button', onclick: again }, 'Nochmal versuchen'));
      } else {
        // Zweimal falsch: Lösung zeigen. Beim ersten Durchgang kommt die Aufgabe am Ende noch einmal.
        entry.done = true;
        if (!entry.again) entries.push({ task, i: entry.i, again: true, tries: 0, given: [], done: false, ms: 0 });
        else {
          fill(entry, 'halb');
          if (!wahl && !entry.extra) course.hop(false);
        }
        if (wahl) wahl.zustand(entry.wahl.findIndex((a) => isCorrect(task, a)), 'ok');
        const los = wahl ? () => { if (!busy) falsch.then(() => entries[pos] === entry && spiele(entry, entry.again && !entry.extra)); busy = true; } : advance;
        say('loesung', `Richtig ist: ${show(task.answer)}`, task.explain, hilfe, h('div.knoepfe', {}, nochmalKnopf(entry, falsch), h('button.btn.go', { type: 'button', onclick: los }, 'Weiter')));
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
    (knopf?.querySelector('.go') ?? knopf)?.focus({ preventScroll: true });
    if (knopf) feedback.scrollIntoView({ block: 'nearest' });
    if (art !== 'gut') freiraum();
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
    if (n) verdieneMega(p, subject);
    const bonus = !mix && n > 0 && store.bonusRounds(p, subject, world) > 0;
    const neu = checkBadges(p), stadtteil = !mix && ungesehen(p, subject).includes(world.id);
    store.save();
    stage.abstand(0);
    course.finish(n > 0);
    fx.zaehle(coinCount, coins);
    const gewinn = h('b', {}, '0'), sterne = stars(n);
    const falsch = items.filter((i) => !i.ok);
    // Lief es nicht so gut, hilft vielleicht das Grundprinzip dahinter.
    const trick = !mix && n < 2 && subject.grund && (subject.grund.find((g) => falsch.some((i) => g.tags.includes(i.tag))) ?? tricksFuer(subject, world.id)[0]);
    const hatNext = !mix && level < world.levels.length && n > 0;
    el.classList.add('fertig');
    el.classList.remove('drin'); // das Ergebnis steht wieder neben der Szene
    feedback.className = 'feedback';
    feedback.replaceChildren();
    slot.replaceChildren(h('section.result', {},
      sterne, h('h1', { tabindex: '-1' }, n === 3 ? 'Perfekt!' : n ? 'Geschafft!' : 'Gut geübt!'),
      h('p.lead', {}, `${score} von ${total} beim ersten Versuch richtig.`, !n && !mix ? ' Ab 5 richtigen gibt es einen Stern.' : ''),
      h('p.gewinn', {}, coin(), h('span', {}, '+ ', gewinn, ' Münzen')),
      neu.map((b) => h('p.gewinn.erfolg', {}, icon(b.ic), `Neuer Erfolg: ${b.name}`)),
      falsch.length > 0 && h('details.nachlese', {}, h('summary', {}, `${falsch.length} ${falsch.length === 1 ? 'Aufgabe' : 'Aufgaben'} zum Anschauen`), h('ul', {}, falsch.map((i) => h('li', {}, h('span', {}, i.t), h('b', {}, i.a))))),
      stadtteil && h('button.btn.stadt-btn.gross', { type: 'button', onclick: () => go(`#/stadt/${subject.id}`) }, icon('home'), 'Neuer Stadtteil! Jetzt ansehen'),
      !stadtteil && n > 0 && megaRunden(p, subject) > 0 && h('button.btn.stadt-btn.gross', { type: 'button', onclick: () => go(`#/mega/${subject.id}`) }, icon('cup'), 'Mega-Spiel starten'),
      bonus && h('button.btn.bonus-btn.gross', { type: 'button', onclick: () => go(`#/bonus/${subject.id}/${world.id}`) }, icon('bolt'), 'Bonusspiel starten'),
      h('div.result-actions', {},
        hatNext ? h('button.btn.go', { type: 'button', onclick: () => go(`#/spiel/${subject.id}/${world.id}/${level + 1}`) }, 'Nächstes Level') : h('button.btn.go', { type: 'button', onclick: () => go(back()) }, 'Fertig'),
        h('button.btn', { type: 'button', onclick: () => go(location.hash, true) }, mix ? 'Noch eine Runde' : 'Nochmal'),
        trick && h('button.btn', { type: 'button', onclick: () => go(`#/grund/${subject.id}/${trick.id}/${world.id}`) }, icon('bulb'), 'Trick ansehen'),
        hatNext && h('button.btn', { type: 'button', onclick: () => go(back()) }, 'Zur Welt'))));
    slot.querySelector('h1').focus({ preventScroll: true });
    siegerehrung(n, sterne, gewinn, coins);
    if (store.saveFailed()) toast('Speichern hat nicht geklappt. Ist der Speicher voll?', 'close');
  }

  // Die Sterne knallen einer nach dem anderen an ihren Platz, danach kommen Fanfare und Konfetti.
  function siegerehrung(n, sterne, gewinn) {
    const da = [...sterne.children].slice(0, n), takt = fx.ruhig ? 0 : 420;
    da.forEach((s, i) => {
      s.style.animationDelay = `${200 + i * takt}ms`;
      s.classList.add('knallt');
      setTimeout(() => {
        if (!s.isConnected) return;
        const [x, y] = fx.mitteVon(sterne.children[i]);
        snd('stern', i);
        fx.ring(x, y, { r: 100, farbe: '#ffd84a', dick: 14 });
        fx.spritz(x, y, { n: 14, kraft: 460, r: 15 });
      }, 200 + i * takt + 180);
    });
    setTimeout(() => {
      if (!gewinn.isConnected) return;
      snd(n ? 'win' : 'good');
      fx.zaehle(gewinn, coins, { ms: 1000 });
      fx.muenzflug(...fx.mitteVon(gewinn), pille, Math.min(10, coins));
      if (n) fx.salut(20 + n * 25);
      if (n === 3) sterne.classList.add('perfekt'), setTimeout(() => sterne.isConnected && fx.salut(70), 800);
    }, 200 + n * takt + 200);
  }

  const onkey = (e) => { if (!document.querySelector('dialog[open]') && !done) card?.key(e); };
  return {
    el,
    ready() {
      Object.assign(course, startScene(mode, scene, p.avatar, mix ? 'arena' : world.theme, total, wahl));
      document.addEventListener('keydown', onkey);
      open(0);
      if (!mix && !p.intro[`${subject.id}/${world.id}`]) {
        p.intro[`${subject.id}/${world.id}`] = 1;
        store.save();
        // Wer den Trick schon kennt, braucht keine zweite Erklärung.
        if (!tricksFuer(subject, world.id).some((g) => p.grund[`${subject.id}/${g.id}`])) introDialog(world);
      }
    },
    leave() {
      clearTimeout(timer);
      document.removeEventListener('keydown', onkey);
      if (!done && results().length) clock(), record(true);
    },
  };
}
