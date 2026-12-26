// Bildschirm zum Mega-Spiel: Steuerkreuz unter dem Finger, Sprungknopf, Karte, Punkte und Ergebnis
import { h, icon, coin } from '../ui/dom.js';
import { stage } from '../stage.js';
import { startMega, KRAFT, WIESE, DAUER, FINALE } from '../mega.js';
import * as M from '../master.js';
import { play as snd, musik } from '../sound.js';
import * as fx from '../effekte.js';
import { checkBadges } from '../badges.js';
import { WAREN } from '../items.js';
import * as store from '../store.js';

const punkt = (n) => n.toLocaleString('de-DE');
const KRAFTBILD = { magnet: 'magnet', turbo: 'bolt', riese: 'riese', doppelt: 'star' };
/** Medaillen nach Punkten */
export const MEDAILLEN = [[40000, 'Gold', '#ffc533'], [18000, 'Silber', '#cfd6e4'], [5000, 'Bronze', '#e0955a']];

/** `probe`: Testrunde für Eltern. Sie speichert nichts, weder Münzen noch Rekord, Runde oder Master-Level. */
export function megaScreen({ subject, go, probe = false }) {
  const p = store.profile(), zurueck = probe ? '#/eltern' : `#/stadt/${subject.id}`, themen = subject.worlds.map((w) => w.theme);
  let game = null, begun = false, finished = false, timer = 0, bild = 0, tickt = 0, letzte = null;
  const stand = h('b.punktestand', {}, '0'), mal = h('span.mega-mal', { hidden: true }), balken = h('i', { style: { width: '100%' } }), zeit = h('div.zeit', {}, balken);
  const buehne = h('div.buehne'), mitte = h('div.lauf-mitte'), kraefte = h('div.kraefte'), karte = h('canvas.mega-karte', { width: 240, height: 240 });
  const knauf = h('i'), kreuz = h('div.kreuz', {}, knauf);
  const springe = () => { const n = game?.springe(); if (n) snd('jump'), n === 2 && fx.ring(...figurOrt(), { r: 70, dauer: 0.3 }); };
  const sprung = h('button.sprung', { type: 'button', 'aria-label': 'Springen', onpointerdown: (e) => (e.preventDefault(), e.stopPropagation(), springe()), onclick: (e) => { if (e.detail === 0) springe(); } }, icon('back'));
  const hud = h('div.mega-hud', { hidden: true }, kraefte, karte, kreuz, sprung);
  const el = h('main.lauf.mega', {}, buehne, h('header', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Mega-Spiel beenden', onclick: () => go(zurueck) }, icon('close')), zeit, mal, stand), hud, mitte);
  const figurOrt = () => { const l = game.lage(); return stage.ort(l.x, l.y + 0.6, l.z); };

  /* ---------- Steuerung ---------- */

  let finger = null;
  const WEG = 62; // so weit muss der Finger für volles Tempo
  function zieh(e) {
    let dx = e.clientX - finger.x, dy = e.clientY - finger.y;
    const l = Math.hypot(dx, dy);
    // Zieht man weiter, wandert das Steuerkreuz mit. So bleibt jeder Richtungswechsel kurz.
    if (l > WEG) (finger.x += dx * (1 - WEG / l)), (finger.y += dy * (1 - WEG / l)), (dx *= WEG / l), (dy *= WEG / l), stelle();
    knauf.style.transform = `translate(${dx}px, ${dy}px)`;
    const tot = Math.hypot(dx, dy) < 9;
    game?.lenke(tot ? 0 : dx / WEG, tot ? 0 : -dy / WEG);
  }
  const stelle = () => ((kreuz.style.left = `${finger.x}px`), (kreuz.style.top = `${finger.y}px`));
  el.addEventListener('pointerdown', (e) => {
    if (!begun || finished || finger || e.target.closest('button')) return;
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
    el.setPointerCapture?.(e.pointerId);
    kreuz.classList.add('an');
    stelle();
    knauf.style.transform = '';
  });
  el.addEventListener('pointermove', (e) => { if (finger?.id === e.pointerId) zieh(e); });
  const los = (e) => {
    if (finger?.id !== e.pointerId) return;
    finger = null;
    kreuz.classList.remove('an');
    kreuz.style.left = kreuz.style.top = knauf.style.transform = '';
    game?.lenke(0, 0);
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, los);

  const gedrueckt = new Set();
  const RICHTUNG = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1] };
  const taste = (e) => {
    if (!begun || finished) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === ' ') return e.preventDefault(), void (e.type === 'keydown' && !e.repeat && springe());
    if (!RICHTUNG[k]) return;
    e.preventDefault();
    gedrueckt[e.type === 'keydown' ? 'add' : 'delete'](k);
    let x = 0, z = 0;
    for (const g of gedrueckt) (x += RICHTUNG[g][0]), (z += RICHTUNG[g][1]);
    const l = Math.hypot(x, z) || 1;
    game?.lenke(x / l, z / l);
  };
  const halt = () => (gedrueckt.clear(), game?.lenke(0, 0));

  /* ---------- Anzeigen ---------- */

  const ruf = (text, farbe = '#ffffff', zeile = 0, dauer = 1.6) => fx.schrift(innerWidth / 2, innerHeight * 0.25 + zeile * 50, text, { r: Math.min(zeile ? 32 : 48, innerWidth / (text.length * 0.62)), farbe, dauer, hoch: 50 });

  function zeichneKarte() {
    const g = karte.getContext('2d'), l = game.lage(), k = 108 / WIESE;
    g.clearRect(0, 0, 240, 240);
    g.save();
    g.translate(120, 120);
    g.rotate(l.kamera); // oben ist immer da, wo man hinschaut
    g.scale(-1, -1);
    const kreis = (x, z, r, f) => (g.beginPath(), g.arc(x * k, z * k, r, 0, 7), (g.fillStyle = f), g.fill());
    kreis(0, 0, 112, '#2f9fe6');
    kreis(0, 0, 106, l.finale ? '#c9b13c' : '#4fbb48');
    kreis(0, 0, 9, '#fdf6e2');
    for (const d of l.dinge) kreis(d.x, d.z, d.art === 'gem' ? 5 : 3, d.art === 'gem' ? '#7df3ff' : '#ffe27a');
    for (const s of l.schleime) kreis(s.x, s.z, 5, '#8d3bd8');
    if (l.truhe) kreis(l.truhe.x, l.truhe.z, 11 + Math.sin(l.zeit * 6) * 2, '#ffffff'), kreis(l.truhe.x, l.truhe.z, 8, '#ff8a1c');
    if (l.koenig) kreis(l.koenig.x, l.koenig.z, 13, '#ff4d88');
    g.translate(l.x * k, l.z * k);
    g.rotate(-l.kamera);
    g.beginPath(), g.moveTo(0, 13), g.lineTo(9, -9), g.lineTo(-9, -9), g.closePath(), (g.fillStyle = '#fff'), (g.strokeStyle = '#111216'), (g.lineWidth = 4), g.stroke(), g.fill();
    g.restore();
  }
  function zeigeKraefte(kraft) {
    const an = Object.keys(kraft).filter((k) => kraft[k] > 0), key = an.join();
    if (key !== letzte) (letzte = key), kraefte.replaceChildren(...an.map((k) => h('div.kraft', { style: { '--c': KRAFT[k].farbe } }, icon(KRAFTBILD[k]), h('b', {}, KRAFT[k].name), h('i'))));
    an.forEach((k, i) => kraefte.children[i].lastChild.style.setProperty('transform', `scaleX(${Math.min(1, kraft[k] / KRAFT[k].dauer)})`));
  }

  /* ---------- Was im Spiel passiert ---------- */

  const TON = { coin: 'coin', gem: 'stern', schleim: 'treffer', truhe: 'serie', koenig: 'treffer', sieg: 'win' };
  let muenzTon = 0;
  const on = {
    punkte: ({ n, art, punkte, serie, mal: m, ort }) => {
      fx.zaehle(stand, punkte, { ms: 220, text: punkt });
      const jetzt = performance.now();
      if (art !== 'coin' || jetzt - muenzTon > 55) (muenzTon = jetzt), snd(TON[art], Math.floor(serie / 4) % 8);
      mal.hidden = m < 2;
      if (mal.textContent !== `×${m}`) (mal.textContent = `×${m}`), m > 1 && fx.puls(mal, 1.5);
      if (art === 'coin') return fx.blitz(...ort, { r: 46 }), fx.spritz(...ort, { n: 4, kraft: 240, r: 11, dauer: 0.45 });
      fx.puls(stand, 1.15);
      fx.ring(...ort, { r: art === 'gem' ? 70 : 120, farbe: art === 'gem' ? '#8be9ff' : '#ffe48a', dauer: 0.35 });
      fx.spritz(...ort, { n: art === 'gem' ? 10 : 18, farben: art === 'gem' ? ['#7df3ff', '#ffffff', '#29b6ee'] : undefined, kraft: 420, r: 15 });
      fx.schrift(...ort, `+${punkt(n)}`, { r: art === 'gem' ? 30 : 42, farbe: art === 'gem' ? '#8be9ff' : '#ffd84a' });
      if (serie && serie % 50 === 0) ruf(`${serie} in Folge!`, '#ff9ed2', 1);
    },
    autsch: ({ ort }) => (snd('stoss'), fx.schrift(...ort, 'Autsch!', { r: 42, farbe: '#ff8a80' }), fx.spritz(...ort, { n: 9, farben: ['#ffd84a'], kraft: 320, r: 15 }), (mal.hidden = true)),
    pilz: ({ ort }) => (snd('sausen'), snd('jump'), fx.ring(...ort, { r: 110, farbe: '#ff9a8a', dauer: 0.35 })),
    landung: ({ ort, riese }) => (snd(riese ? 'krach' : 'plumps'), fx.spritz(...ort, { n: riese ? 16 : 7, art: 'licht', farben: ['#ffffff', '#dff5c0'], kraft: riese ? 480 : 230, r: 18, zug: 0, dauer: 0.45, breite: 2.8 })),
    staub: ({ ort, turbo }) => fx.spritz(...ort, { n: 1, art: turbo ? 'stern' : 'licht', farben: turbo ? ['#5cf2ff', '#ffffff'] : ['#fff6d8'], kraft: 90, r: turbo ? 16 : 13, zug: 0, dauer: 0.5, breite: 2 }),
    truhe: ({ kraft, ort }) => (snd('buy'), ruf(`${KRAFT[kraft].name}!`, KRAFT[kraft].farbe), fx.spritz(...ort, { n: 26, art: 'konfetti', farben: fx.BUNT, kraft: 640, r: 15, dauer: 1.2 }), kraft === 'riese' && setTimeout(() => snd('krach'), 200)),
    kraftWeg: () => snd('tick'),
    finale: () => (el.classList.add('finale'), musik('finale'), snd('serie', 4), ruf('Goldregen!', '#ffd84a', 0, 2.4), ruf('Alles zählt doppelt', '#ffffff', 1, 2.4), fx.salut(40)),
    koenigDa: ({ ort }) => (snd('krach'), ruf('Der Klotz-König! Spring auf ihn drauf!', '#ff9ed2', 2, 2.8), fx.ring(...ort, { r: 340, dick: 26, dauer: 0.6 })),
    stampf: () => snd('plumps'),
    koenigTreffer: ({ leben, ort }) => (snd('stoss'), fx.blitz(...ort, { r: 200 }), leben > 0 && ruf(leben === 1 ? 'Noch einmal!' : `Noch ${leben}-mal!`, '#ffffff', 1)),
    koenigBesiegt: ({ ort }) => (snd('win'), ruf('König besiegt!', '#ffd84a', 0, 2.4), fx.salut(90), fx.ring(...ort, { r: 420, farbe: '#ffd84a', dick: 34, dauer: 0.8 }), fx.spritz(...ort, { n: 60, art: 'konfetti', farben: fx.BUNT, kraft: 1000, r: 18, dauer: 2 })),
    zeit: (rest, kraft) => {
      balken.style.width = `${(rest / DAUER) * 100}%`;
      const s = Math.ceil(rest);
      zeit.classList.toggle('knapp', s <= 10);
      if (s <= 5 && s > 0 && s !== tickt) (tickt = s), snd('tick'), fx.schrift(innerWidth / 2, innerHeight * 0.42, String(s), { r: 90, farbe: '#ffffff', dauer: 0.8, hoch: 0 });
      if (bild++ % 4 === 0) zeichneKarte(), zeigeKraefte(kraft);
    },
    ende: schluss,
  };

  /* ---------- Ablauf ---------- */

  function begin() {
    if (begun) return;
    begun = true;
    if (!probe) M.nutzeMega(p, subject);
    snd('tap');
    game.anflug();
    let n = 3;
    const zaehl = () => {
      if (n === 0) {
        snd('los');
        fx.schrift(innerWidth / 2, innerHeight * 0.42, 'Los!', { r: 110, farbe: '#7dffb8', dauer: 0.7 });
        fx.ring(innerWidth / 2, innerHeight * 0.42, { r: 240, dick: 26, dauer: 0.5 });
        mitte.replaceChildren();
        hud.hidden = false;
        musik('wiese');
        return game.go();
      }
      const ziffer = h('span.lauf-zahl', {}, n--);
      mitte.replaceChildren(h('div.lauf-los', {}, ziffer));
      fx.plopp(ziffer);
      snd('tick');
      timer = setTimeout(zaehl, 900);
    };
    timer = setTimeout(zaehl, 1100);
    mitte.replaceChildren();
  }

  function schluss({ punkte, muenzen, koenig }) {
    finished = true;
    halt();
    musik(null);
    hud.hidden = true;
    mal.hidden = true;
    const rekord = !probe && M.beendeMega(p, subject, punkte, muenzen), medaille = MEDAILLEN.find(([ab]) => punkte >= ab), nochmal = probe || M.megaRunden(p, subject) > 0, erster = !probe && koenig && M.besiegtKoenig(p, subject);
    if (!probe) checkBadges(p), store.save();
    const wert = h('b', {}, '0'), gewinn = h('b', {}, '0');
    snd('win');
    fx.salut(110);
    timer = setTimeout(() => {
      mitte.classList.add('seite');
      mitte.replaceChildren(h('div.lauf-karte.ende.mega-ende', {}, medaille && h('span.medaille.gross', { style: { '--m': medaille[2] } }, icon('cup')), h('h1', { tabindex: '-1' }, rekord ? 'Neuer Mega-Rekord!' : medaille ? `${medaille[1]}-Medaille!` : 'Mega gelaufen!'),
        h('p.holz-punkte', {}, wert, ' Punkte'), erster ? h('div.neu-meister', {}, h('b', {}, `König besiegt! Du steigst auf Master-Level\u00a0${M.masterLevel(p)}.`), h('ul.preise', {}, Object.entries(WAREN).flatMap(([kind, l]) => l.filter((x) => x.master === 3).map((it) => h('li', {}, h('img', { src: `assets/shop/${kind}-${it.id}.webp`, alt: '', width: 160, height: 160 }), h('span', {}, it.name)))))) : h('p', {}, koenig ? 'Du hast den Klotz-König besiegt!' : 'Der Klotz-König wartet auf deine Rückkehr.'), h('p.gewinn', {}, coin(), h('span', {}, '+ ', gewinn, ' Münzen')), probe && h('p.muted', {}, 'Das war eine Testrunde. Punkte und Münzen werden nicht gespeichert.'),
        h('div.result-actions', {}, nochmal && h('button.btn.bonus-btn', { type: 'button', onclick: () => go(location.hash, true) }, 'Noch eine Runde'), h('button.btn.go', { type: 'button', onclick: () => go(zurueck) }, 'Fertig'), erster ? h('button.btn', { type: 'button', onclick: () => go('#/figur/master') }, icon('shirt'), 'Gleich anziehen') : !probe && h('button.btn', { type: 'button', onclick: () => go('#/figur') }, 'Münzen ausgeben'))));
      mitte.querySelector('h1').focus({ preventScroll: true });
      fx.zaehle(wert, punkte, { ms: 1500, text: punkt });
      fx.zaehle(gewinn, muenzen, { ms: 1500 });
      fx.salut(rekord ? 100 : 60);
      snd('serie', 3);
    }, 1400);
  }

  return {
    el,
    ready() {
      if (!stage.ok) return void mitte.replaceChildren(h('div.lauf-karte', {}, h('h1', {}, 'Schade!'), h('p', {}, 'Dieses Gerät kann das 3D-Spiel nicht anzeigen.'), h('button.btn.go', { type: 'button', onclick: () => go(zurueck) }, 'Zurück')));
      game = startMega(buehne, p.avatar, themen, { on });
      el.game = game;
      addEventListener('keydown', taste);
      addEventListener('keyup', taste);
      addEventListener('blur', halt);
      const best = p.mega[subject.id]?.best;
      const zeile = (ic, a, b) => h('li', {}, h('span', {}, icon(ic)), h('div', {}, h('b', {}, a), ' ', b));
      mitte.replaceChildren(h('div.lauf-karte.mega-start', {}, h('h1', {}, 'Mega-Spiel'), h('p', {}, 'Die ganze Wiese gehört dir. Sammle, so viel du kannst!'),
        h('ul', {}, zeile('hand', 'Laufen:', 'Finger auflegen und in die Richtung ziehen, oder die Pfeiltasten.'), zeile('hoch', 'Springen:', 'Knopf rechts oder Leertaste. Zweimal springt noch höher!'), zeile('star', 'Schätze:', 'Folge dem gelben Pfeil. In jeder Truhe steckt eine Superkraft.'), zeile('cup', 'Finale:', `In den letzten ${FINALE} Sekunden regnet es Gold, und der Klotz-König kommt.`)),
        probe && h('small', {}, 'Testrunde für Eltern: Am Lernstand ändert sich nichts.'), !probe && best > 0 && h('small', {}, `Dein Rekord: ${punkt(best)} Punkte`), h('button.btn.go.gross', { type: 'button', onclick: begin }, icon('play'), 'Los geht’s')));
    },
    leave() {
      clearTimeout(timer);
      musik(null);
      removeEventListener('keydown', taste);
      removeEventListener('keyup', taste);
      removeEventListener('blur', halt);
    },
  };
}

/** Karte auf der Stadt-Seite: gesperrt bis zum Master, danach der Startknopf */
export function megaKarte(p, subject, go) {
  const master = M.istMaster(p, subject), runden = M.megaRunden(p, subject), best = p.mega[subject.id]?.best ?? 0;
  const text = !master ? 'Baue zuerst alle Stadtteile. Dann läufst du hier frei über die große Wiese!' : runden ? `${runden === 1 ? '1 Runde' : `${runden} Runden`} frei.` : 'Schaffe ein Level, einen Test oder die Kniffel-Runde. Dann gibt es eine neue Runde.';
  return h('button.mega-tor', { type: 'button', class: master ? '' : 'zu', disabled: !runden, onclick: () => go(`#/mega/${subject.id}`) }, h('img', { src: 'assets/mega.webp', alt: '', width: 960, height: 400, loading: 'lazy' }),
    h('span.mega-tor-text', {}, h('small', {}, 'Nur für Master'), h('b', {}, 'Mega-Spiel'), h('span', {}, text, best ? ` Rekord: ${punkt(best)} Punkte.` : '')), h('span.playbtn', {}, icon(runden ? 'play' : 'lock')));
}
