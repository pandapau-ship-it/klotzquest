// 100-Meter-Sprint: ein Bonusspiel. Je schneller man tippt, desto schneller rennt die Figur, gegen acht Gegner.
import * as T from '../vendor/three.js';
import { stage, THEMES, box, group, makeAvatar, pose } from './stage.js';
import { V, konfetti } from './scene-kit.js';
import { makeRng } from './rng.js';
import { SKINS, COLORS, HOSENFARBEN, HAARE } from './items.js';
import * as fx from './effekte.js';

export const LOHN = [215, 190, 170, 155, 135, 120, 105, 90, 75]; // Münzen für Platz 1 bis 9
export const ZEITEN = [12.6, 13.3, 14, 14.7, 15.5, 16.4, 17.4, 18.6]; // so schnell sind die Gegner ungefähr
const BAHN = 1.3, METER = 100, SPITZE = 12, SCHLUSS = 40;

// Laufmodell: Jedes Tippen gibt Schwung, der Luftwiderstand bremst. 6-mal Tippen je Sekunde sind gut 14 Sekunden.
export const schwung = (v) => v + 1.1 * (1 - v / SPITZE);
export const bremse = (v, dt) => v * Math.exp(-0.307 * dt);
export const strecke = (t, zeit) => (METER / (zeit - 1 + Math.exp(-zeit))) * (t - 1 + Math.exp(-t));

