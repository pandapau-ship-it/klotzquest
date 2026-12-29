// Armdrücken: ein Bonusspiel gegen drei immer stärkere Gegner. Wer im grünen Feld tippt, drückt kräftig.
import * as T from '../vendor/three.js';
import { stage, box, cyl, group, platform, pose, makeAvatar } from './stage.js';
import { V, ease, rahmen, kulisse, held, konfetti } from './scene-kit.js';
import { makeRng } from './rng.js';
import * as fx from './effekte.js';

// kraft: Druck je Sekunde. takt: Sekunden für einmal hin und her. feld: Breite des grünen Felds.
export const GEGNER = [
  { name: 'Wackel-Willi', kraft: 0.08, takt: 2.4, feld: 0.36, muenzen: 45, gross: 0.92, look: { skin: 'hell', shirt: 'gelb', pants: 'jeans', hair: 'stachel', haircolor: 'rot', glasses: 'rund', face: 'sprossen' } },
  { name: 'Muskel-Mia', kraft: 0.13, takt: 1.9, feld: 0.28, muenzen: 65, gross: 1.08, look: { skin: 'kakao', shirt: 'pink', pants: 'nacht', hair: 'zopf', haircolor: 'schwarz', outfit: 'held', face: 'frech' } },
  { name: 'Eisen-Bruno', kraft: 0.21, takt: 1.55, feld: 0.21, muenzen: 90, gross: 1.24, look: { skin: 'honig', shirt: 'nacht', pants: 'nacht', hair: 'none', beard: 'voll', haircolor: 'schwarz', outfit: 'leder', hat: 'viking', face: 'frech' } },
];
export const KAMPFZEIT = 20;
export const schub = (abstand, feld) => (abstand <= feld * 0.18 ? 0.25 : abstand <= feld / 2 ? 0.16 : -0.06);
export const lohn = (g, sieg, rest) => (sieg ? g.muenzen + Math.round(10 * rest) : 25 + Math.round(15 * (1 - rest))); // rest: übrige Zeit von 0 bis 1
const TISCH = 1, ARM = 0.78;

