// Eine Aufgabe mit Eingabe: Zahlenfeld, Auswahl oder Zahlenstrahl. Wird im Spiel und im Test gleich benutzt.
import { h, icon } from './dom.js';
import { drawView } from './views.js';
import { play, canSpeak, speak } from '../sound.js';

/** @param {{ given?: any[], onchange?: Function, onsubmit?: Function, submitLabel?: string, instant?: boolean }} o */
export function taskCard(task, o = {}) {
  let given = [...(o.given ?? [])];
  let active = 0, locked = false, fresh = true;
  const slots = [];
  const n = task.answer.length;
  const filled = () => task.answer.every((_, i) => given[i] !== undefined && given[i] !== '');
  const maxLen = task.maxLen ?? 4;

  const slot = (i) => {
    const el = h('button.slot', { type: 'button', class: maxLen === 1 ? 'kurz' : '', onclick: () => { if (!locked) active = i, (fresh = true), paint(); } });
    slots[i] = el;
    return el;
  };
  const lineInput = task.input === 'line' ? { set: (x) => { given = [x]; changed(); }, get: () => (given[0] === undefined ? undefined : Number(given[0])), locked: () => locked } : undefined;
  const view = drawView(task.view, slot, lineInput);

  const submit = h('button.btn.go.key-go', { type: 'button', onclick: () => go() });
  const press = (k) => {
    if (locked) return;
    let val = String(given[active] ?? '');
    if (k === 'del') val = val.slice(0, -1);
    else {
      if (fresh && val.length >= maxLen) val = '';
      if (val.length >= maxLen) return;
      val = val === '0' ? k : val + k;
    }
    fresh = false;
    given[active] = val;
    if (k !== 'del' && maxLen === 1 && active < n - 1) active++, (fresh = true);
    play('tap');
    changed();
  };
  const nextEmpty = () => {
    for (let d = 1; d <= n; d++) {
      const i = (active + d) % n;
      if ((given[i] ?? '') === '') return i;
    }
    return -1;
  };
  function go() {
    if (locked) return;
    if (filled()) o.onsubmit?.(task.input === 'slots' ? given.map((g) => String(Number(g))) : [...given]);
    else if (task.input === 'slots' && (given[active] ?? '') !== '') active = nextEmpty(), (fresh = true), paint();
  }

  let pad = null;
  if (task.input === 'slots') {
    pad = h('div.pad', {}, ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0'].map((k) =>
      h('button.key', { type: 'button', class: k === 'del' ? 'leise' : '', 'aria-label': k === 'del' ? 'Löschen' : k, onclick: () => press(k) }, k === 'del' ? icon('del') : k)), submit);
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
      el.textContent = v;
      el.classList.toggle('active', i === active && !locked);
      el.setAttribute('aria-label', v === '' ? `Feld ${i + 1} von ${n}, leer` : `Feld ${i + 1} von ${n}: ${v}`);
    });
    pad.querySelectorAll('.option').forEach((b) => b.classList.toggle('gewaehlt', b.dataset.opt === String(given[0])));
    submit.textContent = filled() || n === 1 || task.input !== 'slots' ? o.submitLabel ?? 'Prüfen' : 'Weiter';
    submit.disabled = locked || (task.input === 'slots' ? !filled() && (given[active] ?? '') === '' : !filled());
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
  const first = given.findIndex((g) => g === undefined || g === '');
  active = given.length && first > 0 ? first : 0;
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
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') active = (active + (e.key === 'ArrowRight' ? 1 : n - 1)) % n, (fresh = true), paint();
      }
    },
    noExample: () => el.querySelector('.beispiel-knopf')?.remove(),
    // Nach dem Prüfen: Felder einfärben und sperren
    mark(values, reveal) {
      locked = true;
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
    retry(values) {
      locked = false;
      if (task.input === 'slots') given = values.map((v, i) => (String(v) === String(task.answer[i]) ? v : ''));
      else given = [];
      slots.forEach((s) => s.classList.remove('ok', 'no'));
      view.querySelector?.('.stein')?.classList.remove('no');
      pad.querySelectorAll('.option.no').forEach((b) => ((b.disabled = true), b.classList.remove('no')));
      active = Math.max(0, given.findIndex((g) => g === ''));
      fresh = true;
      paint();
    },
  };
}
