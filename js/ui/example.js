// Beispiel-Fenster: eine ähnliche Aufgabe, fertig gelöst und in Schritten erklärt, auf Wunsch vorgelesen.
import { h, icon, dialog } from './dom.js';
import { drawView } from './views.js';
import { canSpeak, speak, hush } from '../sound.js';
import * as store from '../store.js';

export function exampleDialog(subject, task, onshow) {
  const body = h('div');
  let b;
  const read = () => speak(`Ein Beispiel. ${b.prompt} ${b.view.text ?? ''} ${b.schritte.join(' ')}`);
  const show = () => {
    b = subject.beispiel(task);
    if (!b) return false;
    const wert = (i) => h('span.slot', {}, String(b.answer[i]));
    body.replaceChildren(
      h('div.beispiel-kopf', {}, h('div', {}, h('small', {}, 'Beispiel'), h('b', {}, b.prompt)), canSpeak() && h('button.iconbtn', { type: 'button', 'aria-label': 'Beispiel vorlesen', onclick: read }, icon('speak'))),
      h('div.beispiel-bild', {}, drawView(b.view, wert), b.dazu && drawView(b.dazu), b.input === 'choice' && h('span.beispiel-antwort', {}, String(b.answer[0]))),
      h('ol.schritte', {}, b.schritte.map((s) => h('li', {}, h('span', {}, s)))));
    if (canSpeak() && store.get().settings.sound) read();
    return true;
  };
  if (!show()) return;
  onshow?.();
  dialog({
    title: 'Beispiel', body, cls: 'beispiel', onclose: hush,
    actions: [{ label: 'Noch ein Beispiel', run: () => (show(), false) }, { label: 'Jetzt ich!', cls: 'go' }],
  });
}
