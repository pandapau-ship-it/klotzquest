// Bildschirm zum Bonusspiel: Spiel aussuchen und einfach spielen, ohne Aufgaben.
import { h, icon, coin } from '../ui/dom.js';
import { stage } from '../stage.js';
import { startRunner } from '../runner.js';
import { startChopper, EXTRAS } from '../chopper.js';
import { startBogen, PFEILE } from '../bogen.js';
import { startArmdruecken, GEGNER } from '../armdruecken.js';
import { startSprint } from '../sprint.js';
import { play as snd } from '../sound.js';
import * as fx from '../effekte.js';
import * as store from '../store.js';

export const SPIELE = {
  lauf: { name: 'Münzen-Lauf', bild: 'bonus-lauf', text: 'Sammle Münzen und weiche aus.', tipp: 'Pfeile oder Wischen: ausweichen und springen', rekord: (b) => b?.best && `Rekord: ${b.best} Münzen` },
  holz: { name: 'Baum hacken', bild: 'bonus-holz', text: 'Hacke, bis der Baum fällt.', tipp: 'Tippe schnell auf den Baum. Der rote Punkt zählt doppelt!', rekord: (b) => b?.holz && `Rekord: ${punkt(b.holz)} Punkte` },
  bogen: { name: 'Bogen\u00ADschießen', bild: 'bonus-bogen', text: `${PFEILE} Pfeile auf die Zielscheibe.`, tipp: 'Finger halten und ziehen: zielen. Loslassen: schießen!', rekord: (b) => b?.bogen && `Rekord: ${punkt(b.bogen)} Punkte` },
  arm: { name: 'Arm\u00ADdrücken', bild: 'bonus-arm', text: 'Besiege drei starke Gegner.', tipp: 'Tippe, wenn der Zeiger im grünen Feld ist!', rekord: (b) => b?.arm && `Rekord: ${b.arm} Münzen` },
  sprint: { name: '100-Meter-Sprint', bild: 'bonus-sprint', text: 'Renne gegen acht Gegner.', tipp: 'Tippe so schnell du kannst! Auch mit zwei Fingern.', rekord: (b) => b?.sprint && `Bestzeit: ${sek(b.sprint / 1000)}` },
};
const punkt = (n) => n.toLocaleString('de-DE');
const sek = (s) => `${s.toFixed(1).replace('.', ',')} Sekunden`;

