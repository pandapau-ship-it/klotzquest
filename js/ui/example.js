// Beispiel-Fenster: eine ähnliche Aufgabe, fertig gelöst und in Schritten erklärt, und vorgelesen.
import { h, icon, dialog } from './dom.js';
import { drawView } from './views.js';
import { canSpeak, speak, hush } from '../sound.js';
import { AUFTAKT, ABSCHLUSS } from '../sprache.js';
import * as store from '../store.js';

const zufall = (l) => l[Math.floor(Math.random() * l.length)];

export function exampleDialog(subject, task, onshow) {
  const body = h('div');
  let b;
  // Beim Vorlesen leuchtet der Schritt auf, der gerade erklärt wird.
  const read = () => {
    const zeilen = [...body.querySelectorAll('.schritte li')];
    const von = [zufall(AUFTAKT), b.prompt, b.view.text];
    speak([...von, ...b.schritte, zufall(ABSCHLUSS)], (i) => zeilen.forEach((z, k) => {
      z.classList.toggle('dran', k === i - von.length);
      if (k === i - von.length) z.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }));
  };
  const show = () => {
    b = subject.beispiel(task);
    if (!b) return false;
    const wert = (i) => h('span.slot', {}, String(b.answer[i]));
    body.replaceChildren(
      h('div.beispiel-kopf', {}, h('div', {}, h('small', {}, 'Beispiel'), h('b', {}, b.prompt)), canSpeak() && h('button.iconbtn', { type: 'button', 'aria-label': 'Beispiel vorlesen', onclick: read }, icon('speak'))),
      h('div.beispiel-bild', {}, drawView(b.view, wert), b.dazu && drawView(b.dazu), b.input === 'choice' && h('span.beispiel-antwort', {}, String(b.answer[0]))),
      h('ol.schritte', {}, b.schritte.map((s) => h('li', {}, h('span', {}, s)))));
    return true;
  };
  const vorlesen = () => canSpeak() && store.get().settings.sound && read();
  if (!show()) return;
  onshow?.();
  dialog({
    title: 'Beispiel', body, cls: 'beispiel', onclose: hush,
    actions: [{ label: 'Noch ein Beispiel', run: () => (show(), vorlesen(), false) }, { label: 'Jetzt ich!', cls: 'go' }],
  });
  vorlesen(); // erst wenn das Fenster offen ist
}
