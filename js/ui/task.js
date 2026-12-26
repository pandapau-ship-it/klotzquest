// Eine Aufgabe mit Eingabe: Zahlenfeld, Auswahl oder Zahlenstrahl. Wird im Spiel und im Test gleich benutzt.
import { h, icon } from './dom.js';
import { drawView } from './views.js';
import { play, canSpeak, speak } from '../sound.js';

/** @param {{ given?: any[], onchange?: Function, onsubmit?: Function, submitLabel?: string, instant?: boolean, wrong?: any[] }} o */
export function taskCard(task, o = {}) {
  let given = [...(o.given ?? [])];
  let active = 0, locked = false, fresh = true;
  let wrong = o.wrong ?? null; // die letzte falsche Antwort: bleibt stehen, bis das Kind sie ändert
  let caret = null, picked = false; // Schreibstelle im Feld; picked: genau diese Ziffer ist angetippt
  const slots = [];
  const n = task.answer.length;
  const filled = () => task.answer.every((_, i) => given[i] !== undefined && given[i] !== '');
  const maxLen = task.maxLen ?? 4;

  const slot = (i) => {
    const el = h('button.slot', { type: 'button', class: maxLen === 1 ? 'kurz' : '', onclick: (e) => tapSlot(i, e) });
    slots[i] = el;
    return el;
  };
  const lineInput = task.input === 'line' ? { set: (x) => { given = [x]; changed(); }, get: () => (given[0] === undefined ? undefined : Number(given[0])), locked: () => locked } : undefined;
  const view = drawView(task.view, slot, lineInput);

  const submit = h('button.btn.go.key-go', { type: 'button', onclick: () => go() });
  const choose = (i) => ((active = i), (fresh = true), (caret = null), (picked = false));
  // Erstes Tippen wählt das Feld, danach lässt sich jede Ziffer einzeln antippen.
  function tapSlot(i, e) {
    if (locked) return;
    const digits = [...slots[i].querySelectorAll('.ziffer')].map((d) => d.getBoundingClientRect());
    const treffer = maxLen > 1 && (i === active || n === 1) && e.detail ? digits.findIndex((d) => e.clientX >= d.left - 3 && e.clientX <= d.right + 3) : -1;
    const wieder = picked && caret === treffer;
    choose(i);
    if (treffer !== -1 && !wieder) (caret = treffer), (picked = true);
    paint();
  }
  const press = (k) => {
    if (locked) return;
    let val = String(given[active] ?? '');
    if (k === 'leer') val = '', (caret = null), (picked = false);
    else if (k === 'del') {
      const at = caret === null ? val.length - 1 : picked ? caret : caret - 1;
      if (at >= 0) val = val.slice(0, at) + val.slice(at + 1), (caret = caret === null || at >= val.length ? null : at), (picked = false);
    } else if (caret !== null) {
      if (!picked && val.length >= maxLen) return;
      val = val.slice(0, caret) + k + val.slice(picked ? caret + 1 : caret);
      caret = caret + 1 >= val.length ? null : caret + 1;
      picked = false;
    } else {
      if (fresh && val.length >= maxLen) val = '';
      if (val.length >= maxLen) return;
      val = val === '0' ? k : val + k;
    }
    fresh = false;
    given[active] = val;
    if (/\d/.test(k) && maxLen === 1 && active < n - 1) choose(active + 1);
    play('tap');
    changed();
  };
  const unchanged = () => !!wrong && task.answer.every((_, i) => String(given[i] ?? '') === String(wrong[i]));
  const nextEmpty = () => {
    for (let d = 1; d <= n; d++) {
      const i = (active + d) % n;
      if ((given[i] ?? '') === '') return i;
    }
    return -1;
  };
  function go() {
    if (locked || unchanged()) return;
    if (filled()) o.onsubmit?.(task.input === 'slots' ? given.map((g) => String(Number(g))) : [...given]);
    else if (task.input === 'slots' && (given[active] ?? '') !== '') choose(nextEmpty()), paint();
  }

  let pad = null;
  if (task.input === 'slots') {
    pad = h('div.pad', {}, ['1', '2', '3', 'del', '4', '5', '6', 'leer', '7', '8', '9'].map((k) =>
      h('button.key', { type: 'button', class: { del: 'leise', leer: 'leise alles' }[k] ?? '', 'aria-label': { del: 'Eine Ziffer löschen', leer: 'Alles im Feld löschen' }[k] ?? k, onclick: () => press(k) }, { del: icon('del'), leer: 'Alles löschen' }[k] ?? k)), submit, h('button.key.null', { type: 'button', onclick: () => press('0') }, '0'));
  } else if (task.input === 'line') {
    pad = h('div.linepad', {}, h('button.key', { type: 'button', 'aria-label': 'Ein Strich nach links', onclick: () => view.nudge(-1) }, icon('back')), h('button.key', { type: 'button', 'aria-label': 'Ein Strich nach rechts', onclick: () => view.nudge(1) }, icon('next')), submit);
  } else {
    pad = h('div.options', { class: task.options.length === 2 ? 'zwei' : '' }, task.options.map((opt) => h('button.option', {
      type: 'button', 'data-opt': String(opt), onclick: () => {
        if (locked) return;
        given = [opt];
        play('tap');
        changed();
        if (o.instant) go();
      },
    }, String(opt))), !o.instant && submit);
  }

  function paint() {
    slots.forEach((el, i) => {
      const v = given[i] ?? '';
      const hier = i === active && !locked;
      el.replaceChildren(...[...String(v)].flatMap((z, k) => [hier && !picked && caret === k && h('i.strich'), h('span.ziffer', { class: hier && picked && caret === k ? 'an' : '' }, z)]).filter(Boolean));
      const alt = wrong && !locked && String(v) === String(wrong[i]);
      el.classList.toggle('ok', !!alt && String(v) === String(task.answer[i]));
      el.classList.toggle('no', !!alt && String(v) !== String(task.answer[i]));
      el.classList.toggle('active', i === active && !locked);
      el.setAttribute('aria-label', v === '' ? `Feld ${i + 1} von ${n}, leer` : `Feld ${i + 1} von ${n}: ${v}`);
    });
    pad.querySelectorAll('.option').forEach((b) => b.classList.toggle('gewaehlt', b.dataset.opt === String(given[0])));
    submit.textContent = filled() || n === 1 || task.input !== 'slots' ? o.submitLabel ?? 'Prüfen' : 'Weiter';
    submit.disabled = locked || unchanged() || (task.input === 'slots' ? !filled() && (given[active] ?? '') === '' : !filled());
  }
  function changed() {
    paint();
    o.onchange?.([...given]);
  }

  const el = h('section.task', { 'data-input': task.input },
    h('div.prompt', {}, h('h1', { tabindex: '-1' }, task.prompt), h('div.hilfen', {},
      o.onexample && h('button.btn.beispiel-knopf', { type: 'button', onclick: () => o.onexample() }, icon('bulb'), 'Beispiel'),
      canSpeak() && h('button.iconbtn', { type: 'button', 'aria-label': 'Aufgabe vorlesen', onclick: () => speak(`${task.prompt} ${task.view.text ?? ''}`) }, icon('speak')))),
    h('div.view', {}, view), pad);
  function setWrong(values) {
    wrong = values;
    view.querySelector?.('.stein')?.classList.remove('no');
    if (task.input === 'choice') {
      given = [];
      pad.querySelectorAll('.option').forEach((b) => {
        b.classList.remove('no');
        if (b.dataset.opt === String(values[0])) b.disabled = true;
      });
    }
    choose(Math.max(0, values.findIndex((v, i) => String(v) !== String(task.answer[i]))));
  }
  if (wrong) setWrong(wrong);
  else {
    const first = given.findIndex((g) => g === undefined || g === '');
    active = given.length && first > 0 ? first : 0;
  }
  paint();

  return {
    el, pad,
    key(e) {
      if (locked || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        if (e.target.closest?.('button') && !e.target.closest('.slot, .key-go')) return;
        e.preventDefault();
        go();
      } else if (task.input === 'slots') {
        if (/^\d$/.test(e.key)) press(e.key);
        else if (e.key === 'Backspace') press('del');
        else if (e.key === 'Delete' || e.key === 'Escape') press('leer');
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') choose((active + (e.key === 'ArrowRight' ? 1 : n - 1)) % n), paint();
      }
    },
    // Nach dem Prüfen: Felder einfärben und sperren
    mark(values, reveal) {
      locked = true;
      wrong = null;
      paint();
      if (task.input === 'slots') slots.forEach((s, i) => {
        const ok = String(values[i]) === String(task.answer[i]);
        s.classList.add(ok ? 'ok' : 'no');
        if (reveal && !ok) s.textContent = task.answer[i], s.classList.replace('no', 'loesung');
      });
      else if (task.input === 'line') {
        const ok = Number(values[0]) === task.answer[0];
        view.querySelector('.stein')?.classList.add(ok ? 'ok' : 'no');
        if (reveal && !ok) view.show(task.answer[0], 'loesung');
      } else pad.querySelectorAll('.option').forEach((b) => {
        if (b.dataset.opt === String(values[0])) b.classList.add(String(task.answer[0]) === b.dataset.opt ? 'ok' : 'no');
        else if (reveal && b.dataset.opt === String(task.answer[0])) b.classList.add('loesung');
      });
    },
    // Zweiter Versuch: Die Eingabe bleibt stehen und lässt sich verbessern. Bei Auswahl fällt die falsche Antwort weg.
    retry(values) {
      locked = false;
      setWrong(values);
      paint();
    },
  };
}
