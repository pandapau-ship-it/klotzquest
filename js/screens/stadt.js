// Die eigene Stadt: Wer eine Welt schafft, sieht seinen Stadtteil wachsen. Sind alle da, gibt es den Master.
import { h, icon } from '../ui/dom.js';
import { stage, group } from '../stage.js';
import * as stadt from '../stadt.js';
import { megaKarte } from './mega.js';
import * as M from '../master.js';
import { WAREN } from '../items.js';
import { play as snd } from '../sound.js';
import * as fx from '../effekte.js';
import * as store from '../store.js';

export const meisterstuecke = (level) => Object.entries(WAREN).flatMap(([kind, l]) => l.filter((x) => x.master === level).map((it) => ({ kind, it })));
const bildchen = ({ kind, it }) => h('li', {}, h('img', { src: `assets/shop/${kind}-${it.id}.webp`, alt: '', width: 160, height: 160, loading: 'lazy' }), h('span', {}, it.name));

export function stand(teile, master) {
  const n = teile.filter((t) => t.fertig).length;
  return master ? 'Deine Stadt ist fertig!' : n ? `${n} von ${teile.length} Stadtteilen ${n === 1 ? 'steht' : 'stehen'}` : 'Schaffe eine Welt, dann entsteht hier der erste Stadtteil.';
}

/** Streifen für die Startseite */
export function stadtBanner(p, subject, go) {
  const teile = M.stadtteile(p, subject), master = M.istMaster(p, subject), neu = M.ungesehen(p, subject).length || (master && !M.sahSchon(p, subject, 'master'));
  const bild = h('div.stadt-bild'), fertig = teile.map((t) => t.fertig && M.sahSchon(p, subject, t.world.id));
  const el = h('button.stadt-banner', { type: 'button', onclick: () => go(`#/stadt/${subject.id}`) }, bild,
    h('span.stadt-text', {}, h('b', {}, `Deine ${subject.name}-Stadt`), h('span', {}, stand(teile, master))),
    neu ? h('span.stadt-neu', {}, icon('bolt'), 'Neu gebaut! Ansehen') : h('span.stadt-pfeil', {}, icon('next')));
  return { el, zeichne() { const c = stadt.stadtFoto(bild, subject.worlds.map((w) => w.theme), fertig, master && M.sahSchon(p, subject, 'master')); if (c) bild.append(c); } };
}

