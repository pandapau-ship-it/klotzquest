// Bildschirm zum Bonusspiel: Spiel aussuchen und einfach spielen, ohne Aufgaben.
import { h, icon, coin } from '../ui/dom.js';
import { stage } from '../stage.js';
import { startRunner } from '../runner.js';
import { startChopper, EXTRAS } from '../chopper.js';
import { play as snd } from '../sound.js';
import * as fx from '../effekte.js';
import * as store from '../store.js';

export const SPIELE = {
  lauf: { name: 'Münzen-Lauf', bild: 'bonus-lauf', text: 'Sammle Münzen und weiche aus.', tipp: 'Pfeile oder Wischen: ausweichen und springen', rekord: (b) => b?.best && `Rekord: ${b.best} Münzen` },
  holz: { name: 'Baum hacken', bild: 'bonus-holz', text: 'Hacke, bis der Baum fällt.', tipp: 'Tippe schnell auf den Baum. Der rote Punkt zählt doppelt!', rekord: (b) => b?.holz && `Rekord: ${punkt(b.holz)} Punkte` },
};
const punkt = (n) => n.toLocaleString('de-DE');

export function bonusScreen({ subject, world, go }) {
  const p = store.profile(), zurueck = `#/welt/${subject.id}/${world.id}`;
  let game = null, art = null, coins = 0, punkte = 0, baeume = 0, timer = 0, start = null, tickt = 0, finished = false, begun = false;
  const zahl = h('b', {}, '0'), stand = h('b.punktestand', { hidden: true }, '0'), balken = h('i', { style: { width: '100%' } }), zeit = h('div.zeit', {}, balken);
  const buehne = h('div.buehne'), mitte = h('div.lauf-mitte'), muenzen = h('span.pill', {}, coin(), zahl), serienBild = h('div.serie', { hidden: true }), rest = h('i'), baumBalken = h('div.baum-balken', { hidden: true }, rest);
  const links = () => game?.move?.(-1), rechts = () => game?.move?.(1), hoch = () => { if (game?.jump?.()) snd('jump'); };
  const taste = (name, ic, fn, cls = '') => h('button', { type: 'button', class: cls, 'aria-label': name, onpointerdown: (e) => (e.preventDefault(), e.stopPropagation(), fn()), onclick: (e) => { if (e.detail === 0) fn(); } }, icon(ic));
  const tasten = h('div.lauf-tasten', { hidden: true }, taste('Nach links', 'back', links), taste('Springen', 'back', hoch, 'hoch'), taste('Nach rechts', 'next', rechts));
  const el = h('main.lauf', {}, buehne, h('header', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Bonusspiel beenden', onclick: () => go(zurueck) }, icon('close')), zeit, stand, muenzen), serienBild, baumBalken, mitte, tasten);

  // Laufen: wischen nach links, rechts, hoch. Hacken: jedes Antippen ist ein Schlag.
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (art === 'holz') game?.hacke(e.clientX, e.clientY);
    else start = [e.clientX, e.clientY];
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

  // Serie am Rand: wird mit jedem Treffer größer gefeiert, bei einem Fehler ist sie weg.
  function zeigeSerie(n, ab) {
    serienBild.hidden = n < ab;
    if (n < ab) return;
    serienBild.replaceChildren(icon('flame'), h('b', {}, n), h('small', {}, 'in Folge'));
    serienBild.classList.toggle('heiss', n >= ab * 3);
    fx.puls(serienBild, 1.25);
  }
  // Große Meldung in der Bildmitte
  function ruf(text, farbe = '#ffffff', zeile = 0) {
    fx.schrift(innerWidth / 2, innerHeight * 0.27 + zeile * 52, text, { r: zeile ? 34 : 46, farbe, dauer: 1.5, hoch: 60 });
  }
  function uhr(k) {
    balken.style.width = `${k * 100}%`;
    const s = Math.ceil(k * 45);
    zeit.classList.toggle('knapp', s <= 8);
    if (s <= 5 && s !== tickt && s > 0) (tickt = s), snd('tick');
  }

  const START = {
    lauf: () => startRunner(buehne, p.avatar, world.theme, {
      onCoin: ({ ort, serie }) => {
        coins++;
        fx.zaehle(zahl, coins, { ms: 250 });
        snd('coin', Math.floor(serie / 3));
        fx.blitz(...ort, { r: 70 });
        fx.ring(...ort, { r: 62, farbe: '#ffe48a' });
        fx.spritz(...ort, { n: 9 });
        fx.muenzflug(...ort, muenzen, 1, { ton: false });
        zeigeSerie(serie, 5);
        if (serie % 10 === 0) {
          ruf(`${serie} Münzen in Folge!`, serie >= 30 ? '#ff9ed2' : '#ffd84a');
          snd('serie', serie / 10);
          fx.spritz(...ort, { n: 26, art: 'konfetti', farben: fx.BUNT, kraft: 620, r: 15, dauer: 1.2 });
        }
      },
      onHit: ({ ort }) => {
        snd('stoss');
        fx.spritz(...ort, { n: 9, farben: ['#ffd84a'], kraft: 300, r: 15, dauer: 0.9 });
        fx.schrift(...ort, 'Autsch!', { r: 40, farbe: '#ff8a80' });
        zeigeSerie(0, 5);
      },
      onLand: () => snd('plumps'),
      onTime: uhr,
      onEnd: end,
    }),
    holz: () => startChopper(buehne, p.avatar, world.theme, {
      onHit: ({ punkte: n, voll, serie, ort }) => {
        punkte += n;
        fx.zaehle(stand, punkte, { ms: 260, text: punkt });
        fx.puls(stand, voll ? 1.18 : 1.07);
        snd(voll ? 'treffer' : 'hack', serie);
        fx.schrift(...ort, `+${punkt(n)}`, voll ? { r: 42 + Math.min(16, serie * 2), farbe: '#ff8a5c' } : { r: 30 });
        zeigeSerie(serie, 3);
        if (serie && serie % 5 === 0) ruf('Volltreffer-Serie!', '#ff8a5c'), snd('serie', serie / 5);
      },
      onTree: (b) => {
        baeume = b.nr;
        coins += b.muenzen;
        snd('sausen');
        snd('good', b.gold ? 4 : 0);
        fx.spritz(...b.ort, { n: b.gold ? 30 : 14, kraft: 560, r: 17, dauer: 0.9 });
        fx.ring(...b.ort, { r: 170, farbe: b.gold ? '#ffd84a' : '#ffffff', dick: 18, dauer: 0.5 });
        ruf(b.gold ? 'Goldbaum!' : `Baum ${b.nr} gefällt!`, b.gold ? '#ffd84a' : '#ffffff');
        if (b.extra) ruf(EXTRAS[b.extra].text, '#7dffb8', 1);
        if (b.axt) ruf(`Neu: ${b.axt}`, '#8be9ff', b.extra ? 2 : 1), snd('serie', 2);
        if (b.extra === 'zeit') fx.puls(zeit, 1.06);
      },
      // Der Baum liegt: Erst jetzt fliegen seine Münzen in den Zähler.
      onFall: ({ ort, muenzen: m }) => {
        snd('krach');
        fx.muenzflug(...ort, muenzen, m);
        setTimeout(() => fx.zaehle(zahl, coins), 550);
      },
      onTime: (k, doppelt) => (uhr(k), stand.classList.toggle('doppelt', doppelt), el.classList.toggle('rausch', doppelt)),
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
      if (n === 0) {
        snd('los');
        fx.schrift(innerWidth / 2, innerHeight * 0.42, 'Los!', { r: 110, farbe: '#7dffb8', dauer: 0.7 });
        fx.ring(innerWidth / 2, innerHeight * 0.42, { r: 240, dick: 26, dauer: 0.5 });
        return mitte.replaceChildren(), game.go();
      }
      const ziffer = h('span.lauf-zahl', {}, n--);
      mitte.replaceChildren(h('div.lauf-los', {}, ziffer, h('p', {}, SPIELE[art].tipp)));
      fx.plopp(ziffer);
      snd('tick');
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
    serienBild.hidden = true;
    el.classList.remove('rausch');
    const gewinn = h('b', {}, '0'), wert = h('b', {}, '0');
    mitte.replaceChildren(h('div.lauf-karte.ende', { class: rekord ? 'rekord' : '' }, h('h1', { tabindex: '-1' }, rekord ? 'Neuer Rekord!' : art === 'holz' ? 'Super gehackt!' : 'Super gelaufen!'),
      art === 'holz' && h('p.holz-punkte', {}, wert, ' Punkte'), art === 'holz' && h('p', {}, baeume === 1 ? '1 Baum gefällt' : `${baeume} Bäume gefällt`),
      h('p.gewinn', {}, coin(), h('span', {}, '+ ', gewinn, ' Münzen')), h('div.result-actions', {},
        nochmal && h('button.btn.bonus-btn', { type: 'button', onclick: () => go(location.hash, true) }, 'Noch eine Runde'), h('button.btn.go', { type: 'button', onclick: () => go(zurueck) }, 'Fertig'), h('button.btn', { type: 'button', onclick: () => go('#/figur') }, 'Münzen ausgeben'))));
    mitte.querySelector('h1').focus({ preventScroll: true });
    fx.zaehle(wert, punkte, { ms: 1200, text: punkt });
    fx.zaehle(gewinn, coins, { ms: 1200 });
    fx.salut(rekord ? 90 : 50);
    if (rekord) timer = setTimeout(() => (fx.salut(60), snd('serie', 3)), 700);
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