export function startSprint(el, look, themeId, { seed = Date.now(), onSchritt, onStand, onZiel, onEnd } = {}) {
  const rng = makeRng(seed), theme = THEMES[themeId];
  let av, v = 0, d = 0, t0 = 0, running = false, fertig = false, letzter = -1, platz = 9, cheer = 0, wind = 0, takt = 0;
  const gegner = [], wahl = (o) => rng.pick(Object.keys(o));

  const rennt = (f, phase, tempo, t) => {
    if (tempo < 0.3) return pose(f, t);
    const s = Math.sin(phase), k = Math.min(1, tempo / 6);
    f.armL.rotation.set(s * 1.25 * k, 0, -0.08);
    f.armR.rotation.set(-s * 1.25 * k, 0, 0.08);
    f.legL.rotation.x = -s * 1.05 * k;
    f.legR.rotation.x = s * 1.05 * k;
    f.body.rotation.x = 0.16 * k;
    f.body.position.y = Math.abs(Math.cos(phase)) * 0.12 * k;
  };

  stage.mount(el, (scene) => {
    scene.background = new T.Color(theme.sky);
    scene.fog = new T.Fog(theme.fog, 34, 95);
    const flach = (w, l, farbe, x, z, y = 0) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, l), new T.MeshLambertMaterial({ color: farbe }));
      m.eigen = m.receiveShadow = true;
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    };
    const mitte = -METER / 2 - 3;
    flach(160, 220, theme.top, 0, mitte, -0.03);
    flach(BAHN * 9 + 0.5, METER + 34, '#d9603f', 0, mitte, 0);
    for (let i = 0; i <= 9; i++) flach(0.07, METER + 34, '#ffffff', (i - 4.5) * BAHN, mitte, 0.01);
    for (let m = 0; m <= METER; m += 10) flach(BAHN * 9, m % METER ? 0.08 : 0.3, m % METER ? '#ffd9c9' : '#ffffff', 0, -m - 0.3, 0.012);
    // Schachbrett auf der Ziellinie und ein Tor darüber
    for (let i = 0; i < 36; i++) for (const k of [0, 1]) if ((i + k) % 2) flach(BAHN / 4, BAHN / 4, '#22252f', (i - 17.5) * (BAHN / 4), -METER - 0.6 - k * (BAHN / 4), 0.014);
    const tor = BAHN * 4.5 + 0.7;
    scene.add(box(0.5, 5, 0.5, '#3b82ff', -tor, 2.5, -METER - 0.6), box(0.5, 5, 0.5, '#3b82ff', tor, 2.5, -METER - 0.6));
    for (let i = 0; i < 12; i++) scene.add(box((tor * 2 + 0.5) / 12, 0.9, 0.5, i % 2 ? '#ffffff' : '#22252f', -tor - 0.25 + ((i + 0.5) * (tor * 2 + 0.5)) / 12, 5.2, -METER - 0.6, 0.02));
    // Zuschauer: bunte Klötze auf zwei Tribünen, alle in einem Rutsch gezeichnet
    const klotz = new T.InstancedMesh(new T.BoxGeometry(0.62, 0.9, 0.5), new T.MeshLambertMaterial(), 440), kopf = new T.InstancedMesh(new T.BoxGeometry(0.46, 0.46, 0.46), new T.MeshLambertMaterial(), 440), o = new T.Object3D(), f = new T.Color();
    for (let i = 0; i < 440; i++) {
      const seite = i % 2 ? 1 : -1, reihe = Math.floor(i / 2) % 4, stelle = Math.floor(i / 8);
      o.position.set(seite * (9 + reihe * 1.3), 1.2 + reihe * 0.8, 6 - stelle * 2.1 - reihe * 0.5);
      o.updateMatrix();
      klotz.setMatrixAt(i, o.matrix);
      klotz.setColorAt(i, f.set(COLORS[wahl(COLORS)]));
      o.position.y += 0.7;
      o.updateMatrix();
      kopf.setMatrixAt(i, o.matrix);
      kopf.setColorAt(i, f.set(SKINS[wahl(SKINS)]));
    }
    klotz.eigen = kopf.eigen = true;
    klotz.frustumCulled = kopf.frustumCulled = false;
    scene.add(klotz, kopf);
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) scene.add(box(1.3, 0.8 + r * 0.8, 122, r % 2 ? theme.side : theme.accent, s * (9 + r * 1.3), (0.8 + r * 0.8) / 2, mitte, 0.02));

    const bahnen = [0, 1, 2, 3, 5, 6, 7, 8];
    rng.shuffle([...ZEITEN]).forEach((zeit, i) => {
      const g = makeAvatar({ skin: wahl(SKINS), shirt: wahl(COLORS), pants: wahl(HOSENFARBEN), haircolor: wahl(HAARE), hair: rng.pick(['kurz', 'seite', 'stachel', 'locken', 'bob', 'zopf', 'zoepfe', 'dutt']), outfit: rng.pick(['none', 'streifen', 'trikot']), hose: rng.pick(['none', 'kurz']), pet: 'none' });
      g.traverse((m) => (m.castShadow = false)); // acht Gegner sollen auch ältere Tablets nicht bremsen
      g.position.set((bahnen[i] - 4) * BAHN, 0, 0);
      g.rotation.y = Math.PI;
      scene.add(g);
      gegner.push({ g, zeit: zeit + (rng.next() - 0.5) * 0.5, d: 0, ph: rng.next() * 6, ziel: 0 });
    });
    av = makeAvatar({ ...look, pet: 'none', hand: 'none', shield: 'none' });
    av.rotation.y = Math.PI;
    scene.add(av);
    stage.figur = av;
    stage.tick = tick;
    tick(0, 0);
  });

  function tick(t, dt) {
    if (running) t0 += dt;
    if (running || fertig) {
      v = bremse(v, fertig ? dt * 5 : dt);
      d = Math.min(METER + 7, d + v * dt);
      takt += v * dt * 1.55;
    }
    let vorn = 0;
    for (const o of gegner) {
      const alt = o.d;
      if (t0 > 0 && !o.ziel) {
        o.d = strecke(t0, o.zeit);
        if (o.d >= METER) o.ziel = t0;
      } else if (o.ziel) o.d = Math.min(METER + 3 + (o.ph % 3), o.d + dt * 5);
      if (fertig && !running) t0 += dt / gegner.length; // nach dem eigenen Zieleinlauf laufen die anderen weiter
      if (o.d > d || (o.ziel && !fertig)) vorn++;
      o.g.position.z = -o.d;
      rennt(o.g, o.d * 1.55 + o.ph, dt ? (o.d - alt) / dt : 0, t + o.ph);
    }
    if (running) {
      platz = vorn + 1;
      onStand?.({ zeit: t0, weit: Math.min(1, d / METER), platz });
      if (d >= METER || t0 > SCHLUSS) imZiel();
    }
    av.position.set(0, 0, -d);
    if (cheer) pose(av, t, { cheer }), (av.body.rotation.x = 0), (av.body.position.y = 0);
    else rennt(av, takt, v, t);
    if (running && v > 7.4 && (wind += dt) > 0.05) {
      wind = 0;
      const [x, y] = stage.ort((Math.random() - 0.5) * 1.4, Math.random() * 2.4, -d + 0.6);
      fx.spritz(x, y, { n: 1, art: 'licht', farben: ['#ffffff', '#ffe48a'], kraft: 160, r: 11, zug: 0, dauer: 0.4, winkel: Math.PI / 2, breite: 0.8 });
    }
    const hoch = stage.cam.aspect < 1;
    const w = 38 + Math.max(0, v - 6) * 1.6;
    if (Math.abs(w - stage.cam.fov) > 0.05) (stage.cam.fov += (w - stage.cam.fov) * (1 - Math.exp(-dt * 3))), stage.cam.updateProjectionMatrix();
    const zx = hoch ? 1.6 : 3.4, zz = -d + (hoch ? 10.5 : 7.6);
    stage.cam.position.set(zx, hoch ? 5.6 : 4.4, zz);
    stage.cam.lookAt(0, 1.1, -d - 4.5);
    stage.sunAt(V(0, 0, -d));
  }

  function imZiel() {
    running = false;
    fertig = true;
    platz = 1 + gegner.filter((o) => o.ziel || o.d >= METER).length;
    if (d < METER) platz = 9;
    const scene = stage.scene, zeit = t0;
    av.setMood(platz <= 3 ? 'happy' : 'calm');
    stage.beben(0.2);
    if (platz <= 3) konfetti(V(0, 2.4, -d - 1), 44);
    onZiel?.({ platz, zeit, geschafft: d >= METER, muenzen: LOHN[platz - 1], ort: stage.ort(0, 2, -d) });
    stage.tween(1.1, () => {}).then(() => {
      if (stage.scene !== scene) return;
      cheer = 1;
      const von = av.rotation.y;
      stage.tween(0.5, (k) => (av.rotation.y = von + (0.4 - von) * k));
      stage.tween(1.2, () => {}).then(() => stage.scene === scene && onEnd?.({ platz, zeit }));
    });
  }

  return {
    go: () => (running = true),
    schritt(x, y) {
      // Mit zwei Fingern abwechselnd trommeln ist erlaubt, ganz gleichzeitige Berührungen zählen nur einmal.
      if (!running || t0 - letzter < 0.045) return false;
      letzter = t0;
      v = schwung(v);
      onSchritt?.({ v, ort: x === undefined ? stage.ort(0, 0.2, -d) : [x, y] });
      return true;
    },
    // Für die Prüfung im Browser
    peek: () => ({ running, fertig, d, v, zeit: t0, platz }),
  };
}