export function bonusScreen({ subject, world, go }) {
  const p = store.profile(), zurueck = `#/welt/${subject.id}/${world.id}`;
  let game = null, art = null, coins = 0, punkte = 0, baeume = 0, timer = 0, start = null, tickt = 0, finished = false, begun = false, siege = 0, zuletzt = null;
  const zahl = h('b', {}, '0'), stand = h('b.punktestand', { hidden: true }, '0'), balken = h('i', { style: { width: '100%' } }), zeit = h('div.zeit', {}, balken);
  const buehne = h('div.buehne'), mitte = h('div.lauf-mitte'), muenzen = h('span.pill', {}, coin(), zahl), serienBild = h('div.serie', { hidden: true }), ausgang = {}, pfeile = h('div.koecher', { hidden: true }), zeiger = h('i.zeiger'), feld = h('i.feld', {}, h('i')), kraft = h('div.druckfeld', { hidden: true }, feld, zeiger), rest = h('i'), baumBalken = h('div.baum-balken', { hidden: true }, rest);
  const links = () => game?.move?.(-1), rechts = () => game?.move?.(1), hoch = () => { if (game?.jump?.()) snd('jump'); };
  const taste = (name, ic, fn, cls = '') => h('button', { type: 'button', class: cls, 'aria-label': name, onpointerdown: (e) => (e.preventDefault(), e.stopPropagation(), fn()), onclick: (e) => { if (e.detail === 0) fn(); } }, icon(ic));
  const tasten = h('div.lauf-tasten', { hidden: true }, taste('Nach links', 'back', links), taste('Springen', 'back', hoch, 'hoch'), taste('Nach rechts', 'next', rechts));
  const el = h('main.lauf', {}, buehne, h('header', {}, h('button.iconbtn', { type: 'button', 'aria-label': 'Bonusspiel beenden', onclick: () => go(zurueck) }, icon('close')), zeit, stand, muenzen), serienBild, baumBalken, pfeile, kraft, mitte, tasten);

  // Laufen: wischen nach links, rechts, hoch. Hacken: jedes Antippen ist ein Schlag.
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || !begun || finished) return;
    if (art === 'holz') game?.hacke(e.clientX, e.clientY);
    else if (art === 'arm') game?.druecke();
    else if (art === 'sprint') game?.schritt(e.clientX, e.clientY);
    else if (art === 'bogen') { if (game?.spann(e.clientX, e.clientY)) zuletzt = e.pointerId, el.setPointerCapture?.(e.pointerId); }
    else start = [e.clientX, e.clientY];
  });
  el.addEventListener('pointermove', (e) => {
    if (art === 'bogen' && e.pointerId === zuletzt) return game?.zieh(e.clientX, e.clientY);
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
    start = null;
    if (Math.abs(dx) > Math.abs(dy)) dx < 0 ? links() : rechts();
    else if (dy < 0) hoch();
  });
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, (e) => {
    start = null;
    if (art !== 'bogen' || e.pointerId !== zuletzt) return;
    zuletzt = null;
    ev === 'pointerup' ? game?.lass() : game?.abbruch();
  });

  const onkey = (e) => {
    if (!begun || finished) return;
    const einmal = (f) => ({ ' ': () => !e.repeat && f(), Enter: () => !e.repeat && f() });
    const fn = art === 'holz' ? einmal(() => game.hacke())[e.key] : art === 'arm' ? einmal(() => game.druecke())[e.key] : art === 'sprint' ? { ...einmal(() => game.schritt()), ArrowLeft: () => !e.repeat && game.schritt(), ArrowRight: () => !e.repeat && game.schritt() }[e.key]
      : art === 'bogen' ? { ' ': () => !e.repeat && game.spann(0, 0), ArrowLeft: () => game.schub(-1, 0), ArrowRight: () => game.schub(1, 0), ArrowUp: () => game.schub(0, 1), ArrowDown: () => game.schub(0, -1) }[e.key] : { ArrowLeft: links, ArrowRight: rechts, ArrowUp: hoch, ' ': hoch }[e.key];
    if (fn) e.preventDefault(), fn();
  };

  const onkeyup = (e) => { if (e.key === ' ' && art === 'bogen') game?.lass(); };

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
  function uhr(k, dauer = 45) {
    balken.style.width = `${k * 100}%`;
    const s = Math.ceil(k * dauer);
    zeit.classList.toggle('knapp', s <= 8);
    if (s <= 5 && s !== tickt && s > 0) (tickt = s), snd('tick');
  }

  // Münzen für ein Teilergebnis: Sie fliegen erst zum Zähler, dann zählt er hoch.
  function gutschrift(n, ort) {
    coins += n;
    if (!n) return;
    fx.muenzflug(...ort, muenzen, n);
    setTimeout(() => fx.zaehle(zahl, coins), 500);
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

  Object.assign(START, {
    bogen: () => startBogen(buehne, p.avatar, world.theme, {
      onPfeil: ({ rest: n, gold, bewegt }) => {
        pfeile.replaceChildren(...Array.from({ length: PFEILE }, (_, i) => h('i', { class: i >= n ? 'weg' : i === 0 ? 'gold' : '' })));
        pfeile.setAttribute('aria-label', `Noch ${n} Pfeile`);
        if (bewegt) ruf('Die Scheibe bewegt sich!', '#8be9ff');
        if (gold) ruf('Goldpfeil: zählt doppelt!'), snd('serie', 2);
      },
      onSpann: () => snd('tick'),
      onSchuss: () => snd('sausen'),
      onTreffer: ({ ring, punkte: n, muenzen: m, ort }) => {
        punkte += n;
        fx.zaehle(stand, punkte, { ms: 400, text: punkt });
        fx.puls(stand, ring === 0 ? 1.25 : 1.1);
        if (ring < 0) return snd('bad'), fx.schrift(...ort, 'Daneben!', { r: 36, farbe: '#ff8a80', dauer: 1.1 });
        snd(ring < 2 ? 'treffer' : 'hack', 4 - ring);
        if (ring < 2) snd('serie', 2 - ring);
        fx.ring(...ort, { r: ring < 2 ? 130 : 70, farbe: ring < 2 ? '#ffd84a' : '#ffffff' });
        fx.spritz(...ort, { n: 22 - ring * 3, kraft: 440 });
        fx.schrift(ort[0], ort[1] - 30, `+${n}`, { r: 50 - ring * 3, farbe: ring < 2 ? '#ffd84a' : '#ffffff', dauer: 1.1 });
        if (ring === 0) ruf('Volltreffer!');
        gutschrift(m, ort);
      },
      onEnd: end,
    }),
    arm: () => startArmdruecken(buehne, p.avatar, world.theme, {
      onGegner: ({ nr, name }) => {
        kraft.hidden = false;
        kraft.classList.add('ruht');
        ruf(`Gegner ${nr + 1}: ${name}`, ['#7dffb8', '#ffd84a', '#ff8a80'][nr], nr ? 0 : -1);
        if (nr) snd('serie', nr);
      },
      onZeiger: ({ bei, feld: wo, breite }) => {
        kraft.classList.remove('ruht');
        zeiger.style.left = `${bei * 100}%`;
        feld.style.left = `${(wo - breite / 2) * 100}%`;
        feld.style.width = `${breite * 100}%`;
      },
      onDruck: ({ art: a, ort }) => {
        snd(a === 'voll' ? 'treffer' : a === 'gut' ? 'hack' : 'bad', 2);
        fx.puls(kraft, a === 'daneben' ? 0.97 : 1.05);
        if (a === 'daneben') fx.ruettel(kraft);
        fx.schrift(...ort, { voll: 'Super Druck!', gut: 'Gut!', daneben: 'Daneben' }[a], { r: a === 'voll' ? 40 : 30, farbe: { voll: '#ffd84a', gut: '#7dffb8', daneben: '#ff8a80' }[a] });
      },
      onKampf: ({ sieg, muenzen: m, name, ort }) => {
        kraft.classList.add('ruht');
        siege += sieg ? 1 : 0;
        snd(sieg ? 'krach' : 'stoss');
        if (sieg) snd('win');
        ruf(sieg ? `${name} besiegt!` : `${name} war stärker`, sieg ? '#ffd84a' : '#ffffff');
        gutschrift(m, ort);
      },
      onTime: (k) => uhr(k, 20),
      onEnd: end,
    }),
    sprint: () => startSprint(buehne, p.avatar, world.theme, {
      onSchritt: ({ v, ort }) => {
        snd('tap');
        fx.ring(...ort, { r: 34 + v * 3, farbe: v > 7.4 ? '#ffd84a' : '#ffffff', dick: 7, dauer: 0.25 });
      },
      onStand: ({ zeit: s, weit, platz }) => {
        balken.style.width = `${weit * 100}%`;
        stand.textContent = s.toFixed(1).replace('.', ',');
        if (ausgang.platz === platz) return;
        ausgang.platz = platz;
        serienBild.hidden = false;
        serienBild.replaceChildren(h('small', {}, 'Platz'), h('b', {}, platz));
        fx.puls(serienBild, 1.2);
      },
      onZiel: ({ platz, zeit: s, geschafft, muenzen: m, ort }) => {
        Object.assign(ausgang, { platz, zeit: s, geschafft });
        snd(platz <= 3 ? 'win' : 'good');
        ruf(platz === 1 ? 'Sieg!' : `Platz ${platz}!`, platz <= 3 ? '#ffd84a' : '#ffffff');
        gutschrift(m, ort);
      },
      onEnd: end,
    }),
  });
  // Rekord, Überschrift und Zeile fürs Ergebnis. Beim Sprint ist weniger besser.
  const ERGEBNIS = {
    lauf: () => ({ titel: 'Super gelaufen!' }),
    holz: () => ({ titel: 'Super gehackt!', punkte: true, zeile: baeume === 1 ? '1 Baum gefällt' : `${baeume} Bäume gefällt`, rekord: { was: 'holz', wert: punkte } }),
    bogen: () => ({ titel: 'Super geschossen!', punkte: true, rekord: { was: 'bogen', wert: punkte } }),
    arm: () => ({ titel: siege === GEGNER.length ? 'Alle besiegt!' : 'Stark gekämpft!', zeile: `${siege} von ${GEGNER.length} Gegnern besiegt`, rekord: { was: 'arm', wert: coins } }),
    sprint: () => ({ titel: ausgang.platz === 1 ? 'Du hast gewonnen!' : `Platz ${ausgang.platz} von 9`, zeile: ausgang.geschafft ? `Deine Zeit: ${sek(ausgang.zeit)}` : 'Nächstes Mal schaffst du es ins Ziel!', rekord: ausgang.geschafft ? { was: 'sprint', wert: Math.round(ausgang.zeit * 1000), wenigerIstBesser: true } : null }),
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
    stand.hidden = art === 'lauf' || art === 'arm';
    zeit.hidden = art === 'bogen';
    pfeile.hidden = art !== 'bogen';
    if (art === 'sprint') balken.style.width = '0%', (stand.textContent = '0,0');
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
    const erg = ERGEBNIS[art](), rekord = store.finishBonus(p, subject, world, coins, erg.rekord === null ? { was: 'best', wert: 0 } : erg.rekord);
    const nochmal = store.bonusRounds(p, subject, world) > 0;
    snd('win');
    tasten.remove();
    baumBalken.hidden = pfeile.hidden = kraft.hidden = true;
    serienBild.hidden = true;
    el.classList.remove('rausch');
    const gewinn = h('b', {}, '0'), wert = h('b', {}, '0');
    mitte.replaceChildren(h('div.lauf-karte.ende', { class: rekord ? 'rekord' : '' }, h('h1', { tabindex: '-1' }, rekord && art !== 'sprint' ? 'Neuer Rekord!' : erg.titel),
      erg.punkte && h('p.holz-punkte', {}, wert, ' Punkte'), erg.zeile && h('p', {}, erg.zeile), rekord && art === 'sprint' && h('p.bestzeit', {}, icon('flame'), 'Neue Bestzeit!'),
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
      document.addEventListener('keyup', onkeyup);
      const b = p.bonus[`${subject.id}/${world.id}`];
      mitte.replaceChildren(h('div.lauf-karte.auswahl', {}, h('h1', {}, 'Such dir ein Bonusspiel aus!'), h('div.spielwahl', {}, Object.entries(SPIELE).map(([id, s]) =>
        h('button', { type: 'button', onclick: () => begin(id) }, h('img', { src: `assets/${s.bild}.webp`, alt: '', width: 512, height: 288 }), h('b', {}, s.name), h('span', {}, s.text), h('small', {}, s.rekord(b) || 'Noch kein Rekord'))))));
    },
    leave() {
      clearTimeout(timer);
      document.removeEventListener('keydown', onkey);
      document.removeEventListener('keyup', onkeyup);
    },
  };
}
