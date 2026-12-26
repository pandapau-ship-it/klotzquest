// „Mein Können“: zeigt dem Kind in einfachen Worten, was klappt und was es als Nächstes üben sollte.
import { h, icon } from '../ui/dom.js';
import { canSpeak, speak, hush } from '../sound.js';
import { koennen } from '../stats.js';
import * as store from '../store.js';
import { cover } from './hub.js';

const STUFE = { sitzt: 'Kannst du!', fast: 'Fast geschafft', ueben: 'Das üben wir', neu: 'Noch entdecken' };
const VOLL = { sitzt: 4, fast: 3, ueben: 2, neu: 0 };
const liste = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} und ${a.at(-1)}`);

const gespielt = (p, subject) => p.sessions.some((s) => s.subject === subject.id && s.kind !== 'grund');
const grund = (t) => t.tag ? t.tippText : { ueben: 'Hier gehen noch viele Aufgaben daneben. Schau dir erst den Trick an.', fast: 'Fast! Noch ein paar richtige Aufgaben, dann sitzt es.', neu: t.total ? 'Davon hast du erst wenige Aufgaben gemacht.' : 'Das kennst du noch nicht. Probier es aus!' }[t.status];
function lobsatz(k) {
  const gut = k.themen.filter((t) => t.status === 'sitzt').map((t) => t.world.topic);
  return !k.gespielt ? 'Spiel ein paar Levels. Dann siehst du hier, was du schon gut kannst.'
    : gut.length === k.themen.length ? 'Wahnsinn, alle Themen sitzen! Zeig es in einem Test.'
      : gut.length ? `${liste(gut)}: Das kannst du richtig gut!` : 'Du bist auf dem Weg. Mit ein bisschen Üben klappt es bald!';
}
// Themen einzeln, damit jede Mischung mit denselben Aufnahmen auskommt
function vorlesetext(k) {
  const gut = k.themen.filter((t) => t.status === 'sitzt').map((t) => t.world.topic);
  return [...(gut.length && gut.length < k.themen.length ? ['Das kannst du schon richtig gut!', ...gut.map((t) => `${t}.`)] : [lobsatz(k)]), ...k.tipps.flatMap((t) => ['Und das übst du als Nächstes:', `${t.world.topic}.`, grund(t)])];
}
const vorleser = (k) => canSpeak() && h('button.iconbtn', { type: 'button', 'aria-label': 'Mein Können vorlesen', onclick: () => speak(vorlesetext(k)) }, icon('speak'));

// Auf einen Blick: Was kann ich gut, was übe ich noch? Für Start und Erfolge. Vor der ersten Runde gibt es nichts zu zeigen.
export function koennenBlock(p, subject, go) {
  if (!gespielt(p, subject)) return null;
  const k = koennen(p, subject), nach = (...s) => k.themen.filter((t) => s.includes(t.status));
  const spalte = (cls, ic, titel, themen, leer) => h('div', { class: cls }, h('h3', {}, icon(ic), titel), themen.length ? h('ul', {}, themen.map((t) => h('li', {}, h('button', { type: 'button', onclick: () => go(`#/welt/${subject.id}/${t.world.id}`) }, h('b', {}, t.world.topic), t.besser ? h('small', {}, 'Du wirst besser!') : t.status === 'fast' && h('small', {}, 'Fast geschafft'))))) : h('p', {}, leer));
  const neu = nach('neu');
  return h('section.koennen-block', {}, h('div.koennen-kopf', {}, h('h2', {}, 'Mein Können'), vorleser(k), h('button.btn', { type: 'button', onclick: () => go(`#/koennen/${subject.id}`) }, 'Mehr', icon('next'))),
    h('div.koennen-spalten', {}, spalte('gut', 'check', 'Das kann ich gut', nach('sitzt'), 'Hier stehen bald deine starken Themen.'), spalte('uebe', 'bolt', 'Das übe ich noch', nach('ueben', 'fast'), neu.length ? 'Gerade nichts. Entdecke etwas Neues!' : 'Nichts mehr. Alles sitzt!')),
    neu.length > 0 && h('p.muted', {}, `Noch neu: ${liste(neu.map((t) => t.world.topic))}`));
}

export function koennenScreen({ subject, go }) {
  const p = store.profile(), k = koennen(p, subject);
  return {
    el: h('main.page', {},
      h('button.zurueck', { type: 'button', onclick: () => go('#/') }, icon('back'), 'Start'),
      h('div.hello', {}, h('h1', {}, 'Mein Können'), vorleser(k)),
      h('p.lead', {}, lobsatz(k)),
      k.tipps.length > 0 && h('section', {}, h('h2', {}, 'Das übst du als Nächstes'), h('div.tipps', {}, k.tipps.map((t, i) => h('article.tippkarte', {}, cover(t.world.theme), h('div', {}, h('h3', {}, t.world.topic), h('p', {}, grund(t)),
        h('div.reihe', {}, h('button.btn', { type: 'button', class: t.erstTrick ? '' : 'go', onclick: () => go(`#/spiel/${subject.id}/${t.world.id}/${t.level}`) }, icon('play'), `Level ${t.level} üben`),
          t.trick && h('button.btn', { type: 'button', class: t.erstTrick ? 'go' : '', onclick: () => go(`#/grund/${subject.id}/${t.trick.id}/${t.world.id}`) }, icon('bulb'), 'Trick ansehen'))))))),
      h('section', {}, h('h2', {}, 'Alle Themen'), h('ul.themenliste', {}, k.themen.map((t) => h('li', { class: t.status }, h('button', { type: 'button', onclick: () => go(`#/welt/${subject.id}/${t.world.id}`) },
        h('b', {}, t.world.topic), h('span.stand', {}, STUFE[t.status], t.besser && h('em', {}, 'Du wirst besser!')), h('span.kloetze', { 'aria-hidden': 'true' }, [1, 2, 3, 4].map((i) => h('i', { class: i <= (t.total && !VOLL[t.status] ? 1 : VOLL[t.status]) ? 'an' : '' })))))))),
      k.gespielt && !k.tipps.length && h('button.btn.go.gross', { type: 'button', onclick: () => go(`#/tests/${subject.id}`) }, icon('test'), 'Zu den Tests')),
    leave: hush,
  };
}
