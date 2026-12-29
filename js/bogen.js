// Bogenschießen: ein Bonusspiel. Finger halten und ziehen heißt zielen, Loslassen heißt schießen.
import * as T from '../vendor/three.js';
import { stage, DECO, box, cyl, group, platform, pose } from './stage.js';
import { V, ease, kulisse, held, konfetti } from './scene-kit.js';
import { makeRng } from './rng.js';
import * as fx from './effekte.js';

// Von innen nach außen: Radius, Punkte, Münzen
export const RINGE = [
  { r: 0.17, farbe: '#fff3b0', punkte: 100, muenzen: 25 },
  { r: 0.42, farbe: '#ffc533', punkte: 80, muenzen: 20 },
  { r: 0.72, farbe: '#ff4d4d', punkte: 60, muenzen: 15 },
  { r: 1.02, farbe: '#3b9bff', punkte: 40, muenzen: 11 },
  { r: 1.32, farbe: '#2b3045', punkte: 20, muenzen: 7 },
  { r: 1.6, farbe: '#ffffff', punkte: 10, muenzen: 4 },
];
export const PFEILE = 8;
export const ringBei = (abstand) => RINGE.findIndex((x) => abstand <= x.r);
export const zittern = (t) => 0.1 + 0.42 * Math.exp(-t * 2.4) + Math.max(0, t - 3.5) * 0.09; // erst ruhig halten, aber nicht zu lange
const WEIT = -12, HOCH = 2.1;

function pfeil(gold) {
  const f = gold ? '#ffd84a' : '#ff4d4d', g = group(cyl(0.035, 0.035, 1.2, gold ? '#ffc533' : '#c98a5a', 0, -0.6, 0, 8, gold ? 0.3 : 0), cyl(0, 0.08, 0.2, '#dfe5ee', 0, 0.06, 0, 8));
  g.add(box(0.24, 0.26, 0.03, f, 0, -1.06, 0, 0.01), box(0.03, 0.26, 0.24, f, 0, -1.06, 0, 0.01));
  return g; // die Spitze zeigt nach oben und liegt im Nullpunkt
}