export function startArmdruecken(el, look, themeId, { seed = Date.now(), onZeiger, onDruck, onGegner, onKampf, onTime, onEnd } = {}) {
  const rng = makeRng(seed);
  let av, geg = null, nr = 0, a = 0, zeigt = 0, left = KAMPFZEIT, kampf = false, phase = 0, feld = 0.5, pause = 0, ruck = 0, cheer = 0, gegCheer = 0, siege = 0, gestartet = false;
  let meiner = null, seiner = null;

  // Ein Arm aus zwei Stücken, die zwischen Schulter, Ellenbogen und Hand gespannt werden
  function armAus(figur, dick) {
    figur.armR.visible = false;
    const [oben, unten] = figur.armR.children, teil = (von) => {
      const m = new T.Mesh(new T.BoxGeometry(dick, dick, 1), von.material);
      m.eigen = m.castShadow = true;
      return m;
    };
    const arm = { oben: teil(oben), vorn: teil(oben), hand: box(dick * 1.25, dick * 1.25, dick * 1.25, '#ffffff', 0, 0, 0, 0.08) };
    arm.hand.material = unten.material;
    stage.scene.add(arm.oben, arm.vorn, arm.hand);
    return arm;
  }
  const spann = (m, p, q) => {
    m.position.copy(p).lerp(q, 0.5);
    m.scale.z = p.distanceTo(q);
    m.lookAt(q);
  };
  const weg = (arm) => arm && stage.scene.remove(arm.oben, arm.vorn, arm.hand);

  function neuerGegner() {
    const g = GEGNER[nr];
    if (geg) stage.scene.remove(geg), weg(seiner);
    geg = makeAvatar({ ...g.look, pet: 'none' });
    geg.scale.setScalar(g.gross);
    geg.position.set(0.62, 0.05, -1.2);
    geg.rotation.y = -0.18;
    geg.setMood('calm');
    stage.scene.add(geg);
    seiner = armAus(geg, 0.3 * g.gross);
    a = zeigt = 0;
    left = KAMPFZEIT;
    gegCheer = cheer = 0;
    neuesFeld();
    const b = geg;
    stage.tween(0.4, (k) => (b.position.y = 0.05 + (1 - ease(k)) * 3));
    onGegner?.({ nr, ...g });
  }
  const neuesFeld = () => (feld = 0.2 + rng.next() * 0.6);

  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId), boden = platform(theme, true);
    boden.scale.set(1.5, 1, 1.4);
    scene.add(boden, box(2.5, 0.16, 1.5, '#c98a5a', 0, TISCH - 0.08, 0, 0.05), box(2.3, 0.1, 1.3, theme.accent, 0, TISCH - 0.02, 0, 0.03));
    for (const [x, z] of [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]]) scene.add(box(0.16, TISCH - 0.1, 0.16, '#8a5a34', x, (TISCH - 0.1) / 2, z, 0.03));
    // Links liegt das Kissen fürs Gewinnen, rechts das des Gegners.
    scene.add(cyl(0.3, 0.3, 0.1, '#2fc46b', -0.82, TISCH + 0.05, 0, 24, 0.2), cyl(0.3, 0.3, 0.1, '#ff4d4d', 0.82, TISCH + 0.05, 0, 24, 0.2));
    av = held(scene, { ...look, hand: 'none', shield: 'none', back: 'none' }, -0.98, 0.05, 1.3, Math.PI - 0.3);
    meiner = armAus(av, 0.3);
    stage.tick = tick;
    neuerGegner();
    tick(0, 0);
  });

  const zeiger = () => 0.5 - 0.5 * Math.cos((phase * Math.PI * 2) / GEGNER[nr].takt);

  function tick(t, dt) {
    pause -= dt;
    ruck = Math.max(0, ruck - dt * 4);
    if (kampf) {
      const g = GEGNER[nr];
      phase += dt;
      left -= dt;
      // Wer fast verloren hat, hält noch etwas dagegen. So bleibt es bis zum Schluss spannend.
      a -= g.kraft * (1 + Math.min(0, a) * 0.6) * (1 + 0.35 * Math.sin(t * 2.1)) * dt;
      onTime?.(Math.max(0, left / KAMPFZEIT));
      onZeiger?.({ bei: zeiger(), feld, breite: g.feld });
      if (a >= 1 || a <= -1 || left <= 0) fertig(a > 0);
    }
    zeigt += (Math.max(-1, Math.min(1, a)) - zeigt) * (1 - Math.exp(-dt * 12));
    const w = zeigt * 1.32 + (kampf ? Math.sin(t * 31) * 0.012 : 0), hand = V(-Math.sin(w) * ARM, TISCH + 0.12 + Math.cos(w) * ARM, 0);
    pose(av, t, { cheer });
    pose(geg, t + 1, { cheer: gegCheer });
    av.armR.visible = cheer > 0;
    geg.armR.visible = gegCheer > 0;
    // Beide lehnen sich mit dem Druck mit.
    av.body.rotation.z = zeigt * 0.14 + ruck * 0.05;
    geg.body.rotation.z = -zeigt * 0.14;
    av.body.rotation.x = 0.1;
    geg.body.rotation.x = 0.1;
    av.head.rotation.y = 0.2;
    const haenge = (arm, figur, ell, griff, frei) => {
      for (const m of [arm.oben, arm.vorn, arm.hand]) m.visible = !frei;
      const s = figur.body.localToWorld(V(0.6, 1.42, 0.08));
      spann(arm.oben, s, ell);
      spann(arm.vorn, ell, griff);
      arm.hand.position.copy(griff);
    };
    av.updateMatrixWorld();
    geg.updateMatrixWorld();
    haenge(meiner, av, V(0.02, TISCH + 0.12, 0.5), hand.clone().add(V(0, 0, 0.1)), cheer > 0);
    haenge(seiner, geg, V(-0.12, TISCH + 0.12, -0.42), hand.clone().add(V(0, 0, -0.1)), gegCheer > 0);
    rahmen(V(-0.1, 1.3, 0), 3.7, 4.6, V(0.12, 0.8, 1));
    stage.sunAt(V(0, 0, 0));
  }

  function fertig(sieg) {
    const g = GEGNER[nr], rest = Math.max(0, left / KAMPFZEIT), scene = stage.scene;
    kampf = false;
    if (sieg) siege++;
    a = sieg ? 1 : -1;
    av.setMood(sieg ? 'happy' : 'oops');
    geg.setMood(sieg ? 'oops' : 'happy');
    stage.beben(0.3);
    onKampf?.({ nr, sieg, muenzen: lohn(g, sieg, rest), ort: stage.ort(sieg ? -0.8 : 0.8, TISCH + 0.2, 0), name: g.name });
    if (sieg) konfetti(V(-0.8, TISCH + 0.4, 0.2), 30);
    stage.tween(0.5, () => {}).then(() => {
      if (stage.scene !== scene) return;
      sieg ? (cheer = 1) : (gegCheer = 1);
      stage.tween(1.5, () => {}).then(() => {
        if (stage.scene !== scene) return;
        if (++nr >= GEGNER.length) {
          nr = GEGNER.length - 1;
          cheer = 1;
          gegCheer = 0;
          av.setMood('happy');
          return onEnd?.({ siege });
        }
        av.setMood('calm');
        neuerGegner();
        stage.tween(1.7, () => {}).then(() => stage.scene === scene && los());
      });
    });
  }
  const los = () => {
    phase = 0;
    kampf = true;
    av.setMood('calm');
  };

  return {
    go: () => { if (!gestartet) (gestartet = true), los(); },
    druecke() {
      if (!kampf || pause > 0) return false;
      const g = GEGNER[nr], d = Math.abs(zeiger() - feld), s = schub(d, g.feld);
      pause = 0.22;
      a += s;
      ruck = s > 0 ? 1 : 0;
      const ort = stage.ort(-Math.sin(zeigt * 1.32) * ARM, TISCH + 0.2 + Math.cos(zeigt * 1.32) * ARM, 0.3);
      if (s > 0) {
        stage.beben(s > 0.2 ? 0.12 : 0.05);
        fx.ring(...ort, { r: s > 0.2 ? 100 : 66, farbe: s > 0.2 ? '#ffd84a' : '#7dffb8' });
        fx.spritz(...ort, { n: s > 0.2 ? 16 : 7, kraft: 380 });
        neuesFeld();
      }
      onDruck?.({ art: s > 0.2 ? 'voll' : s > 0 ? 'gut' : 'daneben', ort });
      return true;
    },
    // Für die Prüfung im Browser
    peek: () => ({ kampf, nr, a, left, siege, abstand: Math.abs(zeiger() - feld), breite: GEGNER[nr].feld }),
  };
}
