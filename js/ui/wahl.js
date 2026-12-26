// Antworten in der 3D-Welt: antippbare Schilder, die über den Toren und Bausteinen liegen, und die Fragekarte dazu.
import * as T from '../../vendor/three.js';
import { h, icon } from './dom.js';
import { drawView } from './views.js';
import { stage } from '../stage.js';
import { mitteVon } from '../effekte.js';
import { canSpeak, speak } from '../sound.js';

const text = (antwort) => antwort.map(String).join(' · ');

export function makeWahl(onpick) {
  let knoepfe = [];
  const v = new T.Vector3();
  // Ohne 3D stehen die Antworten einfach nebeneinander.
  const el = h('div.wahl', { role: 'group', 'aria-label': 'Antworten', class: stage.ok ? '' : 'flach' });
  const punkt = (x, y, z) => (v.set(x, y, z).project(stage.cam), [((v.x + 1) / 2) * el.clientWidth, ((1 - v.y) / 2) * el.clientHeight]);
  return {
    el,
    leer() {
      knoepfe = [];
      el.replaceChildren();
    },
    zeige(antworten, weg) {
      knoepfe = antworten.map((a, i) => h('button', { type: 'button', disabled: weg.has(i), 'aria-label': `Antwort ${i + 1}: ${text(a)}`, onclick: () => onpick(i) }, h('span', {}, text(a))));
      el.replaceChildren(...knoepfe);
    },
    // Liegt genau über einem Rechteck der Welt: p ist die Mitte unten.
    platz(i, p, breit, hoch, nah) {
      const b = knoepfe[i];
      if (!b) return;
      b.classList.toggle('fern', !nah);
      const [x0, y0] = punkt(p.x - breit / 2, p.y, p.z), [x1, y1] = punkt(p.x + breit / 2, p.y + hoch, p.z), w = x1 - x0;
      b.style.cssText = `left:${x0.toFixed(1)}px;top:${y1.toFixed(1)}px;width:${w.toFixed(1)}px;height:${(y0 - y1).toFixed(1)}px;font-size:${Math.min(48, w / Math.max(4, b.textContent.length * 0.62 + 0.6)).toFixed(1)}px`;
    },
    // Bildschirmpunkt in der Mitte einer Antwort
    stelle: (i) => mitteVon(knoepfe[i] ?? el),
    zustand(i, cls) {
      knoepfe.forEach((b, k) => ((b.disabled = true), b.classList.toggle(cls, k === i)));
    },
    key(e) {
      const i = Number(e.key) - 1;
      if (knoepfe[i] && !knoepfe[i].disabled) onpick(i);
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!d) return;
      const frei = knoepfe.filter((b) => !b.disabled);
      frei[(frei.indexOf(document.activeElement) + d + frei.length) % frei.length]?.focus();
    },
  };
}

export function frageCard(task, { onexample, onkey } = {}) {
  const felder = [];
  const view = drawView(task.view, (i) => (felder[i] = h('span.slot.frage', {}, '?')));
  const el = h('section.task.fragekarte', {},
    h('div.prompt', {}, h('h1', { tabindex: '-1' }, task.frage ?? task.prompt), h('div.hilfen', {},
      onexample && h('button.btn.beispiel-knopf', { type: 'button', onclick: () => onexample() }, icon('bulb'), 'Beispiel'),
      canSpeak() && h('button.iconbtn', { type: 'button', 'aria-label': 'Aufgabe vorlesen', onclick: () => speak(`${task.frage ?? task.prompt} ${task.view.text ?? ''}`) }, icon('speak')))),
    h('div.view', {}, view));
  return {
    el, key: onkey,
    mark(values, zeigen) {
      const ok = task.answer.every((a, i) => String(a) === String(values[i]));
      felder.forEach((f, i) => {
        f.textContent = ok || !zeigen ? values[i] : task.answer[i];
        f.className = `slot frage ${ok ? 'ok' : zeigen ? 'loesung' : 'no'}`;
      });
    },
    retry() {
      felder.forEach((f) => ((f.textContent = '?'), (f.className = 'slot frage')));
    },
  };
}