export function stadtScreen({ subject, go }) {
  const p = store.profile();
  M.pruefeMaster(p);
  const teile = M.stadtteile(p, subject), master = M.istMaster(p, subject), gold = M.istGold(p, subject), koenig = M.istKoenig(p, subject), themen = subject.worlds.map((w) => w.theme);
  const n = teile.filter((t) => t.fertig).length, sterne = teile.reduce((s, t) => s + t.sterne, 0), alle = teile.length * teile[0].von * 3;
  const buehne = h('div.stadt-buehne'), schilder = h('div.schilder'), karte = h('div.stadt-karte');
  let weg = false, turn = 0, zug = null, blick = null, s = null;
  const schild = teile.map((t) => h('button.schild', { type: 'button', class: t.fertig ? 'da' : '', onclick: () => go(`#/welt/${subject.id}/${t.world.id}`) }, icon(t.gold ? 'star' : t.fertig ? 'check' : 'lock'), h('b', {}, t.world.name), h('small', {}, t.fertig ? `${t.sterne} von ${t.von * 3} Sternen` : `${t.geschafft} von ${t.von} Levels`)));
  schilder.append(...schild);

  const stufe = (nr, level, da, titel, text, k, von) => h('section.stufe-karte', { class: da ? 'da' : '' }, h('div.stufe-kopf', {}, h('span.medaille', {}, da ? icon('cup') : nr), h('div', {}, h('h2', {}, titel), h('p', {}, text))),
    !da && h('div.balken', { role: 'img', 'aria-label': `${k} von ${von}` }, h('i', { style: { width: `${(k / von) * 100}%` } })), h('ul.preise', {}, meisterstuecke(level).map(bildchen)),
    da ? h('button.btn', { type: 'button', onclick: () => go('#/figur/master') }, icon('shirt'), 'Anziehen') : h('small', {}, 'Das gibt es nur für Master. Kaufen kann man es nicht.'));
  const mega = megaKarte(p, subject, go);

  const el = h('main.page.stadtseite', {}, h('button.zurueck', { type: 'button', onclick: () => go('#/') }, icon('back'), 'Alle Welten'),
    h('div.hello', {}, h('h1', {}, `Deine ${subject.name}-Stadt`), h('div.chips', {}, h('span.chip', { class: master ? 'wichtig' : '' }, icon('cup'), M.masterLevel(p) ? `Master-Level ${M.masterLevel(p)}` : 'Noch kein Master'), h('span.chip', {}, stand(teile, master)))),
    h('div.stadt-rahmen', {}, buehne, schilder, karte), mega,
    h('div.stufen', {}, stufe(1, 1, master, `${subject.name}-Master`, master ? 'Geschafft! Du hast die ganze Stadt gebaut.' : 'Baue alle Stadtteile. Dafür brauchst du in jedem Level einen Stern.', n, teile.length),
      stufe(2, 3, koenig, 'König-Bezwinger', koenig ? 'Stark! Du hast den Klotz-König besiegt.' : 'Besiege den Klotz-König im Finale vom Mega-Spiel.', 0, 1),
      stufe(3, 2, gold, 'Goldener Master', gold ? 'Unglaublich! Du hast jeden Stern geholt.' : `Hol alle Sterne in allen Levels. Du hast ${sterne} von ${alle}.`, sterne, alle)));

  const breit = () => buehne.clientWidth / buehne.clientHeight > 2.4;
  function richte() {
    const w = buehne.clientWidth, h2 = buehne.clientHeight;
    stadt.kamera(s, breit(), w / h2, turn);
    if (blick) {
      const c = stage.cam, k = blick.k, [x, , z] = blick.ort, von = c.position.clone();
      const nah = von.clone().set(x + Math.sin(turn) * 11, z < -1 ? 13.5 : 8.5, z + (z < -1 ? 11 : 13.5));
      c.position.lerp(nah, k);
      c.lookAt(x * k, 1.6 + k * 0.6, z * k);
    }
  }
  const warte = (sek) => stage.tween(sek, () => {});
  const zoom = (ort, hin) => (blick = { ort, k: hin ? 0 : 1 }, stage.tween(hin ? 0.9 : 0.8, (k) => (blick.k = hin ? k * k * (3 - 2 * k) : 1 - k * k * (3 - 2 * k))));

  // Die grauen Klötze verschwinden, die bunten fallen einer nach dem anderen an ihren Platz.
  async function baue(alt, theme, ort) {
    const b = stadt.bauteile(theme);
    snd('sausen');
    await zoom(ort, true);
    if (weg) return;
    stage.scene.remove(alt);
    const baustelle = s.setze(group(...b), ort);
    const rest = b.slice(1), takt = Math.min(0.11, 2.6 / rest.length);
    stage.beben(0.2);
    snd('krach');
    fx.spritz(...stage.ort(ort[0], 0.5, ort[2]), { n: 20, art: 'licht', farben: ['#ffffff', '#ffe48a'], kraft: 520, r: 26, zug: 0, dauer: 0.7 });
    await Promise.all(rest.map((m, i) => new Promise((ok) => {
      const y = m.position.y, gr = m.scale.x;
      m.visible = false;
      stage.tween(0.3 + i * takt + 0.42, () => {}).then(ok);
      stage.tween(Math.max(0.01, i * takt), () => {}).then(() => {
        if (weg) return;
        m.visible = true;
        if (i % 3 === 0) snd('plumps');
        if (i % 4 === 0) snd('klimper', i / 4);
        stage.tween(0.42, (k) => {
          const e = 1 - (1 - k) ** 3, f = 1 + Math.sin(k * Math.PI) * 0.22;
          m.position.y = y + (1 - e) * 4;
          m.scale.setScalar(gr * Math.max(0.01, e) * f);
        });
      });
    })));
    if (weg) return;
    // Fertig gebaut wird aus den Einzelteilen wieder ein Stück, das sich auch bewegt.
    stage.scene.remove(baustelle);
    s.setze(theme ? stadt.stadtteil(theme, false) : stadt.masterTurm(false), ort);
    const [x, y] = stage.ort(ort[0], 3, ort[2]);
    snd('win');
    fx.ring(x, y, { r: 260, farbe: '#ffd84a', dick: 24, dauer: 0.6 });
    fx.spritz(x, y, { n: 50, art: 'konfetti', farben: fx.BUNT, kraft: 820, r: 17, dauer: 1.8 });
    fx.spritz(x, y, { n: 24, kraft: 560, r: 18, dauer: 1.1 });
  }

  async function feiere() {
    const neu = M.ungesehen(p, subject);
    if (!neu.length && !(master && !M.sahSchon(p, subject, 'master')) && !(gold && !M.sahSchon(p, subject, 'gold'))) return;
    el.classList.add('baut');
    await warte(0.7);
    for (const id of neu) {
      if (weg) return;
      const i = teile.findIndex((t) => t.world.id === id);
      ruf(`Neuer Stadtteil: ${teile[i].world.name}`);
      await baue(s.teile[i], themen[i], s.plaetze[i]);
      if (weg) return;
      M.gesehen(p, subject, id);
      await warte(1);
      await zoom(s.plaetze[i], false);
    }
    if (weg) return;
    if (master && !M.sahSchon(p, subject, 'master')) {
      ruf('Deine Stadt ist komplett!', '#ffd84a');
      await baue(s.mitte, null, s.mitteOrt);
      if (weg) return;
      M.gesehen(p, subject, 'master');
      await zoom(s.mitteOrt, false);
      if (!gold) kroenung(1);
    }
    if (gold && !M.sahSchon(p, subject, 'gold')) M.gesehen(p, subject, 'gold'), kroenung(2);
    blick = null;
    el.classList.remove('baut');
  }
  const ruf = (text, farbe = '#ffffff') => { const b = buehne.getBoundingClientRect(); fx.schrift(b.left + b.width / 2, b.top + 60, text, { r: Math.min(40, b.width / 16), farbe, dauer: 2.6, hoch: 20 }); };

  function kroenung(level) {
    karte.replaceChildren(h('div.lauf-karte.ende', {}, h('span.medaille.gross', {}, icon('cup')), h('h1', { tabindex: '-1' }, level === 2 ? 'Goldener Master!' : `Du bist jetzt ${subject.name}-Master!`), h('p', {}, level === 2 ? 'Du hast jeden einzelnen Stern geholt. Das hier haben nur goldene Master:' : 'Du hast die ganze Stadt gebaut. Das hier bekommen nur Master:'),
      h('ul.preise', {}, meisterstuecke(level).map(bildchen)), h('div.result-actions', {}, M.megaRunden(p, subject) > 0 && h('button.btn.bonus-btn', { type: 'button', onclick: () => go(`#/mega/${subject.id}`) }, icon('bolt'), 'Mega-Spiel starten'), h('button.btn.go', { type: 'button', onclick: () => go('#/figur/master') }, icon('shirt'), 'Gleich anziehen'), h('button.btn', { type: 'button', onclick: () => karte.replaceChildren() }, 'Stadt ansehen'))));
    karte.querySelector('h1').focus({ preventScroll: true });
    snd('serie', 3);
    [0, 500, 1000, 1600].forEach((ms, i) => setTimeout(() => !weg && (fx.salut(70), i && snd('serie', i)), ms));
  }

  return {
    el,
    ready() {
      if (!stage.ok) return void schilder.classList.add('liste');
      const gesehen = teile.map((t) => t.fertig && M.sahSchon(p, subject, t.world.id));
      stage.mount(buehne, (scene) => {
        stadt.himmel(scene, '#38a6f5', '#c9ecff');
        s = stadt.stelleAuf(scene, themen, gesehen, master && M.sahSchon(p, subject, 'master'), breit());
        s.mitteOrt = [0, 0, 0];
        stadt.wolken(scene, 9, 20, 9, -16);
        stage.tick = (t) => {
          if (!zug && !blick) turn *= 0.995;
          scene.traverse((o) => o.regt?.(t));
          richte();
          const b = buehne.getBoundingClientRect();
          s.plaetze.forEach(([x, , z], i) => {
            const [px, py] = stage.ort(x, breit() ? 0 : -0.6, z + 3);
            schild[i].style.transform = `translate(${Math.round(px - b.left)}px, ${Math.round(Math.min(b.height - 26, py - b.top))}px) translate(-50%, -50%)`;
          });
        };
        s.w && stage.tick(0);
      });
      buehne.onpointerdown = (e) => (zug = e.clientX);
      buehne.onpointermove = (e) => { if (zug !== null) (turn = Math.max(-0.9, Math.min(0.9, turn - (e.clientX - zug) * 0.006))), (zug = e.clientX); };
      buehne.onpointerup = buehne.onpointerleave = buehne.onpointercancel = () => (zug = null);
      feiere();
    },
    leave: () => (weg = true),
  };
}
