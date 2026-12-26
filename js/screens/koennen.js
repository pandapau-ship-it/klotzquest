// „Mein Können“: zeigt dem Kind in einfachen Worten, was klappt und was es als Nächstes üben sollte.
import { h, icon } from '../ui/dom.js';
import { canSpeak, speak, hush } from '../sound.js';
import { koennen } from '../stats.js';
import * as store from '../store.js';
import { cover } from './hub.js';

const STUFE = { sitzt: 'Kannst du!', fast: 'Fast geschafft', ueben: 'Das üben wir', neu: 'Noch entdecken' };
const VOLL = { sitzt: 4, fast: 3, ueben: 2, neu: 0 };
const liste = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} und ${a.at(-1)}`);

// Kleine Zeile für die Startseite: ein Klotz je Thema, dazu der nächste Schritt.
export function koennenZeile(p, subject, go) {
  const k = koennen(p, subject);
  if (!p.sessions.some((s) => s.subject === subject.id)) return null;
  return h('button.koennen-zeile', { type: 'button', onclick: () => go(`#/koennen/${subject.id}`) }, h('span.kloetze', { 'aria-hidden': 'true' }, k.themen.map((t) => h('i', { class: t.status }))),
    h('span', {}, h('b', {}, 'Mein Können'), h('small', {}, k.tipps[0] ? `Als Nächstes: ${k.tipps[0].world.topic}` : 'Alles sitzt!')), icon('next'));
}

export function koennenScreen({ subject, go }) {
  const p = store.profile(), k = koennen(p, subject), gut = k.themen.filter((t) => t.status === 'sitzt').map((t) => t.world.topic);
  const satz = !k.gespielt ? 'Spiel ein paar Levels. Dann siehst du hier, was du schon gut kannst.'
    : gut.length === k.themen.length ? 'Wahnsinn, alle Themen sitzen! Zeig es in einem Test.'
      : gut.length ? `${liste(gut)}: Das kannst du richtig gut!` : 'Du bist auf dem Weg. Mit ein bisschen Üben klappt es bald!';
  const grund = (t) => {
    if (t.tag) return t.tippText;
    return { ueben: 'Hier gehen noch viele Aufgaben daneben. Schau dir erst den Trick an.', fast: 'Fast! Noch ein paar richtige Aufgaben, dann sitzt es.', neu: t.total ? 'Davon hast du erst wenige Aufgaben gemacht.' : 'Das kennst du noch nicht. Probier es aus!' }[t.status];
  };
  // Themen einzeln, damit jede Mischung mit denselben Aufnahmen auskommt
  const text = [...(gut.length && gut.length < k.themen.length ? ['Das kannst du schon richtig gut!', ...gut.map((t) => `${t}.`)] : [satz]), ...k.tipps.flatMap((t) => ['Und das übst du als Nächstes:', `${t.world.topic}.`, grund(t)])];
  return {
    el: h('main.page', {},
      h('button.zurueck', { type: 'button', onclick: () => go('#/') }, icon('back'), 'Alle Welten'),
      h('div.hello', {}, h('h1', {}, 'Mein Können'), canSpeak() && h('button.iconbtn', { type: 'button', 'aria-label': 'Vorlesen', onclick: () => speak(text) }, icon('speak'))),
      h('p.lead', {}, satz),
      k.tipps.length > 0 && h('section', {}, h('h2', {}, 'Das übst du als Nächstes'), h('div.tipps', {}, k.tipps.map((t, i) => h('article.tippkarte', {}, cover(t.world.theme), h('div', {}, h('h3', {}, t.world.topic), h('p', {}, grund(t)),
        h('div.reihe', {}, h('button.btn', { type: 'button', class: t.erstTrick ? '' : 'go', onclick: () => go(`#/spiel/${subject.id}/${t.world.id}/${t.level}`) }, icon('play'), `Level ${t.level} üben`),
          t.trick && h('button.btn', { type: 'button', class: t.erstTrick ? 'go' : '', onclick: () => go(`#/grund/${subject.id}/${t.trick.id}`) }, icon('bulb'), 'Trick ansehen'))))))),
      h('section', {}, h('h2', {}, 'Alle Themen'), h('ul.themenliste', {}, k.themen.map((t) => h('li', { class: t.status }, h('button', { type: 'button', onclick: () => go(`#/welt/${subject.id}/${t.world.id}`) },
        h('b', {}, t.world.topic), h('span.stand', {}, STUFE[t.status], t.besser && h('em', {}, 'Du wirst besser!')), h('span.kloetze', { 'aria-hidden': 'true' }, [1, 2, 3, 4].map((i) => h('i', { class: i <= (t.total && !VOLL[t.status] ? 1 : VOLL[t.status]) ? 'an' : '' })))))))),
      k.gespielt && !k.tipps.length && h('button.btn.go.gross', { type: 'button', onclick: () => go(`#/tests/${subject.id}`) }, icon('test'), 'Zu den Tests')),
    leave: hush,
  };
}
