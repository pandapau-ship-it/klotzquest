// Baum hacken: das zweite Bonusspiel. Jeder Schlag gibt Punkte, jeder gefällte Baum Münzen und manchmal ein Extra.
import * as T from '../vendor/three.js';
import { stage, THEMES, DECO, box, cyl, group, platform, pose } from './stage.js';
import { V, ease, huepf, rahmen, kulisse, held, konfetti } from './scene-kit.js';
import { makeRng } from './rng.js';
import * as fx from './effekte.js';

// Alle zwei Bäume gibt es eine bessere Axt.
export const AXT = [
  { name: 'Holzaxt', farbe: '#b98a5a', punkte: 10 },
  { name: 'Steinaxt', farbe: '#aeb7c9', punkte: 20 },
  { name: 'Eisenaxt', farbe: '#eef1f6', punkte: 40 },
  { name: 'Goldaxt', farbe: '#ffc533', punkte: 70 },
  { name: 'Kristallaxt', farbe: '#5cf2ff', punkte: 120 },
];
const LAUB = { insel: '#56c95f', fabrik: '#ff8a2b', turm: '#5cf2ff', eis: '#ffffff', zucker: '#ff6fb5', vulkan: '#ffb52e', arena: '#2fc46b' };
export const EXTRAS = {
  zeit: { text: '+5 Sekunden', farbe: '#3bc7ff' },
  doppelt: { text: 'Doppelte Punkte!', farbe: '#ff6fb5' },
  schatz: { text: 'Schatz: +10 Münzen', farbe: '#ffc533' },
};
const TAKT = 0.17; // schneller geht kein Schlag
const KERBE = 1.05;

export const schlaege = (n) => 7 + n * 2; // so viele Schläge braucht Baum Nummer n
export const muenzen = (n, gold) => (4 + Math.min(n, 6)) * (gold ? 2 : 1);