export function startBogen(el, look, themeId, { seed = Date.now(), onSpann, onSchuss, onTreffer, onPfeil, onEnd } = {}) {
  const rng = makeRng(seed);
  let av, bogen, sehne, liegt, scheibe, visier, nr = 0, running = false, halten = 0, finger = null, zug = 0, cheer = 0, warten = 0, fliegt = false, zoom = 0;
  const ziel = { x: 0, y: 0 }, punkt = { x: 0, y: 0 };

  // Jeder Schuss beginnt an einer anderen Stelle neben der Mitte.
  function neuerPfeil() {
    const w = rng.next() * Math.PI * 2, r = 1.2 + rng.next() * 0.4;
    ziel.x = Math.cos(w) * r;
    ziel.y = HOCH + Math.sin(w) * r * 0.8;
    if (liegt) av.armL.remove(liegt);
    liegt = pfeil(nr === PFEILE - 1);
    liegt.rotation.x = Math.PI;
    av.armL.add(liegt);
    onPfeil?.({ nr, rest: PFEILE - nr, gold: nr === PFEILE - 1, bewegt: nr === 3 });
  }

  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId), vorn = platform(theme, true), hinten = platform(theme, true);
    vorn.scale.set(1.5, 1, 1.2);
    hinten.scale.set(1.9, 1, 1.1);
    hinten.position.z = WEIT - 0.6;
    scene.add(vorn, hinten, box(2.2, 0.2, 9, theme.side, 0, -0.35, WEIT / 2, 0.06));
    for (const s of [-1, 1]) {
      const d = DECO[theme.deco[s < 0 ? 0 : 1]]();
      d.position.set(s * 3.5, 0, WEIT - 1.6);
      d.scale.setScalar(0.8);
      scene.add(d);
    }
    scheibe = group();
    // Große Ringe liegen hinten, kleine ragen etwas heraus.
    RINGE.forEach((x, i) => {
      const m = cyl(x.r, x.r, 0.14, x.farbe, 0, 0, (RINGE.length - i) * 0.025, 36, i < 2 ? 0.25 : 0);
      m.rotation.x = Math.PI / 2;
      scheibe.add(m);
    });
    const rand = cyl(1.74, 1.74, 0.16, '#c98a5a', 0, 0, -0.03, 36);
    rand.rotation.x = Math.PI / 2;
    scheibe.add(rand, box(0.18, HOCH + 1.2, 0.16, '#8a5a34', -1, -0.8, -0.24), box(0.18, HOCH + 1.2, 0.16, '#8a5a34', 1, -0.8, -0.24));
    scheibe.position.set(0, HOCH, WEIT);
    scene.add(scheibe);

    av = held(scene, { ...look, hand: 'none', shield: 'none' }, -1.15, 0.08, 0.2, Math.PI - 0.12);
    bogen = group();
    for (let i = -5; i <= 5; i++) {
      const a = i / 5, m = box(0.1, 0.12, 0.24, i === 0 ? '#4a5063' : '#a9713f', 0, -1 + a * a * 0.34, a * 0.95, 0.03);
      m.rotation.x = a * 0.65;
      bogen.add(m);
    }
    // Die Sehne sind zwei dünne Fäden von den Enden zur Pfeilkerbe.
    sehne = [-1, 1].map((seite) => {
      const m = new T.Mesh(new T.BoxGeometry(0.025, 0.025, 1), new T.MeshBasicMaterial({ color: '#ffffff' }));
      m.eigen = true;
      m.seite = seite;
      bogen.add(m);
      return m;
    });
    av.armL.add(bogen);

    const strich = new T.MeshBasicMaterial({ color: '#7dffb8', depthTest: false, transparent: true, fog: false });
    const reif = new T.Mesh(new T.TorusGeometry(0.34, 0.035, 8, 32), strich), kern = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.01, 16), strich);
    kern.rotation.x = Math.PI / 2;
    reif.eigen = kern.eigen = true;
    visier = group(reif, kern);
    for (const w of [0, 1, 2, 3]) {
      const m = new T.Mesh(new T.PlaneGeometry(0.26, 0.04), strich), a = (w * Math.PI) / 2;
      m.eigen = true;
      m.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
      m.rotation.z = a;
      visier.add(m);
    }
    visier.traverse((o) => (o.renderOrder = 5));
    scene.add(visier);
    stage.tick = tick;
    neuerPfeil();
    tick(0, 0);
  });

  function tick(t, dt) {
    warten -= dt;
    if (finger) halten += dt;
    zug += ((finger ? 1 : 0) - zug) * (1 - Math.exp(-dt * (finger ? 6 : 22)));
    zoom += ((finger ? 1 : 0) - zoom) * (1 - Math.exp(-dt * 4));
    // Ab dem vierten Pfeil wandert die Scheibe, ab dem siebten schneller und auch auf und ab.
    const platz = Math.max(0.4, Math.min(1.7, Math.abs(WEIT - 5) * Math.tan(0.33) * stage.cam.aspect - 1.9)), stufe = nr < 3 ? 0 : nr < 6 ? 1 : 2;
    const sx = stufe ? Math.sin(t * (stufe === 1 ? 0.9 : 1.35)) * platz : 0, sy = HOCH + (stufe === 2 ? Math.sin(t * 1.9) * 0.35 : 0);
    const weich = 1 - Math.exp(-dt * 5);
    if (!fliegt) scheibe.position.x += (sx - scheibe.position.x) * weich, scheibe.position.y += (sy - scheibe.position.y) * weich;
    const z = zittern(halten);
    punkt.x = ziel.x + Math.sin(t * 2.3) * z + Math.sin(t * 5.1) * z * 0.3;
    punkt.y = ziel.y + Math.cos(t * 1.9) * z * 0.9 + Math.sin(t * 4.3) * z * 0.3;
    visier.visible = running && !fliegt && !!finger;
    visier.position.set(punkt.x, punkt.y, WEIT + 0.35);
    visier.children[0].scale.setScalar(0.8 + z * 1.6);

    pose(av, t, { cheer });
    if (!cheer) {
      const hoch = Math.max(zug, 0.35);
      av.armL.rotation.set(-1.52 * hoch - (punkt.y - HOCH) * 0.05 * zug, 0, 0.18 * zug);
      av.armR.rotation.set(-1.45 * hoch, 0, -0.55 * zug);
      av.body.rotation.y = -0.18 * zug;
    }
    const nock = -0.66 + zug * 0.5;
    for (const m of sehne) {
      const dy = nock + 0.66, dz = 0.95;
      m.position.set(0, (nock - 0.66) / 2, (m.seite * dz) / 2);
      m.scale.z = Math.hypot(dy, dz);
      m.rotation.x = m.seite * Math.atan2(dy, dz);
    }
    if (liegt) liegt.position.set(0, nock - 1.2, 0);

    const breit = Math.min(1.5, stage.cam.aspect);
    stage.cam.fov = 38 - zoom * 5;
    stage.cam.updateProjectionMatrix();
    stage.cam.position.set(breit < 0.8 ? -0.1 : 0.5, 3, 5.4);
    stage.cam.lookAt(0, 1.75, WEIT);
    stage.sunAt(V(0, 0, WEIT / 2));
  }

  function ende() {
    running = false;
    cheer = 1;
    av.setMood('happy');
    const von = av.rotation.y;
    stage.tween(0.5, (k) => (av.rotation.y = von + (0.3 - von) * ease(k)));
    onEnd?.();
  }

  function schiessen() {
    const gold = nr === PFEILE - 1, dx = punkt.x - scheibe.position.x, dy = punkt.y - scheibe.position.y, i = ringBei(Math.hypot(dx, dy));
    const fl = pfeil(gold), von = V(-0.6, 1.6, -1.2), scene = stage.scene;
    fliegt = true;
    av.armL.remove(liegt);
    liegt = null;
    scene.add(fl);
    onSchuss?.();
    const dorthin = () => (i < 0 ? V(punkt.x * 1.05, punkt.y, WEIT - 7) : V(scheibe.position.x + dx, scheibe.position.y + dy, WEIT + 0.18));
    const ende0 = dorthin(), oben = V(0, 1, 0), alt = von.clone();
    stage.tween(0.36, (k) => {
      fl.position.lerpVectors(von, ende0, k).y += Math.sin(k * Math.PI) * 0.35;
      const r = fl.position.clone().sub(alt);
      if (r.lengthSq() > 1e-6) fl.quaternion.setFromUnitVectors(oben, r.normalize());
      alt.copy(fl.position);
      const [x, y] = stage.ort(fl.position.x, fl.position.y, fl.position.z);
      if (k > 0.15 && k < 0.95) fx.spritz(x, y, { n: 1, art: 'licht', farben: gold ? fx.GOLD : ['#ffffff'], kraft: 40, r: 10, zug: 0, dauer: 0.3 });
    }).then(() => {
      if (stage.scene !== scene) return;
      const ort = stage.ort(ende0.x, ende0.y, WEIT + 0.2), ring = RINGE[i];
      if (ring) {
        // Der Pfeil bleibt in der Scheibe stecken und wandert mit.
        scheibe.attach(fl);
        stage.beben(i < 2 ? 0.14 : 0.06);
        if (i < 2) konfetti(V(ende0.x, ende0.y, WEIT + 0.6), i ? 14 : 34);
        stage.tween(0.4, (k) => (scheibe.rotation.x = Math.sin(k * Math.PI * 4) * (1 - k) * 0.08));
      } else stage.scene.remove(fl);
      av.setMood(i < 0 ? 'oops' : 'happy');
      onTreffer?.({ ring: i, punkte: (ring?.punkte ?? 0) * (gold ? 2 : 1), muenzen: (ring?.muenzen ?? 0) * (gold ? 2 : 1), gold, ort });
      stage.tween(0.85, () => {}).then(() => {
        if (stage.scene !== scene) return;
        fliegt = false;
        halten = 0;
        nr++;
        if (nr >= PFEILE) return ende();
        av.setMood('calm');
        neuerPfeil();
        warten = 0.1;
      });
    });
  }

  return {
    go: () => (running = true),
    spann(x, y) {
      if (!running || fliegt || warten > 0 || finger) return false;
      finger = [x, y];
      halten = 0;
      onSpann?.();
      return true;
    },
    // Das Visier folgt dem Finger, bleibt aber dort, wo es war. So verdeckt der Finger nie das Ziel.
    zieh(x, y) {
      if (!finger) return;
      const [ax] = stage.ort(0, HOCH, WEIT), [bx] = stage.ort(1, HOCH, WEIT), meter = 1.15 / Math.max(1, bx - ax);
      ziel.x = Math.max(-4, Math.min(4, ziel.x + (x - finger[0]) * meter));
      ziel.y = Math.max(0, Math.min(5, ziel.y - (y - finger[1]) * meter));
      finger = [x, y];
    },
    schub: (dx, dy) => { if (running && !fliegt) (ziel.x += dx * 0.16), (ziel.y += dy * 0.16); }, // Pfeiltasten
    lass() {
      if (!finger) return false;
      finger = null;
      if (halten < 0.18) return false; // nur angetippt
      schiessen();
      return true;
    },
    abbruch: () => (finger = null),
    // Für die Prüfung im Browser
    peek: () => ({ running, nr, fliegt, halten, punkt: stage.ort(punkt.x, punkt.y, WEIT + 0.2), mitte: stage.ort(scheibe.position.x, scheibe.position.y, WEIT + 0.2), bereit: running && !fliegt && warten <= 0 }),
  };
}
