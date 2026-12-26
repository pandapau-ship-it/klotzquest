// Elternbereich: Überblick, Themen, typische Fehler, Verlauf, Sicherung
import { h, icon, dialog, toast, pct, dauer } from '../ui/dom.js';
import { subjects, getSubject, getWorld } from '../subjects/index.js';
import { topicStats, errorPatterns, totals, perDay, dayKey } from '../stats.js';
import { sessionDetail } from './test.js';
import * as store from '../store.js';
import { pruefen, version } from '../update.js';
import { speak } from '../sound.js';
import { AUFTAKT } from '../sprache.js';

let unlocked = false;
export const elternOffen = () => unlocked;
const STATUS = { neu: 'Noch zu wenig geübt', sitzt: 'Sitzt', fast: 'Fast sicher', ueben: 'Weiter üben' };
const datum = (ts) => new Date(ts).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const uhr = (ts) => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const titel = (s) => {
  const f = getSubject(s.subject);
  if (s.kind === 'test') return f?.tests.find((t) => t.id === s.test)?.name ?? 'Test';
  if (s.kind === 'mix') return 'Kniffel-Runde';
  if (s.kind === 'grund') return `Grundprinzip: ${f?.grund?.find((g) => g.id === s.grund)?.name ?? ''}`;
  const w = getWorld(f, s.world);
  return w ? `${w.topic}, Level ${s.level}` : 'Runde';
};

export function parentsScreen(ctx) {
  return unlocked ? dashboard(ctx) : gate(ctx);
}

function gate({ go }) {
  const a = 12 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4);
  const input = h('input.name', { id: 'gate', inputmode: 'numeric', autocomplete: 'off', maxlength: '4' });
  const err = h('p.fehler', { role: 'alert' });
  return {
    el: h('main.page.gate', {}, h('form', {
      onsubmit: (e) => {
        e.preventDefault();
        if (Number(input.value) === a * b) unlocked = true, go('#/eltern', true);
        else err.textContent = 'Das stimmt nicht. Versuch es noch einmal.', input.select();
      },
    }, h('h1', {}, 'Für Eltern'), h('label', { for: 'gate' }, `Zum Öffnen bitte ausrechnen: ${a} × ${b}`), input, err, h('button.btn.go', { type: 'submit' }, 'Öffnen'))),
    ready: () => input.focus(),
  };
}