export function startChopper(el, look, themeId, { seconds = 45, seed = Date.now(), onHit, onTree, onFall, onTime, onEnd, onFrame } = {}) {
  const rng = makeRng(seed);
  let av, axt, baum = null, ziel, nr = 0, rest = 0, left = seconds, running = false, schlag = 1, pause = 0, cheer = 0, doppelt = 0, wackel = 0, serie = 0;
  const dinge = [];

  const neueAxt = () => {
    const { farbe } = AXT[Math.min(AXT.length - 1, Math.floor(nr / 2))];
    if (axt) av.armR.remove(axt);
    axt = group(box(0.12, 0.12, 1.5, '#8a5a34', 0, 0, 0.5, 0.04), box(0.16, 0.62, 0.42, farbe, 0, -0.16, 1.1, 0.05, farbe === '#5cf2ff' ? 0.5 : 0), box(0.18, 0.2, 0.3, '#4a5063', 0, 0.12, 1.1, 0.03));
    axt.position.set(0, -0.78, 0.05);
    av.armR.add(axt);
  };

  function neuerBaum() {
    const gold = nr % 4 === 3, stamm = gold ? '#e0a01c' : nr % 2 ? '#8a5a34' : '#a9713f', laub = gold ? '#ffd84a' : LAUB[themeId], glanz = gold ? 0.3 : 0;
    const hoch = 2.7 + Math.min(nr, 6) * 0.12;
    const krone = group(box(0.95, hoch - KERBE - 0.2, 0.95, stamm, 0, (hoch - KERBE) / 2 + 0.1, 0, 0.1, glanz));
    krone.add(box(2.7, 1.1, 2.7, laub, 0, hoch - KERBE + 0.4, 0, 0.2, glanz), box(2, 0.9, 2, laub, 0, hoch - KERBE + 1.3, 0, 0.2, glanz), box(1.2, 0.7, 1.2, laub, 0, hoch - KERBE + 2, 0, 0.18, glanz));
    // Ab dem zweiten Baum hängen Päckchen mit Extras dran.
    const extra = nr > 0 ? rng.pick([null, 'zeit', 'doppelt', 'schatz']) : null;
    if (extra) krone.add(box(0.6, 0.6, 0.6, EXTRAS[extra].farbe, -0.7, hoch - KERBE - 0.3, 0.95, 0.06, 0.2), box(0.62, 0.62, 0.16, '#ffffff', -0.7, hoch - KERBE - 0.3, 0.95, 0.03), box(0.16, 0.62, 0.62, '#ffffff', -0.7, hoch - KERBE - 0.3, 0.95, 0.03));
    krone.position.y = KERBE;
    const mitte = cyl(0.62, 0.62, 0.34, '#ffe3b0', 0, KERBE - 0.05, 0, 12), fuss = group(box(0.98, KERBE - 0.15, 0.98, stamm, 0, (KERBE - 0.15) / 2, 0, 0.1, glanz), box(1.4, 0.3, 1.4, stamm, 0, 0.12, 0, 0.1, glanz));
    baum = Object.assign(group(fuss, mitte, krone), { krone, mitte, gold, extra, voll: schlaege(nr), faellt: false });
    baum.position.set(1.35, 0.05, 0);
    rest = baum.voll;
    stage.scene.add(baum);
    zielSetzen();
    const b = baum;
    stage.tween(0.35, (k) => b.scale.setScalar(Math.max(0.01, ease(k) + huepf(k) * 0.12)));
  }

  // Der leuchtende Ring: Wer genau dort tippt, landet einen Volltreffer.
  const zielSetzen = () => ziel.position.set(1.35 + rng.int(-3, 3) * 0.1, KERBE + rng.int(-6, 9) * 0.1, 0.72);

  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId), boden = platform(theme, true);
    boden.scale.set(2.1, 1, 1.7);
    scene.add(boden, box(3.6, 0.1, 3, theme.side, 0.7, 0.03, 0, 0.04));
    for (let i = 0; i < 9; i++) scene.add(box(0.24, 1, 0.24, '#c98a5a', -4 + i, 0.5, -3.2, 0.04));
    scene.add(box(8.4, 0.2, 0.14, '#c98a5a', 0, 0.45, -3.2, 0.03), box(8.4, 0.2, 0.14, '#c98a5a', 0, 0.82, -3.2, 0.03));
    for (const [i, x] of [-3.6, 3.9].entries()) {
      const d = DECO[theme.deco[i]]();
      d.position.set(x, 0, -1.9);
      d.scale.setScalar(0.7);
      scene.add(d);
    }
    av = held(scene, { ...look, hand: 'none', shield: 'none' }, -0.55, 0.08, 0.35, Math.PI / 2 - 0.25);
    ziel = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.06, 20), new T.MeshBasicMaterial({ color: '#ffffff' }));
    const kern = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.08, 20), new T.MeshBasicMaterial({ color: '#ff4d4d' }));
    ziel.rotation.x = Math.PI / 2;
    ziel.add(kern);
    scene.add(ziel);
    neueAxt();
    neuerBaum();
    stage.tick = tick;
  });

  function tick(t, dt) {
    if (running) {
      left -= dt;
      doppelt = Math.max(0, doppelt - dt);
      onTime?.(Math.max(0, Math.min(1, left / seconds)), doppelt > 0);
      if (left <= 0) ende();
    }
    pause -= dt;
    schlag = Math.min(1, schlag + dt / 0.24);
    pose(av, t, { cheer });
    if (!cheer) {
      // Ausholen und zuschlagen: Der Schlag sitzt sofort, danach geht die Axt wieder hoch.
      const hoch = schlag < 0.35 ? 0 : ease((schlag - 0.35) / 0.65);
      av.armR.rotation.set(-0.95 - hoch * 1.5, 0, -0.12);
      av.armL.rotation.set(-0.8 - hoch * 1.3, 0, 0.35);
      av.body.rotation.x = (1 - hoch) * 0.12;
    }
    wackel = Math.max(0, wackel - dt * 5);
    if (baum && !baum.faellt) (baum.krone.rotation.z = Math.sin(t * 40) * wackel * 0.05), baum.krone.scale.set(1 + wackel * 0.05, 1 - wackel * 0.05, 1 + wackel * 0.05);
    ziel.visible = running && !!baum && !baum.faellt;
    ziel.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
    for (let i = dinge.length - 1; i >= 0; i--) {
      const d = dinge[i];
      d.alter += dt;
      d.v.y -= 13 * dt;
      d.m.position.addScaledVector(d.v, dt);
      if (d.m.position.y < 0.15 && d.v.y < 0) d.m.position.y = 0.15, (d.v.y *= -0.4), (d.v.x *= 0.6), (d.v.z *= 0.6);
      d.m.rotation.x += dt * d.dreh;
      d.m.rotation.z += dt * d.dreh;
      d.m.scale.setScalar(Math.max(0.01, Math.min(1, (d.dauer - d.alter) * 4)));
      if (d.alter > d.dauer) stage.scene.remove(d.m), dinge.splice(i, 1);
    }
    rahmen(V(0.45, 2.45, 0), 6.4, 6.6, V(0.1, 0.24, 1));
    stage.sunAt(V(0, 0, 0));
    onFrame?.(baum && !baum.faellt ? rest / baum.voll : null);
  }

  function wirf(m, ort, v, dauer) {
    m.position.copy(ort);
    stage.scene.add(m);
    dinge.push({ m, v, dauer, alter: 0, dreh: 5 + Math.random() * 6 });
  }

  function faellen() {
    const b = baum, n = nr;
    b.faellt = true;
    nr++;
    const m = muenzen(n, b.gold) + (b.extra === 'schatz' ? 10 : 0);
    if (b.extra === 'zeit') left += 5;
    if (b.extra === 'doppelt') doppelt = 8;
    const alt = Math.floor(n / 2), neu = Math.min(AXT.length - 1, Math.floor(nr / 2));
    if (neu > alt) {
      neueAxt();
      const [ax, ay] = stage.ort(av.position.x, 2.4, av.position.z);
      fx.ring(ax, ay, { r: 130, farbe: AXT[neu].farbe, dick: 16, dauer: 0.5 });
      fx.spritz(ax, ay, { n: 16, farben: [AXT[neu].farbe, '#ffffff'], kraft: 420, r: 15, zug: 300 });
    }
    onTree?.({ nr, muenzen: m, extra: b.extra, gold: b.gold, ort: stage.ort(1.35, KERBE + 1, 0.6), axt: neu > alt ? AXT[neu].name : null });
    stage.tween(0.6, (k) => (b.krone.rotation.z = -k * k * 1.5)).then(() => {
      if (!stage.scene || stage.el !== el) return;
      stage.beben(b.gold ? 0.4 : 0.26);
      for (const dx of [1.2, 2.4, 3.4]) fx.spritz(...stage.ort(dx + 0.6, 0.3, 0.5), { n: 6, art: 'licht', farben: ['#ffffff', '#ffe3b0'], kraft: 260, r: 26, zug: 0, dauer: 0.55, breite: 2.6 });
      onFall?.({ ort: stage.ort(2.6, 1, 0.3), muenzen: m });
      for (let i = 0; i < 7; i++) wirf(cyl(0.26, 0.26, 0.7, i % 2 ? '#a9713f' : '#8a5a34', 0, 0, 0, 10), V(2 + i * 0.4, 1, 0), V(rng.int(-3, 3), rng.int(3, 6), rng.int(0, 4)), 1.1);
      konfetti(V(1.6, 2, 0.6), b.gold ? 40 : 16);
      stage.scene.remove(b);
      if (running) neuerBaum();
      else baum = null;
    });
  }

  function ende() {
    running = false;
    cheer = 1;
    av.setMood('happy');
    const von = av.rotation.y;
    stage.tween(0.5, (k) => (av.rotation.y = von + (0.2 - von) * ease(k)));
    onEnd?.();
  }

  return {
    go: () => (running = true),
    // x und y sind die angetippte Stelle auf dem Bildschirm. Ohne Angabe (Taste, Knopf) zählt es als normaler Schlag.
    hacke(x, y) {
      if (!running || pause > 0 || !baum || baum.faellt) return false;
      pause = TAKT;
      schlag = 0;
      wackel = 1;
      const [zx, zy] = stage.ort(ziel.position.x, ziel.position.y, ziel.position.z);
      const [rx] = stage.ort(ziel.position.x + 0.62, ziel.position.y, ziel.position.z);
      const voll = x !== undefined && Math.hypot(x - zx, y - zy) < Math.max(38, rx - zx);
      serie = voll ? serie + 1 : 0;
      const punkte = AXT[Math.min(AXT.length - 1, Math.floor(nr / 2))].punkte * (voll ? 2 : 1) * (doppelt > 0 ? 2 : 1) * (baum.gold ? 3 : 1);
      rest = Math.max(0, rest - (voll ? 2 : 1));
      const k = 0.35 + 0.65 * (rest / baum.voll);
      baum.mitte.scale.set(k, 1, k);
      for (let i = 0; i < 4; i++) wirf(box(0.16, 0.1, 0.22, i % 2 ? '#ffe3b0' : '#c98a5a', 0, 0, 0, 0.02), V(0.85, KERBE, 0.5), V(-1 - Math.random() * 3, 2 + Math.random() * 3, Math.random() * 3), 0.7);
      const [kx, ky] = stage.ort(0.95, KERBE, 0.6);
      fx.spritz(kx, ky, { n: 5, art: 'licht', farben: ['#ffc533', '#ff8a2b'], kraft: 380, r: 11, zug: 600, dauer: 0.35, winkel: -2.4, breite: 2 });
      stage.beben(voll ? 0.11 : 0.045);
      if (voll) {
        stage.halt(0.06);
        fx.blitz(zx, zy, { r: 100 });
        fx.ring(zx, zy, { r: 90, farbe: serie > 2 ? '#ff8a5c' : '#ffffff' });
        fx.spritz(zx, zy, { n: Math.min(18, 8 + serie * 2), farben: serie > 2 ? ['#ff8a5c', '#ffc533', '#ffffff'] : fx.GOLD, kraft: 430 });
      }
      onHit?.({ punkte, voll, serie, ort: stage.ort(1.35 + (Math.random() - 0.5) * 1.6, KERBE + 1.2 + Math.random() * 0.5, 0.6) });
      if (voll) zielSetzen();
      if (rest === 0) faellen();
      return true;
    },
    // Für die Prüfung im Browser
    peek: () => ({ left, running, nr, rest, faellt: !!baum?.faellt, ziel: stage.ort(ziel.position.x, ziel.position.y, ziel.position.z) }),
  };
}
