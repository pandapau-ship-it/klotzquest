// Bildschirm zum Bonusspiel: einfach spielen, ohne Aufgaben.
import { h, icon, coin } from '../ui/dom.js';
import { stage } from '../stage.js';
import { startRunner } from '../runner.js';
import { play as snd } from '../sound.js';
import * as store from '../store.js';

export function bonusScreen({ subject, world, go }) {
  const p = store.profile(), zurueck = `#/welt/${subject.id}/${world.id}`;
  let game = null, coins = 0, timer = 0, start = null, finished = false, begun = false;
  const zahl = h('b', {}, '0'), balken = h('i', { style: { width: '100%' } });
  const buehne = h('div.buehne'), mitte = h('div.lauf-mitte');
  const links = () => game?.move(-1), rechts = () => game?.move(1), hoch = () => { if (game?.jump()) snd('jump'); };
  const taste = (name, ic, fn, cls = '') => h('button', { type: 'button', class: cls, 'aria-label': name, onpointerdown: (e) => (e.preventDefault(), e.stopPropagation(), fn()), onclick: (e) => { if (e.detail === 0) fn(); } }, icon(ic));
  const tasten = h('div.lauf-tasten', {}, taste('Nach links', 'back', links), taste('Springen', 'back', hoch, 'hoch'), taste('Nach rechts', 'next', rechts));
  const el = h('main.lauf', {}, buehne, h('header', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Bonusspiel beenden', onclick: () => go(zurueck) }, icon('close')), h('div.zeit', {}, balken), h('span.pill', {}, coin(), zahl)), mitte, tasten);

  // Wischen geht auch: links, rechts, hoch.
  el.addEventListener('pointerdown', (e) => (start = [e.clientX, e.clientY]));
  el.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
    start = null;
    if (Math.abs(dx) > Math.abs(dy)) dx < 0 ? links() : rechts();
    else if (dy < 0) hoch();
  });
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => (start = null));

  const onkey = (e) => {
    const fn = { ArrowLeft: links, ArrowRight: rechts, ArrowUp: hoch, ' ': hoch }[e.key];
    if (fn && begun && !finished) e.preventDefault(), fn();
  };

  function begin() {
    if (begun) return;
    begun = true;
    store.useBonus(p, subject, world);
    let n = 3;
    const zaehl = () => {
      if (n === 0) return mitte.replaceChildren(), game.go();
      mitte.replaceChildren(h('span.lauf-zahl', {}, n--));
      snd('tap');
      timer = setTimeout(zaehl, 700);
    };
    zaehl();
  }
  function end() {
    finished = true;
    const rekord = store.finishBonus(p, subject, world, coins);
    const nochmal = store.bonusRounds(p, subject, world) > 0;
    snd('win');
    tasten.remove();
    mitte.replaceChildren(h('div.lauf-karte', {}, h('h1', { tabindex: '-1' }, rekord ? 'Neuer Rekord!' : 'Super gelaufen!'), h('p.gewinn', {}, coin(), `+ ${coins} Münzen`), h('div.result-actions', {},
      nochmal && h('button.btn.bonus-btn', { type: 'button', onclick: () => go(location.hash, true) }, 'Noch eine Runde'), h('button.btn.go', { type: 'button', onclick: () => go(zurueck) }, 'Fertig'), h('button.btn', { type: 'button', onclick: () => go('#/figur') }, 'Münzen ausgeben'))));
    mitte.querySelector('h1').focus({ preventScroll: true });
  }

  return {
    el,
    ready() {
      if (!stage.ok) {
        mitte.replaceChildren(h('div.lauf-karte', {}, h('h1', {}, 'Schade!'), h('p', {}, 'Dieses Gerät kann das 3D-Spiel nicht anzeigen.'), h('button.btn.go', { type: 'button', onclick: () => go(zurueck) }, 'Zurück')));
        return;
      }
      game = startRunner(buehne, p.avatar, world.theme, {
        onCoin: () => ((zahl.textContent = ++coins), snd('coin')),
        onHit: () => snd('bad'),
        onTime: (k) => (balken.style.width = `${k * 100}%`),
        onEnd: end,
      });
      el.game = game;
      document.addEventListener('keydown', onkey);
      mitte.replaceChildren(h('div.lauf-karte', {}, h('h1', {}, 'Bonusspiel!'), h('p', {}, 'Alle Levels geschafft. Jetzt wird nur gespielt: Sammle 45 Sekunden lang Münzen.'), h('p.muted', {}, 'Weiche mit den Pfeilen aus und spring über die roten Blöcke. Wischen geht auch.'), h('button.btn.go.gross', { type: 'button', onclick: begin }, icon('play'), 'Los!')));
    },
    leave() {
      clearTimeout(timer);
      document.removeEventListener('keydown', onkey);
    },
  };
}
