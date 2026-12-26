// Bildschirm zum Bonusspiel: Spiel aussuchen und einfach spielen, ohne Aufgaben.
import { h, icon, coin } from '../ui/dom.js';
import { stage } from '../stage.js';
import { startRunner } from '../runner.js';
import { startChopper, EXTRAS } from '../chopper.js';
import { play as snd } from '../sound.js';
import * as store from '../store.js';

export const SPIELE = {
  lauf: { name: 'Münzen-Lauf', bild: 'bonus-lauf', text: 'Sammle Münzen und weiche aus.', tipp: 'Pfeile oder Wischen: ausweichen und springen', rekord: (b) => b?.best && `Rekord: ${b.best} Münzen` },
  holz: { name: 'Baum hacken', bild: 'bonus-holz', text: 'Hacke, bis der Baum fällt.', tipp: 'Tippe schnell auf den Baum. Der rote Punkt zählt doppelt!', rekord: (b) => b?.holz && `Rekord: ${punkt(b.holz)} Punkte` },
};
const punkt = (n) => n.toLocaleString('de-DE');

export function bonusScreen({ subject, world, go }) {
  const p = store.profile(), zurueck = `#/welt/${subject.id}/${world.id}`;
  let game = null, art = null, coins = 0, punkte = 0, baeume = 0, timer = 0, start = null, finished = false, begun = false;
  const zahl = h('b', {}, '0'), stand = h('b.punktestand', { hidden: true }, '0'), balken = h('i', { style: { width: '100%' } }), zeit = h('div.zeit', {}, balken);
  const buehne = h('div.buehne'), mitte = h('div.lauf-mitte'), fliegt = h('div.fliegt', { 'aria-hidden': 'true' }), rest = h('i'), baumBalken = h('div.baum-balken', { hidden: true }, rest);
  const links = () => game?.move?.(-1), rechts = () => game?.move?.(1), hoch = () => { if (game?.jump?.()) snd('jump'); };
  const taste = (name, ic, fn, cls = '') => h('button', { type: 'button', class: cls, 'aria-label': name, onpointerdown: (e) => (e.preventDefault(), e.stopPropagation(), fn()), onclick: (e) => { if (e.detail === 0) fn(); } }, icon(ic));
  const tasten = h('div.lauf-tasten', { hidden: true }, taste('Nach links', 'back', links), taste('Springen', 'back', hoch, 'hoch'), taste('Nach rechts', 'next', rechts));
  const el = h('main.lauf', {}, buehne, fliegt, h('header', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Bonusspiel beenden', onclick: () => go(zurueck) }, icon('close')), zeit, stand, h('span.pill', {}, coin(), zahl)), baumBalken, mitte, tasten);

  // Laufen: wischen nach links, rechts, hoch. Hacken: jedes Antippen ist ein Schlag.
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (art === 'holz') {
      const r = buehne.getBoundingClientRect();
      game?.hacke(e.clientX - r.left, e.clientY - r.top);
    } else start = [e.clientX, e.clientY];
  });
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
    if (!begun || finished) return;
    const fn = art === 'holz' ? { ' ': () => !e.repeat && game.hacke(), Enter: () => !e.repeat && game.hacke() }[e.key] : { ArrowLeft: links, ArrowRight: rechts, ArrowUp: hoch, ' ': hoch }[e.key];
    if (fn) e.preventDefault(), fn();
  };

  // Text, der kurz aufsteigt, zum Beispiel +20
  function flieg(text, cls, x, y) {
    const s = h('span', { class: cls, style: { left: `${x}px`, top: `${y}px` } }, text);
    fliegt.append(s);
    setTimeout(() => s.remove(), 1800);
    if (fliegt.children.length > 24) fliegt.firstChild.remove();
  }

  const START = {
    lauf: () => startRunner(buehne, p.avatar, world.theme, {
      onCoin: () => ((zahl.textContent = ++coins), snd('coin')),
      onHit: () => snd('bad'),
      onTime: (k) => (balken.style.width = `${k * 100}%`),
      onEnd: end,
    }),
    holz: () => startChopper(buehne, p.avatar, world.theme, {
      onHit: ({ punkte: n, voll, ort }) => {
        punkte += n;
        stand.textContent = punkt(punkte);
        snd(voll ? 'treffer' : 'hack');
        flieg(`+${n}`, voll ? 'voll' : '', ...ort);
      },
      onTree: (b) => {
        baeume = b.nr;
        coins += b.muenzen;
        zahl.textContent = coins;
        snd('good');
        const w = buehne.clientWidth / 2, y = buehne.clientHeight * 0.3;
        flieg(b.gold ? 'Goldbaum!' : `Baum ${b.nr} gefällt!`, 'gross', w, y);
        if (b.extra) flieg(EXTRAS[b.extra].text, 'extra', w, y + 58);
        if (b.axt) flieg(`Neu: ${b.axt}`, 'extra', w, y + (b.extra ? 104 : 58));
      },
      onTime: (k, doppelt) => ((balken.style.width = `${k * 100}%`), stand.classList.toggle('doppelt', doppelt)),
      onFrame: (k) => ((baumBalken.hidden = k === null || !begun || finished), k !== null && (rest.style.width = `${k * 100}%`)),
      onEnd: end,
    }),
  };

  function begin(welches) {
    if (begun) return;
    begun = true;
    art = welches;
    store.useBonus(p, subject, world);
    snd('tap');
    game = START[art]();
    el.game = game;
    el.classList.add(art);
    tasten.hidden = art !== 'lauf';
    stand.hidden = art !== 'holz';
    zeit.hidden = false;
    let n = 3;
    const zaehl = () => {
      if (n === 0) return mitte.replaceChildren(), game.go();
      mitte.replaceChildren(h('div.lauf-los', {}, h('span.lauf-zahl', {}, n--), h('p', {}, SPIELE[art].tipp)));
      snd('tap');
      timer = setTimeout(zaehl, 800);
    };
    zaehl();
  }
  function end() {
    finished = true;
    const rekord = store.finishBonus(p, subject, world, coins, art === 'holz' ? { was: 'holz', wert: punkte } : undefined);
    const nochmal = store.bonusRounds(p, subject, world) > 0;
    snd('win');
    tasten.remove();
    baumBalken.hidden = true;
    fliegt.replaceChildren();
    mitte.replaceChildren(h('div.lauf-karte', {}, h('h1', { tabindex: '-1' }, rekord ? 'Neuer Rekord!' : art === 'holz' ? 'Super gehackt!' : 'Super gelaufen!'),
      art === 'holz' && h('p.holz-punkte', {}, h('b', {}, punkt(punkte)), ' Punkte'), art === 'holz' && h('p', {}, baeume === 1 ? '1 Baum gefällt' : `${baeume} Bäume gefällt`),
      h('p.gewinn', {}, coin(), `+ ${coins} Münzen`), h('div.result-actions', {},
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
      zeit.hidden = true;
      document.addEventListener('keydown', onkey);
      const b = p.bonus[`${subject.id}/${world.id}`];
      mitte.replaceChildren(h('div.lauf-karte.auswahl', {}, h('h1', {}, 'Such dir ein Bonusspiel aus!'), h('div.spielwahl', {}, Object.entries(SPIELE).map(([id, s]) =>
        h('button', { type: 'button', onclick: () => begin(id) }, h('img', { src: `assets/${s.bild}.webp`, alt: '', width: 512, height: 288 }), h('b', {}, s.name), h('span', {}, s.text), h('small', {}, s.rekord(b) || 'Noch kein Rekord'))))));
    },
    leave() {
      clearTimeout(timer);
      document.removeEventListener('keydown', onkey);
    },
  };
}
