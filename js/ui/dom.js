// Kleine Helfer zum Bauen der Oberfläche. Texte landen immer als Text im Dokument, nie als HTML.
export function h(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ` ${v}`;
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const PATHS = {
  home: 'M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  test: 'M6 2h9l5 5v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm2.5 12.5 2.5 2.5 5-5.5-1.5-1.4L11 14.2l-1-1z',
  shirt: 'M8 3 2 7l2.5 4L7 9.8V21h10V9.8l2.5 1.2L22 7l-6-4a4 4 0 0 1-8 0z',
  cup: 'M7 3h10v2h4v3a4 4 0 0 1-4.3 4A5 5 0 0 1 13 14.9V18h4v3H7v-3h4v-3.1A5 5 0 0 1 7.3 12 4 4 0 0 1 3 8V5h4zm-2 4v1a2 2 0 0 0 2 2V7zm14 0h-2v3a2 2 0 0 0 2-2z',
  chart: 'M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z',
  play: 'M7 4v16l13-8z',
  back: 'M15.5 4 7 12l8.5 8 1.8-1.9L10.7 12l6.6-6.1z',
  next: 'M8.5 4 17 12l-8.5 8-1.8-1.9L13.3 12 6.7 5.9z',
  close: 'm5.6 4 6.4 6.4L18.4 4 20 5.6 13.6 12l6.4 6.4-1.6 1.6-6.4-6.4L5.6 20 4 18.4 10.4 12 4 5.6z',
  star: 'm12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z',
  bulb: 'M12 2a7 7 0 0 1 4 12.7V17H8v-2.3A7 7 0 0 1 12 2zM8.5 18.5h7V20l-1.5 2h-4l-1.5-2z',
  del: 'M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-7-7zm2.2 3.7 2.8 2.8-2.8 2.8 1.3 1.3 2.8-2.8 2.8 2.8 1.3-1.3-2.8-2.8 2.8-2.8-1.3-1.3-2.8 2.8-2.8-2.8z',
  check: 'm4 12.5 2-2 4 4L18.5 6l2 2L10 18.5z',
  sound: 'M4 9h4l5-5v16l-5-5H4zm11.5-1.5a6 6 0 0 1 0 9v-9zm0-4a9.5 9.5 0 0 1 0 17v-2.3a7.5 7.5 0 0 0 0-12.4z',
  mute: 'M4 9h4l5-5v16l-5-5H4zm11.4.8L17.2 12l-1.8 2.2 1.3 1.2 1.9-2.1 1.9 2.1 1.3-1.2L20 12l1.8-2.2-1.3-1.2-1.9 2.1-1.9-2.1z',
  speak: 'M3 4h18v13h-9l-5 4v-4H3zm4 4v2h10V8zm0 3.5v2h7v-2z',
  flame: 'M12.5 2c.5 4 5.5 6 5.5 12a6 6 0 0 1-12 0c0-2.5 1-4 2.5-5.5 0 1.5.5 2.5 1.5 3 0-4 .5-7 2.5-9.5z',
  bolt: 'M13.5 2 5 13.5h5.5L9 22l9.5-12H13z',
  magnet: 'M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0zm1.5 1.5v3h2v-3zm11 0v3h2v-3z',
  riese: 'M12 2 6 9h4v6H6l6 7 6-7h-4V9h4z',
  hoch: 'M12 3 4 12h5v9h6v-9h5z',
  hand: 'M9 11V4a1.7 1.7 0 0 1 3.4 0v5.2l5.6 1.3c1 .2 1.6 1.1 1.5 2.1l-.7 5.6A4.3 4.3 0 0 1 14.5 22H12a5 5 0 0 1-3.9-1.9L4 14.8a1.5 1.5 0 0 1 2.3-1.9z',
  save: 'M11 3h2v9l3.2-3.2 1.4 1.4L12 15.8l-5.6-5.6 1.4-1.4L11 12zM4 17h2v2h12v-2h2v4H4z',
  users: 'M9 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-7 16c0-4 3-6.5 7-6.5s7 2.5 7 6.5zM16 5a3.5 3.5 0 0 1 0 7 6 6 0 0 0 0-7zm1.5 15c0-2.6-.8-4.7-2.3-6.2 3.8-.3 6.8 2.2 6.8 6.2z',
};
export function icon(name, cls = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `icon ${cls}`);
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', PATHS[name]);
  p.setAttribute('fill-rule', 'evenodd');
  svg.append(p);
  return svg;
}
export const coin = () => h('span.coin', { 'aria-hidden': 'true' });
export const stars = (n, max = 3) => h('span.stars', { role: 'img', 'aria-label': `${n} von ${max} Sternen` }, Array.from({ length: max }, (_, i) => icon('star', i < n ? 'on' : '')));

export function dialog({ title, body, actions = [], cls = '', onclose }) {
  const d = h('dialog.modal', { class: cls }, h('h2', {}, title), body, h('div.modal-actions', {}, actions.map((a) => h('button.btn', { type: 'button', class: a.cls ?? '', onclick: () => { if (a.run?.() !== false) zu(); } }, a.label))));
  // Räumt sofort auf und wartet nicht auf das close-Ereignis. Zurück-Geste und Escape melden sich über `close`.
  const zu = () => {
    if (!d.isConnected) return;
    d.close();
    d.remove();
    onclose?.();
  };
  d.addEventListener('close', zu);
  document.body.append(d);
  d.showModal();
  return d;
}

let toastTimer;
export function toast(text, ic = 'star') {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const el = h('div.toast', { role: 'status' }, icon(ic), text);
  document.body.append(el);
  toastTimer = setTimeout(() => el.remove(), 3600);
}

export const pct = (x) => `${Math.round(x * 100)} %`;
export const dauer = (ms) => {
  const min = Math.round(ms / 60000);
  return min < 1 ? 'unter 1 Min.' : min < 60 ? `${min} Min.` : `${Math.floor(min / 60)} Std. ${min % 60} Min.`;
};