function dashboard({ go, refresh }) {
  const p = store.profile(), subject = subjects.find((s) => p.sessions.at(-1)?.subject === s.id) ?? subjects[0];
  const t = totals(p), stats = topicStats(p, subject), muster = errorPatterns(p, subject), tage = perDay(p);
  const max = Math.max(...tage.map((d) => d.tasks), 1);
  const beste = tage.reduce((x, d) => (d.tasks > x.tasks ? d : x));
  const kachel = (wert, name) => h('div.kachel', {}, h('b', {}, wert), h('span', {}, name));
  let filter = 'alle', limit = 20;
  const verlauf = h('div.verlauf');

  function drawVerlauf() {
    const list = [...p.sessions].reverse().filter((s) => filter === 'alle' || (filter === 'test') === (s.kind === 'test'));
    const teile = [];
    let tag = null;
    for (const s of list.slice(0, limit)) {
      if (dayKey(s.start) !== tag) tag = dayKey(s.start), teile.push(h('h3', {}, datum(s.start)));
      const q = s.score / s.total, d = h('details.runde', {}, h('summary', {}, h('span.quote', { class: q >= 0.85 ? 'gut' : q >= 0.65 ? 'mittel' : 'wenig' }, `${s.score}/${s.total}`), h('span', {}, h('b', {}, titel(s)), h('small', {}, `${uhr(s.start)} Uhr, ${dauer(s.ms)}${s.aborted ? ', abgebrochen' : ''}`)), icon('next')));
      d.addEventListener('toggle', () => { if (d.open && d.children.length === 1) d.append(sessionDetail(s, getSubject(s.subject) ?? subject)); });
      teile.push(d);
    }
    verlauf.replaceChildren(h('div.tabs', { role: 'tablist' }, [['alle', 'Alles'], ['test', 'Tests'], ['spiel', 'Spielrunden']].map(([k, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === filter), onclick: () => ((filter = k), (limit = 20), drawVerlauf()) }, n))),
      ...(teile.length ? teile : [h('p.muted', {}, 'Hier erscheint jede gespielte Runde mit allen Aufgaben und Antworten.')]),
      list.length > limit ? h('button.btn', { type: 'button', onclick: () => ((limit += 20), drawVerlauf()) }, 'Ältere anzeigen') : '');
  }
  drawVerlauf();

  const save = () => {
    const a = h('a', { href: URL.createObjectURL(new Blob([store.exportData()], { type: 'application/json' })), download: `klotzquest-lernstand-${dayKey(Date.now())}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Gesichert. Die Datei liegt bei den Downloads.', 'save');
  };
  const file = h('input', {
    type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      const text = await f.text();
      dialog({ title: 'Lernstand zurückholen?', body: h('p', {}, 'Der Lernstand auf diesem Gerät wird komplett durch die Datei ersetzt.'), actions: [{ label: 'Abbrechen' }, { label: 'Ersetzen', cls: 'go', run: () => {
        try { store.importData(text); } catch { return void toast('Diese Datei ist kein KlotzQuest-Lernstand.', 'close'); }
        toast('Lernstand ist wieder da.', 'check');
        refresh();
        go('#/eltern', true);
      } }] });
    },
  });
  const stand = h('span', {}, 'Updates kommen von selbst, sobald das Gerät online ist.');
  version().then((v) => v && stand.append(` Diese Version: ${v}`));
  const nachschauen = async () => {
    toast('Ich schaue nach …', 'save');
    const s = await pruefen();
    toast({ neu: 'Neue Version gefunden. Sie wird gleich geladen.', aktuell: 'Du hast die neueste Version.', offline: 'Gerade keine Verbindung. Versuch es später noch einmal.' }[s], s === 'offline' ? 'close' : 'check');
  };
  const stimmeTesten = async () => {
    toast('Die Stimme wird geladen …', 'sound');
    const e = await speak(AUFTAKT[0]);
    toast(!e ? 'Das ist die neue Stimme. Hörst du nichts, stell das Gerät lauter.' : e.name === 'EncodingError' ? 'Dieser Browser kann die neue Stimme nicht abspielen. Es spricht die Gerätestimme.' : 'Die neue Stimme ließ sich nicht laden. Es spricht die Gerätestimme.', e ? 'close' : 'check');
  };
  const remove = () => dialog({ title: `${p.name} löschen?`, body: h('p', {}, 'Alle Ergebnisse, Sterne und Münzen dieses Spielers sind danach weg. Das lässt sich nur mit einer gesicherten Datei zurückholen.'), actions: [{ label: 'Abbrechen', cls: 'go' }, { label: 'Endgültig löschen', cls: 'rot', run: () => (store.removeProfile(p.id), refresh(), go('#/', true)) }] });
  const exam = h('input.name', { type: 'date', id: 'exam', value: store.get().settings.examDate ?? '', onchange: () => ((store.get().settings.examDate = exam.value || null), store.save(), toast('Datum gespeichert.', 'check')) });

  return {
    el: h('main.page.eltern', {},
      h('div.hello', {}, h('h1', {}, `Ergebnisse von ${p.name}`), store.profiles().length > 1 && h('div.chips', {}, store.profiles().map((x) => h('button.chip', { type: 'button', 'aria-pressed': String(x === p), onclick: () => (store.setActive(x.id), refresh(), go('#/eltern', true)) }, x.name)))),
      h('section.kacheln', {}, kachel(t.tasks, 'Aufgaben'), kachel(t.tasks ? pct(t.ok / t.tasks) : '–', 'beim ersten Versuch richtig'), kachel(t.ms ? dauer(t.ms) : '–', 'Übungszeit'), kachel(t.tests, t.tests === 1 ? 'Test' : 'Tests')),
      h('div.spalten', {},
        h('section.karte', {}, h('h2', {}, 'So sicher sind die Themen'), h('p.muted', {}, 'Gezählt werden die letzten 30 Aufgaben je Thema.'),
          h('ul.sicher', {}, subject.worlds.map((w) => {
            const s = stats[w.id];
            return h('li', { class: s.status }, h('div', {}, h('b', {}, w.topic), h('span.status', {}, STATUS[s.status])), h('span.balken', {}, h('i', { style: { width: `${Math.round((s.rate ?? 0) * 100)}%` } })), h('span.wert', {}, s.rate === null ? '–' : pct(s.rate)));
          }))),
        h('div', {},
          h('section.karte', {}, h('h2', {}, 'Das fällt auf'), muster.length ? h('ul.muster', {}, muster.map((m) => h('li', {}, h('b', {}, `${m.n}×`), m.label))) : h('p.muted', {}, 'Noch kein Muster erkennbar. Sobald derselbe Denkfehler mehrmals vorkommt, steht er hier.')),
          h('section.karte', {}, h('h2', {}, 'Letzte 14 Tage'), h('div.tage', { role: 'img', 'aria-label': `Aufgaben pro Tag, am meisten ${beste.tasks} am ${datum(beste.ts)}` }, tage.map((d) => h('div', { title: `${datum(d.ts)}: ${d.tasks} Aufgaben, ${d.ok} richtig` }, h('small', {}, d.tasks && (d === beste || d === tage.at(-1)) ? d.tasks : ''), h('i', { style: { height: `${(d.tasks / max) * 100}%` } })))), h('div.tage-achse', {}, h('span', {}, new Date(tage[0].ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })), h('span', {}, 'heute'))))),
      h('section', {}, h('h2', {}, 'Verlauf'), verlauf),
      h('section.karte.probe', {}, h('h2', {}, 'Mega-Spiel testen'), h('p.muted', {}, `Hier kannst du das Spiel ausprobieren, das ${p.name} erst als Master freischaltet. An Münzen, Rekorden und Master-Level ändert sich dabei nichts.`), h('div.reihe', {}, subjects.map((s) => h('button.btn.go', { type: 'button', onclick: () => go(`#/mega/${s.id}/probe`) }, icon('play'), subjects.length > 1 ? `Testrunde ${s.name}` : 'Testrunde starten')))),
      h('section.karte.einstellungen', {}, h('h2', {}, 'Einstellungen'),
        h('div', {}, h('label', { for: 'exam' }, 'Datum der nächsten Arbeit'), exam),
        h('div', {}, h('p', {}, h('b', {}, 'Lernstand sichern'), h('br'), `Alles liegt nur auf diesem Gerät (${store.sizeKB()} KB). Wer die Browserdaten löscht, löscht auch den Lernstand. Eine Datei als Sicherung hilft und bringt ihn auch auf ein anderes Gerät.`), h('div.reihe', {}, h('button.btn', { type: 'button', onclick: save }, icon('save'), 'Sichern'), h('button.btn', { type: 'button', onclick: () => file.click() }, 'Zurückholen'), file)),
        h('div', {}, h('p', {}, h('b', {}, 'Version der App'), h('br'), stand), h('div.reihe', {}, h('button.btn', { type: 'button', onclick: nachschauen }, 'Nach Update suchen'))),
        h('div', {}, h('p', {}, h('b', {}, 'Stimme zum Vorlesen'), h('br'), 'Sie ist am Computer erzeugt (Supertonic 3) und keine Aufnahme eines echten Menschen.'), h('div.reihe', {}, h('button.btn', { type: 'button', onclick: stimmeTesten }, icon('sound'), 'Stimme testen'))),
        h('div.reihe', {}, h('button.btn', { type: 'button', onclick: () => go('#/neu') }, icon('users'), 'Spieler hinzufügen'), h('button.btn.rot', { type: 'button', onclick: remove }, `${p.name} löschen`)))),
  };
}
