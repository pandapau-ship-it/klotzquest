// Die Spielfigur und alles, was sie tragen kann. Die Liste mit Namen und Preisen steht in js/items.js.
// Maße: Der Kopf ist ein Würfel von 0,8 (y 0 bis 0,8, vorne z 0,4), der Bauch reicht von y 0,7 bis 1,54.
import * as T from '../vendor/three.js';
import { box, cyl, group } from './stage.js';
import { DRUCK, druckBild } from './druck.js';
import { SKINS, COLORS, HOSENFARBEN, HAARE } from './items.js';

const REGENBOGEN = ['#ff4d4d', '#ff8a2b', '#ffd84a', '#2fc46b', '#3b9bff', '#8d6bff'];

/* ---------- kleine Helfer ---------- */

const dreh = (m, x = 0, y = 0, z = 0) => (m.rotation.set(x, y, z), m);
const an = (m, x, y, z) => (m.position.set(x, y, z), m);
const beide = (fn) => [fn(1), fn(-1)];
const glasMats = new Map();
// Durchsichtiges, zum Beispiel ein Helm oder eine Seifenblase
function glas(mesh, farbe, deckt = 0.35) {
  const key = farbe + deckt;
  if (!glasMats.has(key)) glasMats.set(key, new T.MeshLambertMaterial({ color: farbe, transparent: true, opacity: deckt, depthWrite: false }));
  mesh.material = glasMats.get(key);
  mesh.castShadow = false;
  return mesh;
}
const scheibe = (r, dick, farbe, x, y, z, glow = 0) => dreh(cyl(r, r, dick, farbe, x, y, z, 20, glow), Math.PI / 2);
const sterne = new Map();
// Fünf Zacken: ein flacher Zylinder mit zehn Ecken, von denen jede zweite nach innen rückt
function stern(s, farbe, glow = 0) {
  if (!sterne.has(s)) {
    const g = new T.CylinderGeometry(s * 0.56, s * 0.56, s * 0.24, 10).toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.round((Math.atan2(x, z) / Math.PI) * 5) % 2 === 0) p.setX(i, x * 0.5), p.setZ(i, z * 0.5);
    }
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    sterne.set(s, g);
  }
  const m = box(0.1, 0.1, 0.1, farbe, 0, 0, 0, 0.01, glow);
  m.geometry = sterne.get(s);
  return m;
}
const flocke = (s, farbe, glow = 0) => group(...[0, 1, 2].map((i) => dreh(box(s, s * 0.34, s * 0.22, farbe, 0, 0, 0, 0.01, glow), 0, 0, (i * Math.PI) / 3)));
const herz = (s, farbe, glow = 0) => group(dreh(box(s * 0.62, s * 0.62, s * 0.22, farbe, 0, -s * 0.06, 0, 0.01, glow), 0, 0, Math.PI / 4), scheibe(s * 0.31, s * 0.22, farbe, s * 0.22, s * 0.16, 0, glow), scheibe(s * 0.31, s * 0.22, farbe, -s * 0.22, s * 0.16, 0, glow));
const blume = (s, farbe) => group(...[0, 1, 2, 3, 4].map((i) => scheibe(s * 0.3, s * 0.2, farbe, Math.cos(i * 1.257) * s * 0.34, Math.sin(i * 1.257) * s * 0.34, 0)), scheibe(s * 0.24, s * 0.3, '#ffd84a', 0, 0, 0));

/* ---------- Gesicht ---------- */

const faces = {};
function faceMat(mood, art = 'none') {
  const key = mood + art;
  if (faces[key]) return faces[key];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const kreis = (x, y, r, farbe) => (g.beginPath(), g.arc(x, y, r, 0, 7), (g.fillStyle = farbe), g.fill());
  const linie = (...p) => (g.beginPath(), p.forEach(([x, y]) => g.lineTo(x, y)), g.stroke());
  g.lineCap = g.lineJoin = 'round';
  if (art === 'robo') g.fillStyle = '#20222b', g.beginPath(), g.roundRect(14, 26, 100, 78, 14), g.fill();
  if (art === 'backen') for (const x of [22, 106]) kreis(x, 74, 11, '#ff8fb8b0');
  if (art === 'sprossen') for (const [x, y] of [[20, 70], [30, 76], [21, 81], [108, 70], [98, 76], [107, 81], [64, 66]]) kreis(x, y, 2.6, '#a65a2ecc');
  const tinte = art === 'robo' ? '#5cf2ff' : '#20222b';
  g.fillStyle = g.strokeStyle = tinte;
  g.lineWidth = 7;
  for (const x of [40, 88]) {
    const aussen = x === 40 ? -1 : 1;
    if (mood === 'happy' && art !== 'stern') g.beginPath(), g.arc(x, 56, 10, Math.PI, 0), g.stroke();
    else if (art === 'stern') {
      g.beginPath();
      for (let i = 0; i < 10; i++) g.lineTo(x + Math.sin((i * Math.PI) / 5) * (i % 2 ? 7 : 16), 50 - Math.cos((i * Math.PI) / 5) * (i % 2 ? 7 : 16));
      g.closePath(), (g.fillStyle = '#ffc533'), g.fill(), (g.lineWidth = 3), g.stroke(), (g.lineWidth = 7), (g.fillStyle = tinte);
    } else if (art === 'robo') g.fillRect(x - 9, 42, 18, 16);
    else {
      g.beginPath(), g.ellipse(x, 50, 8, 12, 0, 0, 7), g.fill();
      kreis(x + 3, 45, 3.5, '#fff');
      g.fillStyle = tinte;
    }
    g.lineWidth = 4;
    if (art === 'wimpern') for (const [a, b] of [[6, -14], [11, -8], [13, -1]]) linie([x + aussen * (a - 1), 50 + b * 0.75], [x + aussen * (a + 7), 50 + b * 1.25 - 3]);
    if (art === 'frech') linie([x - 11, x === 40 ? 29 : 24], [x + 11, x === 40 ? 34 : 29]);
    g.lineWidth = 7;
  }
  if (art === 'katze') {
    g.beginPath(), g.moveTo(58, 66), g.lineTo(70, 66), g.lineTo(64, 73), g.closePath(), (g.fillStyle = '#ff6fb5'), g.fill();
    g.lineWidth = 3;
    for (const s of [-1, 1]) for (const d of [-6, 3, 12]) linie([64 + s * 30, 74 + d * 0.5], [64 + s * 58, 72 + d]);
    g.fillStyle = tinte;
    g.lineWidth = 7;
  }
  g.beginPath();
  if (mood === 'happy') g.arc(64, 78, 20, 0, Math.PI), g.closePath(), g.fill();
  else if (mood === 'oops') g.arc(64, 92, 9, 0, 7), g.stroke();
  else if (art === 'frech') g.moveTo(48, 84), g.quadraticCurveTo(68, 96, 84, 78), g.stroke();
  else g.arc(64, 72, 20, 0.35, Math.PI - 0.35), g.stroke();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return (faces[key] = new T.MeshBasicMaterial({ map, transparent: true }));
}

/* ---------- Haare: `unten` bleibt immer, `oben` verschwindet unter geschlossenen Hüten ---------- */

const pony = (c, glow = 0) => box(0.86, 0.17, 0.12, c, 0, 0.72, 0.385, 0.05, glow);
// Haare rund um den Kopf, `tief` sagt, wie weit sie hinten und an den Seiten herunterreichen
const haube = (c, tief = 0.42, glow = 0) => [box(0.9, 0.18, 0.88, c, 0, 0.79, -0.01, 0.08, glow), box(0.9, tief, 0.16, c, 0, 0.8 - tief / 2, -0.38, 0.06, glow), ...beide((s) => box(0.12, tief * 0.8, 0.56, c, s * 0.4, 0.8 - tief * 0.4, -0.12, 0.05, glow))];
const HAAR = {
  kurz: (c) => ({ unten: [...haube(c), pony(c)] }),
  seite: (c) => ({ unten: [...haube(c), dreh(box(0.62, 0.2, 0.14, c, -0.14, 0.71, 0.39, 0.06), 0, 0, 0.16)], oben: [dreh(box(0.7, 0.16, 0.8, c, -0.06, 0.91, 0.02, 0.07), 0, 0, 0.1)] }),
  stachel: (c) => ({ unten: [...haube(c), pony(c)], oben: [-0.28, 0, 0.28].flatMap((x) => [-0.26, 0.02, 0.3].map((z) => dreh(cyl(0.01, 0.15, 0.36, c, x, 0.98, z, 4), z * 0.9, 0, -x * 0.9))) }),
  locken: (c) => ({ unten: [...haube(c, 0.5), ...[-0.32, -0.11, 0.11, 0.32].map((x, i) => box(0.24, 0.22, 0.2, c, x, 0.72 + (i % 2) * 0.03, 0.37, 0.09)), ...beide((s) => box(0.2, 0.26, 0.26, c, s * 0.43, 0.5, 0.05, 0.09))], oben: [-0.27, 0, 0.27].flatMap((x, i) => [-0.27, 0, 0.27].map((z, k) => box(0.32, 0.26, 0.32, c, x, 0.92 + ((i + k) % 2) * 0.05, z, 0.12))) }),
  bob: (c) => ({ unten: [...haube(c, 0.72), pony(c), ...beide((s) => box(0.14, 0.7, 0.3, c, s * 0.42, 0.45, 0.2, 0.06))] }),
  lang: (c) => ({ unten: [...haube(c, 0.8), dreh(box(0.36, 0.2, 0.12, c, -0.24, 0.72, 0.39, 0.05), 0, 0, 0.25), dreh(box(0.36, 0.2, 0.12, c, 0.24, 0.72, 0.39, 0.05), 0, 0, -0.25), box(0.84, 1.05, 0.16, c, 0, 0.12, -0.37, 0.07), ...beide((s) => box(0.15, 1, 0.22, c, s * 0.44, 0.3, 0.12, 0.06))] }),
  zopf: (c) => ({ unten: [...haube(c), pony(c), box(0.16, 0.16, 0.16, '#ff6fb5', 0, 0.68, -0.5, 0.05), dreh(box(0.3, 0.4, 0.26, c, 0, 0.5, -0.64, 0.1), 0.35), dreh(box(0.22, 0.5, 0.2, c, 0, 0.12, -0.7, 0.08), 0.05)] }),
  zoepfe: (c) => ({ unten: [...haube(c), pony(c), ...beide((s) => group(box(0.14, 0.16, 0.16, '#ff4d6d', s * 0.5, 0.56, -0.08, 0.05), dreh(box(0.26, 0.38, 0.26, c, s * 0.62, 0.36, -0.08, 0.1), 0, 0, s * 0.3), dreh(box(0.2, 0.34, 0.2, c, s * 0.68, 0.06, -0.08, 0.08), 0, 0, s * 0.08)))] }),
  dutt: (c) => ({ unten: [...haube(c), pony(c)], oben: [box(0.42, 0.36, 0.42, c, 0, 1.04, -0.12, 0.16), box(0.34, 0.1, 0.34, '#ff6fb5', 0, 0.88, -0.12, 0.04)] }),
  flechten: (c) => ({ unten: [...haube(c), pony(c), ...beide((s) => group(...[0, 1, 2, 3].map((i) => box(0.2 - i * 0.02, 0.2, 0.2, c, s * 0.46, 0.34 - i * 0.18, 0.24, 0.08)), box(0.15, 0.08, 0.15, '#5cf2ff', s * 0.46, -0.32, 0.24, 0.03), box(0.12, 0.12, 0.12, c, s * 0.46, -0.41, 0.24, 0.04)))] }),
  iro: (c) => ({ unten: [box(0.24, 0.5, 0.14, c, 0, 0.6, -0.38, 0.05)], oben: [-0.32, -0.14, 0.04, 0.22, 0.38].map((z, i) => dreh(box(0.18, 0.42 + [0, 0.1, 0.16, 0.1, 0][i], 0.2, c, 0, 0.98, z, 0.05), z * 0.7)) }),
  rasta: (c) => ({ unten: [...haube(c, 0.5), pony(c), ...[-0.36, -0.18, 0, 0.18, 0.36].map((x, i) => box(0.13, 0.9 - (i % 2) * 0.12, 0.13, c, x, 0.08, -0.42, 0.05)), ...[-0.36, 0, 0.36].map((x, i) => box(0.15, 0.09, 0.15, REGENBOGEN[i * 2], x, -0.2, -0.42, 0.03)), ...beide((s) => box(0.12, 0.8, 0.13, c, s * 0.46, 0.3, 0.05, 0.05))] }),
  puffs: (c) => ({ unten: [...haube(c), pony(c)], oben: beide((s) => group(box(0.46, 0.44, 0.46, c, s * 0.42, 1, -0.05, 0.18), box(0.24, 0.1, 0.24, '#ffd84a', s * 0.33, 0.84, -0.05, 0.04))) }),
  riesig: (c) => ({ unten: [...haube(c, 0.6), ...beide((s) => box(0.36, 0.62, 0.72, c, s * 0.52, 0.52, -0.1, 0.16)), box(1.1, 0.7, 0.36, c, 0, 0.5, -0.5, 0.16), pony(c)], oben: [box(1.24, 0.5, 1.1, c, 0, 1, -0.08, 0.2), box(0.8, 0.3, 0.7, c, 0, 1.3, -0.08, 0.14)] }),
  regenbogen: () => ({ unten: [...haube('#ff4d4d', 0.5), ...REGENBOGEN.map((f, i) => box(0.15, 1.3, 0.16, f, -0.375 + i * 0.15, 0.1, -0.4, 0.05)), ...REGENBOGEN.map((f, i) => box(0.16, 0.17, 0.13, f, -0.36 + i * 0.144, 0.72, 0.385, 0.05)), ...beide((s) => box(0.14, 1, 0.22, s > 0 ? '#8d6bff' : '#ff4d4d', s * 0.44, 0.3, 0.1, 0.06))] }),
  kristall: () => ({ unten: [...haube('#8be9ff', 0.45, 0.25), pony('#8be9ff', 0.25)], oben: [[-0.3, 0.1, 0.4, 0.4], [0, 0.1, 0.7, 0], [0.3, 0.1, 0.45, -0.4], [-0.18, -0.25, 0.55, 0.25], [0.2, -0.25, 0.6, -0.25]].map(([x, z, h, w], i) => dreh(cyl(0.01, 0.17, h, i % 2 ? '#d6f8ff' : '#5cd4ff', x, 0.86 + h / 2, z, 5, 0.4), 0, 0, w)) }),
  flamme: () => ({ unten: [...haube('#ff5a1f', 0.45, 0.5), pony('#ff8a2b', 0.5)], oben: [[-0.28, 0.12, 0.42], [0, 0.18, 0.55], [0.28, 0.12, 0.44], [-0.16, -0.2, 0.62], [0.16, -0.2, 0.7]].map(([x, z, h], i) => cyl(0.01, 0.2, h, ['#ff8a2b', '#ffd84a', '#ff5a1f'][i % 3], x, 0.84 + h / 2, z, 6, 0.8)), wabert: true }),
};

/* ---------- Bart und Brille ---------- */

const BART = {
  schnurr: (c) => [box(0.17, 0.08, 0.06, c, 0.09, 0.355, 0.43, 0.03), box(0.17, 0.08, 0.06, c, -0.09, 0.355, 0.43, 0.03)],
  ziege: (c) => [box(0.26, 0.2, 0.1, c, 0, 0.06, 0.42, 0.04), box(0.14, 0.14, 0.09, c, 0, -0.08, 0.42, 0.04)],
  voll: (c) => [box(0.84, 0.22, 0.2, c, 0, 0.09, 0.36, 0.06), ...beide((s) => box(0.22, 0.2, 0.14, c, s * 0.28, 0.24, 0.37, 0.05)), ...beide((s) => box(0.16, 0.4, 0.16, c, s * 0.35, 0.24, 0.37, 0.05)), box(0.4, 0.08, 0.06, c, 0, 0.36, 0.43, 0.03)],
  zwirbel: (c) => beide((s) => group(box(0.2, 0.07, 0.06, c, s * 0.1, 0.35, 0.43, 0.03), dreh(box(0.16, 0.06, 0.06, c, s * 0.25, 0.4, 0.43, 0.03), 0, 0, s * 0.9))),
  nikolaus: () => [box(0.86, 0.3, 0.22, '#f7f8fb', 0, 0.05, 0.37, 0.08), ...beide((s) => box(0.24, 0.2, 0.18, '#f7f8fb', s * 0.28, 0.24, 0.37, 0.06)), box(0.6, 0.24, 0.2, '#f7f8fb', 0, -0.14, 0.38, 0.08), box(0.34, 0.2, 0.18, '#f7f8fb', 0, -0.3, 0.38, 0.07), ...beide((s) => box(0.16, 0.42, 0.18, '#f7f8fb', s * 0.35, 0.26, 0.37, 0.06)), box(0.44, 0.09, 0.08, '#f7f8fb', 0, 0.36, 0.43, 0.04)],
};
const buegel = (c) => beide((s) => box(0.04, 0.06, 0.5, c, s * 0.42, 0.49, 0.18, 0.01));
const rahmenBrille = (c, w = 0.27) => [...beide((s) => group(box(w, 0.05, 0.05, c, s * 0.17, 0.6, 0.44, 0.01), box(w, 0.05, 0.05, c, s * 0.17, 0.37, 0.44, 0.01), box(0.05, 0.28, 0.05, c, s * (0.17 + w / 2 - 0.02), 0.485, 0.44, 0.01), box(0.05, 0.28, 0.05, c, s * (0.17 - w / 2 + 0.02), 0.485, 0.44, 0.01))), ...buegel(c)];
const BRILLE = {
  rund: () => [...beide((s) => {
    const r = new T.Mesh(new T.TorusGeometry(0.13, 0.024, 6, 20), box(0.1, 0.1, 0.1, '#c98a2c').material);
    return an(r, s * 0.165, 0.48, 0.44);
  }), box(0.08, 0.03, 0.03, '#c98a2c', 0, 0.5, 0.44, 0.01), ...buegel('#c98a2c')],
  eckig: () => rahmenBrille('#20222b'),
  klappe: () => [box(0.27, 0.25, 0.05, '#20222b', -0.15, 0.48, 0.43, 0.04), dreh(box(0.86, 0.05, 0.03, '#20222b', 0, 0.6, 0.42, 0.01), 0, 0, 0.12), ...beide((s) => box(0.03, 0.05, 0.8, '#20222b', s * 0.415, 0.6 + s * 0.05, 0, 0.01))],
  sonne: () => [...beide((s) => box(0.3, 0.22, 0.06, '#14161c', s * 0.18, 0.48, 0.44, 0.05)), box(0.5, 0.06, 0.06, '#14161c', 0, 0.57, 0.44, 0.02), ...beide((s) => dreh(box(0.03, 0.12, 0.01, '#ffffff', s * 0.18 - 0.05, 0.49, 0.475, 0.004), 0, 0, -0.5)), ...buegel('#14161c')],
  herz: () => [...beide((s) => an(herz(0.31, '#ff4d88', 0.15), s * 0.18, 0.47, 0.44)), box(0.1, 0.04, 0.04, '#ff4d88', 0, 0.5, 0.44, 0.01), ...buegel('#ff4d88')],
  taucher: () => [box(0.76, 0.06, 0.1, '#ffc533', 0, 0.64, 0.44, 0.02), box(0.76, 0.06, 0.1, '#ffc533', 0, 0.33, 0.44, 0.02), ...beide((s) => box(0.06, 0.36, 0.1, '#ffc533', s * 0.36, 0.485, 0.44, 0.02)), glas(box(0.7, 0.3, 0.05, '#7fe3ff', 0, 0.485, 0.45, 0.02), '#7fe3ff', 0.45), ...beide((s) => box(0.04, 0.12, 0.82, '#20222b', s * 0.42, 0.49, 0, 0.01)), box(0.1, 0.9, 0.1, '#ff5f2b', 0.52, 0.72, 0.18, 0.04), box(0.12, 0.14, 0.12, '#ffffff', 0.52, 1.16, 0.18, 0.04), box(0.3, 0.08, 0.1, '#ff5f2b', 0.4, 0.26, 0.4, 0.03)],
  stern: () => [...beide((s) => an(stern(0.32, '#ffc533', 0.2), s * 0.18, 0.48, 0.44)), box(0.1, 0.04, 0.04, '#ffc533', 0, 0.48, 0.44, 0.01), ...buegel('#ffc533')],
  ski: () => [box(0.8, 0.36, 0.1, '#ffffff', 0, 0.49, 0.43, 0.06), box(0.7, 0.26, 0.06, '#ff7a2b', 0, 0.49, 0.47, 0.05, 0.2), dreh(box(0.06, 0.3, 0.01, '#ffe48a', -0.16, 0.49, 0.503, 0.004, 0.3), 0, 0, -0.4), ...beide((s) => box(0.04, 0.16, 0.84, '#3b82ff', s * 0.42, 0.49, 0, 0.01))],
  pixel: () => [box(0.86, 0.08, 0.06, '#14161c', 0, 0.58, 0.44, 0.005), ...beide((s) => group(box(0.3, 0.08, 0.06, '#14161c', s * 0.2, 0.5, 0.44, 0.005), box(0.22, 0.08, 0.06, '#14161c', s * 0.2, 0.42, 0.44, 0.005), box(0.06, 0.06, 0.01, '#ffffff', s * 0.2 - 0.06, 0.5, 0.475, 0.003), box(0.06, 0.06, 0.01, '#ffffff', s * 0.2, 0.44, 0.475, 0.003))), ...buegel('#14161c')],
  visier: () => [box(0.84, 0.2, 0.1, '#20222b', 0, 0.49, 0.42, 0.04), box(0.74, 0.09, 0.05, '#5cf2ff', 0, 0.49, 0.47, 0.02, 1), ...beide((s) => box(0.08, 0.22, 0.3, '#20222b', s * 0.42, 0.49, 0.22, 0.03))],
};

/* ---------- Hüte ---------- */

const OFFEN = new Set(['phones', 'crown', 'tiara', 'diamant', 'master', 'blumen', 'schleife', 'astro']); // hier bleiben die Haare oben sichtbar
const HAT = {
  cap: () => group(box(0.86, 0.24, 0.86, '#ff4d4d', 0, 0.1, 0, 0.1), box(0.7, 0.07, 0.4, '#d93636', 0, 0.02, 0.55, 0.03)),
  beanie: () => group(box(0.88, 0.36, 0.88, '#2fc46b', 0, 0.12, 0, 0.14), box(0.92, 0.14, 0.92, '#eef1f6', 0, -0.04, 0, 0.05), box(0.22, 0.22, 0.22, '#eef1f6', 0, 0.4, 0, 0.09)),
  phones: () => group(box(0.98, 0.09, 0.2, '#2b3045', 0, 0.1, 0, 0.04), box(0.14, 0.42, 0.36, '#3b82ff', 0.48, -0.32, 0, 0.06), box(0.14, 0.42, 0.36, '#3b82ff', -0.48, -0.32, 0, 0.06), box(0.08, 0.36, 0.16, '#2b3045', 0.47, -0.06, 0, 0.03), box(0.08, 0.36, 0.16, '#2b3045', -0.47, -0.06, 0, 0.03)),
  party: () => group(cyl(0, 0.36, 0.74, '#ff6fb5', 0, 0.36, 0, 20), cyl(0.27, 0.31, 0.1, '#ffd84a', 0, 0.16, 0, 20), box(0.18, 0.18, 0.18, '#5cf2ff', 0, 0.76, 0, 0.07)),
  viking: () => {
    const horn = (s) => {
      const h = cyl(0.02, 0.12, 0.5, '#f4ead2', s * 0.6, 0.28, 0, 12);
      h.rotation.z = -s * 0.55;
      return h;
    };
    return group(box(0.88, 0.34, 0.88, '#8b93a5', 0, 0.12, 0, 0.13), box(0.92, 0.12, 0.92, '#c98a2c', 0, -0.03, 0, 0.04), horn(1), horn(-1));
  },
  wizard: () => {
    const top = cyl(0, 0.38, 0.95, '#5b3fc0', 0, 0.48, 0, 20);
    top.rotation.z = -0.12;
    return group(cyl(0.66, 0.66, 0.07, '#46309a', 0, 0.02, 0, 24), top, box(0.13, 0.13, 0.04, '#ffd84a', 0, 0.36, 0.27, 0.02, 0.4), cyl(0.36, 0.39, 0.1, '#ffc533', 0, 0.1, 0, 20));
  },
  crown: () => {
    const g = group(box(0.84, 0.2, 0.84, '#ffc533', 0, 0.06, 0, 0.03, 0.15));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]]) g.add(box(0.16, 0.26, 0.16, '#ffc533', x * 0.34, 0.26, z * 0.34, 0.03, 0.15), box(0.1, 0.1, 0.1, '#ff4d6d', x * 0.34, 0.44, z * 0.34, 0.04, 0.2));
    return g;
  },
  schleife: () => group(...beide((s) => dreh(box(0.32, 0.26, 0.14, '#ff4d88', s * 0.2 + 0.2, 0.16, 0.2, 0.06), 0, 0, s * 0.3)), box(0.14, 0.16, 0.16, '#d92d68', 0.2, 0.15, 0.2, 0.05)),
  blumen: () => group(box(0.94, 0.08, 0.94, '#3fae4c', 0, -0.02, 0, 0.03), ...[[-0.3, 0.47, '#ff6fb5'], [0, 0.49, '#ffffff'], [0.3, 0.47, '#b79bff'], [-0.48, 0.12, '#ffd84a'], [0.48, 0.12, '#ff8a2b'], [-0.48, -0.28, '#5cc8ff'], [0.48, -0.28, '#ff6fb5']].map(([x, z, f]) => dreh(an(blume(0.26, f), x, 0, z), 0, Math.abs(x) > 0.4 ? Math.sign(x) * Math.PI / 2 : 0))),
  koch: () => group(cyl(0.42, 0.42, 0.34, '#ffffff', 0, 0.12, 0, 20), box(1, 0.36, 1, '#ffffff', 0, 0.44, 0, 0.18), box(0.6, 0.2, 0.6, '#f1f3f8', 0.06, 0.66, 0, 0.1)),
  winter: () => group(box(0.92, 0.2, 0.92, '#ffffff', 0, 0.02, 0, 0.08), box(0.8, 0.34, 0.8, '#e0353b', 0, 0.26, 0, 0.12), dreh(box(0.5, 0.36, 0.5, '#e0353b', 0.14, 0.52, 0, 0.12), 0, 0, -0.4), dreh(box(0.28, 0.4, 0.28, '#e0353b', 0.42, 0.58, 0, 0.1), 0, 0, -1.2), box(0.24, 0.24, 0.24, '#ffffff', 0.62, 0.46, 0, 0.1)),
  cowboy: () => group(box(1.5, 0.08, 1.1, '#9a6231', 0, 0.02, 0, 0.04), ...beide((s) => dreh(box(0.12, 0.3, 1, '#9a6231', s * 0.74, 0.14, 0, 0.05), 0, 0, -s * 0.35)), box(0.76, 0.4, 0.76, '#a9713f', 0, 0.24, 0, 0.12), box(0.8, 0.1, 0.8, '#5a3517', 0, 0.12, 0, 0.03), box(0.5, 0.1, 0.24, '#8a5a34', 0, 0.44, 0, 0.05)),
  propeller: (bewegt) => {
    const p = group(box(0.9, 0.05, 0.16, '#ffd84a', 0, 0, 0, 0.02), cyl(0.07, 0.07, 0.1, '#ff4d4d'));
    p.position.y = 0.5;
    bewegt.push((t) => (p.rotation.y = t * 9));
    return group(...['#ff4d4d', '#3b82ff', '#2fc46b', '#ffd84a'].map((f, i) => box(0.44, 0.26, 0.44, f, i % 2 ? 0.215 : -0.215, 0.1, i > 1 ? 0.215 : -0.215, 0.07)), box(0.7, 0.06, 0.36, '#3b82ff', 0, 0, 0.56, 0.03), cyl(0.03, 0.03, 0.26, '#eef1f6', 0, 0.35, 0), p);
  },
  zylinder: () => group(cyl(0.68, 0.68, 0.07, '#20222b', 0, 0.02, 0, 24), cyl(0.42, 0.4, 0.72, '#20222b', 0, 0.4, 0, 24), cyl(0.425, 0.42, 0.14, '#e0353b', 0, 0.14, 0, 24)),
  pirat: () => group(box(0.88, 0.28, 0.88, '#20222b', 0, 0.12, 0, 0.12), dreh(box(1.3, 0.42, 0.1, '#20222b', 0, 0.26, 0.46, 0.05), -0.15), dreh(box(1.3, 0.4, 0.1, '#20222b', 0, 0.24, -0.46, 0.05), 0.15), dreh(box(1.32, 0.06, 0.11, '#ffc533', 0, 0.46, 0.43, 0.02), -0.15), box(0.24, 0.2, 0.04, '#ffffff', 0, 0.3, 0.52, 0.05), box(0.14, 0.08, 0.04, '#ffffff', 0, 0.18, 0.54, 0.02), ...beide((s) => box(0.06, 0.06, 0.02, '#20222b', s * 0.06, 0.31, 0.545, 0.01))),
  tiara: () => group(box(0.9, 0.08, 0.1, '#eef4ff', 0, 0.02, 0.4, 0.02, 0.2), ...beide((s) => box(0.08, 0.08, 0.6, '#eef4ff', s * 0.42, 0.02, 0.12, 0.02, 0.2)), ...[[-0.3, 0.14], [-0.15, 0.22], [0, 0.32], [0.15, 0.22], [0.3, 0.14]].map(([x, h]) => box(0.08, h, 0.08, '#eef4ff', x, 0.04 + h / 2, 0.4, 0.02, 0.2)), dreh(box(0.13, 0.13, 0.08, '#ff6fb5', 0, 0.36, 0.42, 0.02, 0.5), 0, 0, Math.PI / 4), ...beide((s) => box(0.07, 0.07, 0.05, '#5cf2ff', s * 0.15, 0.24, 0.44, 0.02, 0.5))),
  ritter: () => group(box(0.96, 0.62, 0.96, '#aeb7c9', 0, -0.08, -0.02, 0.12), box(0.98, 0.1, 0.4, '#8b93a5', 0, -0.12, 0.32, 0.03), box(0.12, 0.1, 0.98, '#dfe5f0', 0, 0.26, 0, 0.04), ...[0.1, -0.12, -0.34, -0.54].map((z, i) => dreh(box(0.16, 0.4 - i * 0.05, 0.24, '#e0353b', 0, 0.44 - i * 0.09, z, 0.07), -0.3 * i))),
  astro: () => group(glas(box(1.16, 1.1, 1.16, '#bfe9ff', 0, -0.36, 0, 0.3), '#bfe9ff', 0.28), box(1.1, 0.14, 1.1, '#eef1f6', 0, -0.84, 0, 0.06), ...beide((s) => scheibe(0.16, 0.1, '#ff7a2b', s * 0.58, -0.36, 0)).map((m) => dreh(m, 0, 0, Math.PI / 2)), box(0.04, 0.34, 0.04, '#aeb7c9', 0.4, 0.3, -0.3, 0.01), box(0.12, 0.12, 0.12, '#ff4d4d', 0.4, 0.5, -0.3, 0.05, 0.7)),
  diamant: (bewegt) => {
    const steine = [];
    const g = group(box(0.86, 0.22, 0.86, '#bff4ff', 0, 0.07, 0, 0.03, 0.35), box(0.9, 0.07, 0.9, '#ffffff', 0, -0.02, 0, 0.02, 0.3));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const st = dreh(box(0.17, 0.17, 0.17, x && z ? '#5cf2ff' : '#ff9ed2', x * 0.35, 0.52, z * 0.35, 0.02, 0.6), 0.6, 0.6, 0.6);
      steine.push(st);
      g.add(cyl(0.02, 0.1, 0.28, '#d6f8ff', x * 0.35, 0.3, z * 0.35, 6, 0.4), st);
    }
    bewegt.push((t) => steine.forEach((s, i) => ((s.rotation.y = t * 1.6 + i), (s.position.y = 0.52 + Math.sin(t * 3 + i * 0.8) * 0.03))));
    return g;
  },
};

HAT.master = (bewegt) => {
  const st = an(stern(0.46, '#fff6cf', 0.8), 0, 0.82, 0.1);
  bewegt.push((t) => ((st.rotation.y = t * 1.8), (st.position.y = 0.82 + Math.sin(t * 2.6) * 0.05)));
  return group(box(0.94, 0.26, 0.94, '#ffc533', 0, 0.06, 0, 0.04, 0.35), box(0.98, 0.09, 0.98, '#7a3ff0', 0, -0.03, 0, 0.03, 0.2), ...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].flatMap(([x, z]) => [cyl(0.02, 0.13, x && z ? 0.42 : 0.3, '#ffd84a', x * 0.38, x && z ? 0.38 : 0.32, z * 0.38, 6, 0.4), box(0.11, 0.11, 0.11, x && z ? '#ff4d88' : '#5cf2ff', x * 0.38, x && z ? 0.62 : 0.5, z * 0.38, 0.04, 0.8)]), ...[-0.28, 0, 0.28].map((x, i) => dreh(box(0.13, 0.13, 0.06, ['#5cf2ff', '#ff4d88', '#5cf2ff'][i], x, 0.08, 0.48, 0.02, 0.7), 0, 0, Math.PI / 4)), st);
};

/* ---------- Ohren und Hörner ---------- */

const OHR = {
  baer: () => beide((s) => group(scheibe(0.19, 0.12, '#8a5a34', s * 0.32, 0.9, 0), scheibe(0.1, 0.14, '#e0b48a', s * 0.32, 0.9, 0.01))),
  katze: () => beide((s) => group(cyl(0.01, 0.22, 0.34, '#ff9b3d', s * 0.27, 0.95, 0, 4), cyl(0.01, 0.12, 0.2, '#ffb7cf', s * 0.27, 0.9, 0.08, 4))),
  hase: () => beide((s) => dreh(group(box(0.2, 0.72, 0.12, '#ffffff', 0, 0.34, 0, 0.09), box(0.1, 0.5, 0.05, '#ffb7cf', 0, 0.34, 0.05, 0.04)), 0, 0, -s * 0.16)).map((m, i) => an(m, i ? -0.22 : 0.22, 0.78, 0)),
  elf: (haut) => beide((s) => dreh(cyl(0.01, 0.13, 0.44, haut, s * 0.56, 0.52, 0, 4), 0, 0, -s * 1.15)),
  fuchs: () => beide((s) => group(cyl(0.01, 0.24, 0.42, '#f0742b', s * 0.28, 0.98, 0, 4), cyl(0.01, 0.09, 0.16, '#ffffff', s * 0.28, 1.12, 0.03, 4))),
  hoerner: () => beide((s) => group(dreh(cyl(0.08, 0.12, 0.24, '#e0353b', s * 0.28, 0.88, 0.1, 10), 0, 0, -s * 0.4), dreh(cyl(0.01, 0.08, 0.24, '#ff5f57', s * 0.36, 1.06, 0.1, 10), 0, 0, s * 0.1))),
  einhorn: () => {
    const horn = group(...REGENBOGEN.slice(0, 5).map((f, i) => cyl(0.115 - i * 0.024, 0.13 - i * 0.024, 0.13, f, 0, i * 0.125, 0, 12, 0.3)));
    return [dreh(an(horn, 0, 0.86, 0.26), 0.35), ...beide((s) => cyl(0.01, 0.13, 0.26, '#ffffff', s * 0.32, 0.92, 0, 4))];
  },
  antenne: (haut, bewegt) => beide((s) => {
    const a = group(box(0.05, 0.42, 0.05, '#4fd06b', 0, 0.2, 0, 0.02), box(0.18, 0.18, 0.18, '#b6ff5c', 0, 0.46, 0, 0.07, 0.7));
    bewegt.push((t) => (a.rotation.z = -s * 0.25 + Math.sin(t * 4 + s) * 0.12));
    return an(a, s * 0.22, 0.78, 0);
  }),
};

/* ---------- Kleidung: Farben für Arme und Beine, dazu Teile am Bauch ---------- */

const rock = (farbe, oben = 0.46, unten = 0.66, hoch = 0.42, y = 0.62, glow = 0) => dreh(cyl(oben, unten, hoch, farbe, 0, y, 0, 8, glow), 0, Math.PI / 8);
const metall = (c1, c2, c3, glow = 0) => ({
  bauch: c1, arm: c1, hand: c2, bein: c2, schuh: c1, ohneBild: true,
  teile: [box(0.7, 0.5, 0.08, c2, 0, 1.24, 0.23, 0.06, glow), box(0.1, 0.5, 0.1, c3, 0, 1.24, 0.25, 0.02, glow), box(0.92, 0.12, 0.5, c3, 0, 0.78, 0, 0.03, glow), ...beide((s) => box(0.42, 0.2, 0.46, c2, s * 0.6, 1.52, 0, 0.08, glow))],
});
const KLEID = {
  none: () => ({}),
  streifen: () => ({ ohneBild: true, teile: [1.4, 1.2, 1].map((y) => box(0.875, 0.09, 0.475, '#ffffff', 0, y, 0, 0.02)) }),
  kleid: ({ shirt, haut }) => ({ bein: haut, ohneBild: true, teile: [rock(shirt, 0.48, 0.7, 0.52, 0.6), box(0.9, 0.09, 0.5, '#ffffff', 0, 0.86, 0, 0.03), box(0.3, 0.1, 0.06, '#ffffff', 0, 1.48, 0.22, 0.03)] }),
  rock: ({ pants, haut }) => ({ bein: haut, teile: [rock(pants, 0.48, 0.64, 0.32, 0.66)] }),
  hoodie: ({ shirt }) => ({ ohneBild: true, teile: [box(0.8, 0.3, 0.26, shirt, 0, 1.48, -0.3, 0.1), box(0.52, 0.24, 0.05, '#20222b', 0, 0.94, 0.22, 0.03), box(0.48, 0.2, 0.05, shirt, 0, 0.94, 0.235, 0.03), ...beide((s) => box(0.04, 0.24, 0.03, '#ffffff', s * 0.1, 1.38, 0.24, 0.01))] }),
  latz: ({ shirt }) => ({ bein: '#3e6fc4', ohneBild: true, teile: [box(0.88, 0.3, 0.48, '#3e6fc4', 0, 0.84, 0, 0.05), box(0.5, 0.36, 0.05, '#3e6fc4', 0, 1.14, 0.23, 0.03), box(0.24, 0.16, 0.05, '#2f569b', 0, 1.14, 0.245, 0.02), ...beide((s) => group(box(0.1, 0.36, 0.05, '#3e6fc4', s * 0.24, 1.4, 0.23, 0.02), box(0.1, 0.05, 0.5, '#3e6fc4', s * 0.24, 1.55, 0, 0.02), box(0.1, 0.6, 0.05, '#3e6fc4', s * 0.24, 1.26, -0.23, 0.02), box(0.09, 0.09, 0.04, '#ffd84a', s * 0.24, 1.29, 0.255, 0.03)))] }),
  trikot: () => ({ ohneBild: true, teile: [1, -1].map((v) => group(...[[0.09, 0.42, -0.19, 1.16], [0.09, 0.42, -0.02, 1.16], [0.09, 0.42, 0.2, 1.16], [0.3, 0.09, 0.09, 1.325], [0.3, 0.09, 0.09, 0.995]].map(([b, l, x, y]) => box(b, l, 0.03, '#ffffff', v * x, y, v * 0.232, 0.01)))) }),
  blumenkleid: ({ haut }) => ({ bauch: '#ff8fc4', arm: '#ff8fc4', bein: haut, ohneBild: true, teile: [rock('#ff8fc4', 0.48, 0.74, 0.54, 0.58), box(0.9, 0.09, 0.5, '#ffd84a', 0, 0.86, 0, 0.03), ...[[-0.36, 0.5, 0.58], [0, 0.6, 0.62], [0.36, 0.48, 0.58]].map(([x, y, z], i) => dreh(an(blume(0.22, ['#ffffff', '#b79bff', '#ffffff'][i]), x, y, z), -0.25, x * 0.8)), an(blume(0.2, '#ffffff'), 0.2, 1.34, 0.25)] }),
  leder: () => ({ bauch: '#2a2830', arm: '#2a2830', ohneBild: true, teile: [box(0.3, 0.8, 0.03, '#eef1f6', 0, 1.13, 0.225, 0.01), ...beide((s) => group(dreh(box(0.16, 0.34, 0.06, '#3b3844', s * 0.2, 1.38, 0.24, 0.02), 0, 0, s * 0.35), box(0.04, 0.6, 0.04, '#c9ced9', s * 0.15, 1.02, 0.24, 0.01), box(0.18, 0.04, 0.03, '#c9ced9', s * 0.3, 1, 0.235, 0.01))), box(0.9, 0.1, 0.5, '#1c1a21', 0, 0.74, 0, 0.03)] }),
  tutu: ({ haut }) => ({ bauch: '#ffb3d9', arm: haut, bein: '#ffd9ec', schuh: '#ff8fc4', ohneBild: true, teile: [rock('#ffd3ea', 0.44, 0.92, 0.12, 0.82), rock('#ffb3d9', 0.44, 0.84, 0.14, 0.74), rock('#ff8fc4', 0.44, 0.72, 0.14, 0.66), box(0.24, 0.14, 0.06, '#ffffff', 0, 1.42, 0.24, 0.04), an(stern(0.2, '#ffd84a', 0.3), 0, 1.18, 0.25)] }),
  ninja: () => ({ bauch: '#23242e', arm: '#23242e', bein: '#23242e', schuh: '#14151b', hand: '#23242e', ohneBild: true, teile: [box(0.9, 0.14, 0.5, '#e0353b', 0, 0.84, 0, 0.03), dreh(box(0.12, 0.4, 0.05, '#e0353b', 0.3, 0.64, 0.26, 0.02), 0, 0, 0.2), dreh(box(0.1, 0.9, 0.03, '#3a3c4a', 0.12, 1.2, 0.235, 0.01), 0, 0, 0.6), dreh(box(0.1, 0.9, 0.03, '#3a3c4a', -0.12, 1.2, 0.23, 0.01), 0, 0, -0.6)], maske: '#23242e' }),
  held: ({ shirt, pants }) => ({ hand: '#ffd84a', schuh: '#ffd84a', ohneBild: true, teile: [dreh(box(0.42, 0.42, 0.04, '#ffd84a', 0, 1.24, 0.225, 0.03, 0.15), 0, 0, Math.PI / 4), an(stern(0.32, '#ff4d4d', 0.2), 0, 1.24, 0.265), box(0.9, 0.12, 0.5, '#ffd84a', 0, 0.79, 0, 0.03), box(0.2, 0.17, 0.06, '#ff8a2b', 0, 0.79, 0.25, 0.03), box(0.88, 0.2, 0.48, pants, 0, 0.68, 0, 0.04)] }),
  anzug: () => ({ bauch: '#2b3045', arm: '#2b3045', bein: '#2b3045', schuh: '#14161c', ohneBild: true, teile: [box(0.28, 0.6, 0.03, '#ffffff', 0, 1.24, 0.225, 0.01), ...beide((s) => group(dreh(box(0.12, 0.56, 0.05, '#3d4460', s * 0.17, 1.26, 0.24, 0.02), 0, 0, s * 0.16), dreh(box(0.15, 0.14, 0.06, '#e0353b', s * 0.1, 1.48, 0.25, 0.03), 0, 0, s * 0.25))), ...[1.26, 1.1].map((y) => box(0.05, 0.05, 0.03, '#20222b', 0, y, 0.24, 0.02)), box(0.12, 0.09, 0.03, '#ffffff', 0.3, 1.36, 0.24, 0.01)] }),
  ballkleid: ({ haut }, bewegt) => {
    const funkel = Array.from({ length: 12 }, (_, i) => {
      const w = (i / 12) * Math.PI * 2, y = 0.3 + (i % 3) * 0.17, r = 0.98 - y * 0.48;
      return box(0.07, 0.07, 0.07, i % 2 ? '#ffffff' : '#ffe48a', Math.sin(w) * r, y, Math.cos(w) * r, 0.02, 0.9);
    });
    bewegt.push((t) => funkel.forEach((f, i) => f.scale.setScalar(0.5 + Math.abs(Math.sin(t * 2.4 + i * 1.7)))));
    return { bauch: '#9b6bff', arm: haut, hand: '#e9dcff', bein: haut, ohneBild: true, teile: [rock('#9b6bff', 0.46, 0.9, 0.72, 0.48, 0.12), rock('#c9adff', 0.47, 0.68, 0.3, 0.72, 0.12), box(0.9, 0.1, 0.5, '#ffd84a', 0, 0.88, 0, 0.03, 0.2), ...beide((s) => box(0.36, 0.24, 0.4, '#c9adff', s * 0.58, 1.46, 0, 0.1)), dreh(box(0.13, 0.13, 0.06, '#5cf2ff', 0, 1.36, 0.24, 0.02, 0.5), 0, 0, Math.PI / 4), ...funkel] };
  },
  ritter: () => metall('#8b93a5', '#c3cad8', '#3b82ff'),
  astro: () => ({ bauch: '#eef1f6', arm: '#eef1f6', hand: '#ff7a2b', bein: '#eef1f6', schuh: '#ff7a2b', ohneBild: true, teile: [box(0.5, 0.36, 0.1, '#aeb7c9', 0, 1.2, 0.24, 0.04), box(0.1, 0.1, 0.05, '#ff4d4d', -0.14, 1.28, 0.29, 0.02, 0.6), box(0.1, 0.1, 0.05, '#2fd17c', 0, 1.28, 0.29, 0.02, 0.6), box(0.1, 0.1, 0.05, '#5cf2ff', 0.14, 1.28, 0.29, 0.02, 0.6), box(0.36, 0.08, 0.05, '#20222b', 0, 1.12, 0.29, 0.02), box(0.92, 0.1, 0.52, '#ff7a2b', 0, 0.8, 0, 0.03), box(0.7, 0.14, 0.52, '#c3cad8', 0, 1.53, 0, 0.05), box(0.6, 0.7, 0.24, '#c3cad8', 0, 1.14, -0.32, 0.08)] }),
  gold: () => metall('#e0a01c', '#ffc533', '#fff0b8', 0.25),
};

for (const [id, { stoff, arm }] of Object.entries(DRUCK)) KLEID[id] = () => {
  const brust = new T.Mesh(brustGeo(), druckBild(id));
  return { bauch: stoff, arm, ohneBild: true, teile: [an(brust, 0, 1.125, 0.2335), box(0.5, 0.06, 0.3, arm, 0, 1.535, 0.06, 0.03)] };
};

/* ---------- Hosen ---------- */

const misch = (a, b, k) => `#${new T.Color(a).lerp(new T.Color(b), k).getHexString()}`;
// Jede Hose bekommt die gewählte Farbe und baut ein Bein. Das Bein hängt an der Hüfte: y von 0 (oben) bis -0.5 (Knöchel), 0.38 breit, 0.4 tief.
// `s` zeigt nach außen (-1 links, 1 rechts). `bund` sitzt fest am Bauch, `bein` und `schuh` färben die Grundform.
const rundum = (b, y, farbe, glow = 0) => box(0.395, b, 0.415, farbe, 0, y, 0, 0.03, glow);
const HOSE = {
  lang: () => ({}),
  kurz: ({ farbe, dunkel, haut }) => ({ bein: haut, je: () => [box(0.42, 0.3, 0.44, farbe, 0, -0.13, 0, 0.05), box(0.425, 0.05, 0.445, dunkel, 0, -0.27, 0, 0.02)] }),
  jeans: ({ dunkel, hell }) => ({ bund: [guertel('#8a5a34'), schnalle('#ffd84a')], je: (s) => [rundum(0.1, -0.45, hell), box(0.03, 0.4, 0.03, hell, s * 0.185, -0.22, 0, 0.01), dreh(box(0.17, 0.03, 0.03, hell, s * 0.08, -0.1, 0.2, 0.01), 0, 0, -s * 0.4), box(0.19, 0.17, 0.03, dunkel, 0, -0.12, -0.2, 0.02)] }),
  jogging: ({ dunkel }) => ({ schuh: '#ffffff', bund: [guertel(dunkel), ...beide((s) => dreh(box(0.035, 0.16, 0.03, '#ffffff', s * 0.05, 0.68, 0.245, 0.01), 0, 0, s * 0.25))], je: (s) => [box(0.03, 0.46, 0.07, '#ffffff', s * 0.185, -0.25, 0.08, 0.01), box(0.03, 0.46, 0.07, '#ffffff', s * 0.185, -0.25, -0.08, 0.01), rundum(0.07, -0.47, dunkel)] }),
  herzen: () => ({ je: (s) => [[-0.06, -0.12, '#ff4d88'], [0.08, -0.3, '#ffffff'], [-0.07, -0.43, '#ffffff']].map(([x, y, f]) => an(herz(0.15, f, 0.15), s * x, y, 0.2)).concat(dreh(an(herz(0.18, '#ff4d88', 0.15), s * 0.19, -0.26, 0), 0, Math.PI / 2)) }),
  cargo: ({ farbe, dunkel, hell }) => ({ schuh: '#6b4226', bund: [guertel('#3a2a1c'), schnalle('#c9ced9')], je: (s) => [box(0.1, 0.22, 0.26, hell, s * 0.21, -0.27, 0, 0.03), box(0.12, 0.07, 0.28, dunkel, s * 0.21, -0.18, 0, 0.02), box(0.05, 0.04, 0.05, '#ffd84a', s * 0.265, -0.2, 0, 0.01), box(0.16, 0.13, 0.05, farbe, 0, -0.36, 0.2, 0.02), rundum(0.05, -0.47, dunkel)] }),
  schlag: ({ farbe, hell }) => ({ bund: [guertel('#ffffff'), schnalle('#ff4d88')], je: (s) => [box(0.42, 0.13, 0.46, farbe, 0, -0.36, 0.01, 0.04), box(0.46, 0.15, 0.54, farbe, 0, -0.48, 0.02, 0.04), box(0.47, 0.05, 0.55, hell, 0, -0.55, 0.02, 0.02), an(blume(0.17, '#ffffff'), s * 0.03, -0.46, 0.3)] }),
  karo: ({ dunkel, hell }) => ({ je: () => [...[-0.1, -0.26, -0.42].map((y) => rundum(0.055, y, dunkel)), ...[-0.09, 0.09].flatMap((x) => [box(0.045, 0.5, 0.42, hell, x, -0.25, 0, 0.01)]), box(0.4, 0.5, 0.045, hell, 0, -0.25, 0, 0.01)] }),
  sterne: () => ({ je: (s) => [[-0.07, -0.1, 0.13], [0.08, -0.24, 0.1], [-0.06, -0.38, 0.15]].map(([x, y, g], i) => an(stern(g, i % 2 ? '#ffffff' : '#ffd84a', 0.4), s * x, y, 0.2)).concat([-0.14, -0.36].map((y) => dreh(an(stern(0.13, '#ffd84a', 0.4), s * 0.19, y, 0), 0, Math.PI / 2))) }),
  risse: ({ hell, haut }) => ({ schuh: '#e0353b', bund: [guertel('#1c1a21'), schnalle('#c9ced9')], je: (s) => [[-0.1, 0.2, 0.05], [-0.24, 0.26, 0.09], [-0.39, 0.18, 0.05]].flatMap(([y, b, h], i) => (s > 0 || i !== 0 ? [box(b + 0.05, h + 0.04, 0.03, hell, 0, y, 0.19, 0.01), box(b, h, 0.03, haut, 0, y, 0.198, 0.01), box(b, 0.012, 0.03, '#ffffff', 0, y, 0.204, 0.005)] : [])) }),
  tarn: ({ dunkel, hell }) => ({ schuh: '#3a2a1c', je: (s) => [[-0.1, -0.09, 0.2, 0.1, dunkel], [0.1, -0.2, 0.17, 0.12, hell], [-0.09, -0.3, 0.19, 0.09, misch(dunkel, '#14161c', 0.4)], [0.07, -0.42, 0.22, 0.1, dunkel]].flatMap(([x, y, b, h, f], i) => [box(b, h, 0.03, f, s * x, y, 0.19, 0.012), box(b, h, 0.03, f, -s * x, y, -0.19, 0.012), box(0.03, h, b, f, s * 0.18, y - 0.04, i % 2 ? 0.08 : -0.08, 0.012)]) }),
  zebra: ({ farbe }) => ({ je: (s) => [-0.07, -0.18, -0.29, -0.4].map((y, i) => dreh(box(0.4, 0.05, 0.42, new T.Color(farbe).getHSL({}).l > 0.6 ? '#1d1e26' : '#ffffff', 0, y, 0, 0.015), 0, 0, s * (i % 2 ? 0.16 : -0.12))) }),
  pirat: ({ farbe, dunkel, haut }) => ({ bein: haut, schuh: '#2a1c14', bund: [box(0.915, 0.16, 0.515, '#e0353b', 0, 0.74, 0, 0.04), dreh(box(0.13, 0.36, 0.05, '#e0353b', -0.33, 0.56, 0.27, 0.02), 0, 0, -0.15), schnalle('#ffd84a', 0.17)], je: () => [box(0.43, 0.34, 0.45, farbe, 0, -0.15, 0, 0.05), ...[-0.14, -0.05, 0.04, 0.13].map((x, i) => dreh(box(0.09, 0.09, 0.45, i % 2 ? farbe : dunkel, x, -0.31, 0, 0.01), 0, 0, Math.PI / 4))] }),
  blitz: ({ dunkel }) => ({ schuh: '#ffd84a', bund: [guertel(dunkel), schnalle('#ffd84a')], je: (s) => [dreh(box(0.09, 0.24, 0.035, '#ffd84a', s * 0.03, -0.14, 0.195, 0.01, 0.5), 0, 0, -0.45), dreh(box(0.2, 0.06, 0.035, '#ffd84a', 0, -0.25, 0.195, 0.01, 0.5), 0, 0, 0.12), dreh(box(0.09, 0.24, 0.035, '#ffd84a', -s * 0.03, -0.36, 0.195, 0.01, 0.5), 0, 0, -0.45), dreh(box(0.035, 0.42, 0.08, '#ffd84a', s * 0.185, -0.25, 0, 0.01, 0.5), 0.3)] }),
  flammen: () => ({ schuh: '#ff4d1f', je: (s, bewegt) => {
    const f = [0, 1, 2, 3].flatMap((i) => { const w = (i * Math.PI) / 2; return [-0.1, 0.1].flatMap((x, k) => [['#ff4d1f', 0.17, 0.32 - (i + k) % 2 * 0.1, 0.185], ['#ffd84a', 0.09, 0.18 - (i + k) % 2 * 0.05, 0.2]].map(([c, b, h, r]) => { const m = cyl(0.005, b * 0.6, h, c, 0, h / 2, 0, 4, 0.5); m.scale.z = 0.3; const g = group(m); g.position.set(Math.cos(w) * x + Math.sin(w) * r, -0.5, -Math.sin(w) * x + Math.cos(w) * r); g.rotation.y = w; return g; })); });
    bewegt.push((t) => f.forEach((m, i) => (m.scale.y = 1 + Math.sin(t * 8 + i * 1.7 + s) * 0.16)));
    return f;
  } }),
  pluder: ({ farbe, hell, haut }) => ({ bein: '#ffffff', schuh: '#ffd84a', bund: [guertel('#ffd84a'), dreh(box(0.13, 0.13, 0.05, '#5cf2ff', 0, 0.76, 0.265, 0.02, 0.5), 0, 0, Math.PI / 4)], je: (s) => [box(0.46, 0.32, 0.54, farbe, s * 0.03, -0.17, 0, 0.13), ...[-0.12, 0.02, 0.16].map((x) => box(0.055, 0.29, 0.56, hell, s * x, -0.17, 0, 0.02)), box(0.41, 0.06, 0.43, '#ffd84a', 0, -0.35, 0, 0.02)] }),
  neon: () => ({ schuh: '#14161c', bund: [guertel('#14161c'), box(0.905, 0.035, 0.505, '#5cf2ff', 0, 0.76, 0, 0.01, 0.9)], je: (s, bewegt) => {
    const f = [box(0.04, 0.5, 0.04, '#5cf2ff', s * 0.185, -0.25, 0.13, 0.01, 0.9), box(0.04, 0.5, 0.04, '#ff4fd8', s * 0.185, -0.25, -0.03, 0.01, 0.9)], ringe = [-0.14, -0.3, -0.46].map((y, i) => rundum(0.04, y, i % 2 ? '#ff4fd8' : '#5cf2ff', 0.9));
    bewegt.push((t) => ringe.forEach((m, i) => (m.scale.y = 0.55 + Math.max(0, Math.sin(t * 4 + i * 1.4)) * 0.9)));
    return [...f, ...ringe];
  } }),
  ritter: ({ farbe }) => ({ bein: '#8b93a5', schuh: '#c3cad8', bund: [guertel('#c3cad8'), box(0.3, 0.3, 0.06, farbe, 0, 0.62, 0.25, 0.03), an(stern(0.15, '#ffd84a', 0.2), 0, 0.62, 0.29)], je: (s) => [box(0.4, 0.2, 0.42, '#c3cad8', 0, -0.1, 0, 0.05), box(0.24, 0.15, 0.1, farbe, 0, -0.25, 0.2, 0.05), dreh(box(0.1, 0.1, 0.05, '#ffd84a', 0, -0.25, 0.25, 0.01, 0.2), 0, 0, Math.PI / 4), box(0.4, 0.18, 0.42, '#c3cad8', 0, -0.41, 0, 0.05), box(0.05, 0.1, 0.14, farbe, s * 0.2, -0.25, 0, 0.02)] }),
  robo: ({ farbe, dunkel }) => ({ bein: '#5a6275', schuh: '#2a2f3d', bund: [guertel('#2a2f3d'), box(0.2, 0.1, 0.05, '#5cf2ff', 0, 0.76, 0.25, 0.02, 0.9)], je: (s, bewegt) => {
    const licht = box(0.13, 0.13, 0.04, '#5cf2ff', 0, -0.1, 0.225, 0.03, 0.9);
    bewegt.push((t) => licht.scale.setScalar(0.8 + Math.sin(t * 5 + s) * 0.2));
    return [box(0.42, 0.2, 0.44, farbe, 0, -0.1, 0, 0.05), licht, dreh(cyl(0.1, 0.1, 0.46, '#c3cad8', 0, -0.26, 0, 12), 0, 0, Math.PI / 2), box(0.42, 0.19, 0.44, farbe, 0, -0.42, 0, 0.05), ...[-0.38, -0.45].map((y) => box(0.22, 0.03, 0.03, dunkel, 0, y, 0.22, 0.01))];
  } }),
  regenbogen: ({ farbe }) => ({ schuh: farbe, bund: [guertel(farbe)], je: () => REGENBOGEN.map((f, i) => rundum(0.085, -0.042 - i * 0.083, f, 0.1)) }),
  galaxie: ({ farbe }) => ({ bein: misch(farbe, '#120a33', 0.72), schuh: '#d9ccff', bund: [guertel(farbe, 0.4)], je: (s, bewegt) => {
    const f = Array.from({ length: 14 }, (_, i) => { const seite = i % 3, y = -0.05 - ((i * 5) % 14) * 0.027, r = [-0.12, 0.06, 0.13, -0.04, 0.01][i % 5]; return i % 6 ? box(0.035, 0.035, 0.035, i % 2 ? '#ffffff' : '#ffe48a', seite === 1 ? s * 0.19 : r, y, seite === 1 ? r : seite ? -0.2 : 0.2, 0.01, 0.95) : an(stern(0.1, '#ffffff', 0.9), [-0.1, 0.11, -0.06][i / 6], [-0.1, -0.13, -0.36][i / 6], 0.2); });
    const planet = group(cyl(0.05, 0.05, 0.05, '#ff9ed2', 0, 0, 0, 10, 0.5), dreh(box(0.17, 0.025, 0.03, '#ffe48a', 0, 0, 0.02, 0.01, 0.6), 0, 0, 0.4));
    planet.children[0].rotation.x = Math.PI / 2;
    bewegt.push((t) => f.forEach((m, i) => m.scale.setScalar(0.45 + Math.abs(Math.sin(t * 1.8 + i * 1.3)) * 0.8)));
    return [...f, box(0.39, 0.07, 0.41, farbe, 0, -0.45, 0, 0.02, 0.35), an(planet, s * 0.05, -0.24, 0.21)];
  } }),
};
const guertel = (farbe, glow = 0) => box(0.915, 0.09, 0.515, farbe, 0, 0.76, 0, 0.03, glow);
const schnalle = (farbe, s = 0.13) => box(s, s * 0.85, 0.05, farbe, 0, 0.76, 0.255, 0.02, 0.15);
function hose(a, haut, bewegt) {
  if (!HOSE[a.hose]) return null;
  const farbe = HOSENFARBEN[a.pants] ?? HOSENFARBEN.nacht, dunkel = misch(farbe, '#0c0d16', 0.42), hell = misch(farbe, '#ffffff', 0.38);
  return { bein: farbe, ...HOSE[a.hose]({ farbe, dunkel, hell, haut }, bewegt) };
}

/* ---------- Rücken ---------- */

const fluegel = (bewegt, bau, { y = 1.25, tempo = 3.2, weit = 0.35 } = {}) => beide((s) => {
  const f = group(...bau(s));
  bewegt.push((t) => (f.rotation.y = s * (0.35 + Math.sin(t * tempo) * weit)));
  return an(f, s * 0.12, y, -0.27);
});
const RUECKEN = {
  ranzen: () => [box(0.66, 0.68, 0.32, '#ff7a2b', 0, 1.14, -0.4, 0.1), box(0.5, 0.3, 0.12, '#ffb52e', 0, 1.02, -0.58, 0.05), box(0.68, 0.16, 0.34, '#d95a12', 0, 1.42, -0.4, 0.07), ...beide((s) => box(0.1, 0.7, 0.04, '#d95a12', s * 0.28, 1.2, 0.24, 0.02))],
  umhang: (bewegt) => {
    const u = group(...[0, 1, 2].map((i) => box(0.86 + i * 0.1, 0.46, 0.06, '#e0353b', 0, -0.2 - i * 0.42, -i * 0.05, 0.03)));
    bewegt.push((t) => (u.rotation.x = 0.16 + Math.sin(t * 2.6) * 0.07));
    return [an(u, 0, 1.54, -0.27), box(0.9, 0.1, 0.54, '#ffd84a', 0, 1.53, -0.01, 0.03)];
  },
  gitarre: () => [dreh(an(group(scheibe(0.32, 0.14, '#d9562b', 0, -0.36, 0), scheibe(0.24, 0.14, '#d9562b', 0, 0, 0), scheibe(0.1, 0.16, '#20222b', 0, -0.14, 0), box(0.1, 0.8, 0.08, '#6b4226', 0, 0.5, -0.02, 0.02), box(0.18, 0.2, 0.09, '#20222b', 0, 0.96, -0.02, 0.03)), 0, 1.1, -0.36), 0, 0, -0.6), dreh(box(0.08, 1.1, 0.03, '#20222b', 0, 1.14, 0.245, 0.01), 0, 0, 0.75)],
  panzer: () => [box(0.98, 1.02, 0.26, '#2f9a4c', 0, 1.08, -0.36, 0.13), box(1.06, 1.1, 0.1, '#f2d38a', 0, 1.08, -0.25, 0.05), ...[[0, 1.08, 0.36], [-0.3, 1.36, 0.22], [0.3, 1.36, 0.22], [-0.3, 0.8, 0.22], [0.3, 0.8, 0.22]].map(([x, y, w]) => box(w, w, 0.1, '#4fd06b', x, y, -0.47, 0.05))],
  schmetterling: (bewegt) => fluegel(bewegt, (s) => [scheibe(0.44, 0.05, '#ff6fb5', s * 0.52, 0.36, 0, 0.15), scheibe(0.3, 0.052, '#ff6fb5', s * 0.86, 0.62, 0, 0.15), scheibe(0.31, 0.05, '#8d6bff', s * 0.42, -0.26, 0, 0.15), scheibe(0.18, 0.08, '#ffd84a', s * 0.6, 0.42, 0, 0.2), scheibe(0.1, 0.08, '#ffffff', s * 0.92, 0.68, 0, 0.2), scheibe(0.1, 0.08, '#5cf2ff', s * 0.42, -0.3, 0, 0.2)], { weit: 0.5, tempo: 4 }),
  engel: (bewegt) => fluegel(bewegt, (s) => [0, 1, 2, 3].map((i) => dreh(box(0.98 - i * 0.18, 0.24, 0.08, i % 2 ? '#e6ecfa' : '#ffffff', s * (0.52 - i * 0.07), 0.34 - i * 0.22, -i * 0.01, 0.08, 0.12), 0, 0, s * (0.5 - i * 0.18)))),
  drache: (bewegt) => fluegel(bewegt, (s) => [dreh(box(1.1, 0.1, 0.1, '#1f7a46', s * 0.52, 0.42, 0, 0.04), 0, 0, s * 0.5), ...[0, 1, 2].map((i) => dreh(box(0.3, 0.8 - i * 0.16, 0.04, i % 2 ? '#ff8a2b' : '#ffb52e', s * (0.24 + i * 0.29), 0.08 + i * 0.18, 0, 0.03), 0, 0, s * 0.18)), cyl(0.01, 0.07, 0.2, '#f4ead2', s * 1.02, 0.78, 0, 8)]),
  jetpack: (bewegt) => {
    const feuer = beide((s) => an(group(cyl(0.12, 0.01, 0.42, '#ff8a2b', 0, -0.18, 0, 10, 0.9), cyl(0.07, 0.01, 0.28, '#ffe48a', 0, -0.12, 0, 10, 1)), s * 0.22, 0.7, -0.44));
    bewegt.push((t) => feuer.forEach((f, i) => (f.scale.y = 0.8 + Math.abs(Math.sin(t * 17 + i * 2)) * 0.7)));
    return [...beide((s) => group(cyl(0.19, 0.19, 0.66, '#eef1f6', s * 0.22, 1.12, -0.44, 16), cyl(0.02, 0.19, 0.24, '#ff4d4d', s * 0.22, 1.57, -0.44, 16), cyl(0.1, 0.16, 0.12, '#5d6472', s * 0.22, 0.74, -0.44, 16))), box(0.3, 0.3, 0.14, '#3b82ff', 0, 1.16, -0.34, 0.04), ...feuer];
  },
  regenbogen: (bewegt) => fluegel(bewegt, (s) => REGENBOGEN.map((f, i) => dreh(box(1.2 - i * 0.13, 0.17, 0.07, f, s * (0.62 - i * 0.06), 0.56 - i * 0.18, -i * 0.012, 0.06, 0.35), 0, 0, s * (0.62 - i * 0.15)))),
};

RUECKEN.master = (bewegt) => {
  const u = group(...[0, 1, 2, 3].map((i) => box(0.9 + i * 0.12, 0.4, 0.06, '#7a3ff0', 0, -0.18 - i * 0.36, -i * 0.05, 0.03)), ...[0, 1, 2, 3].flatMap((i) => beide((s) => box(0.09, 0.4, 0.075, '#ffc533', s * (0.43 + i * 0.06), -0.18 - i * 0.36, -i * 0.05, 0.02, 0.35))), box(1.3, 0.1, 0.1, '#ffc533', 0, -1.46, -0.15, 0.03, 0.35), an(dreh(stern(0.5, '#ffd84a', 0.6), 0, Math.PI, 0), 0, -0.6, -0.1));
  bewegt.push((t) => (u.rotation.x = 0.18 + Math.sin(t * 2.6) * 0.08));
  return [an(u, 0, 1.54, -0.27), box(1.06, 0.16, 0.62, '#ffffff', 0, 1.53, -0.01, 0.07), dreh(box(0.16, 0.16, 0.08, '#5cf2ff', 0, 1.5, 0.32, 0.02, 0.8), 0, 0, Math.PI / 4)];
};

/* ---------- Ausrüstung: Der Griff liegt bei 0, nach oben (y) zeigt die Klinge ---------- */

const griff = (farbe, knauf, glow = 0) => [box(0.1, 0.26, 0.1, farbe, 0, -0.02, 0, 0.03), box(0.14, 0.1, 0.14, knauf, 0, -0.18, 0, 0.04, glow), box(0.42, 0.09, 0.14, knauf, 0, 0.14, 0, 0.03, glow)];
const klinge = (farbe, glow = 0, w = 0.17, l = 0.86) => [box(w, l, 0.07, farbe, 0, 0.16 + l / 2, 0, 0.02, glow), dreh(box(w * 0.7, w * 0.7, 0.068, farbe, 0, 0.16 + l, 0, 0.01, glow), 0, 0, Math.PI / 4)];
const flackern = (bewegt, teile, tempo = 11) => (bewegt.push((t) => teile.forEach((m, i) => m.scale.setScalar(0.85 + Math.abs(Math.sin(t * tempo + i * 1.9)) * 0.4))), teile);
const HAND = {
  holz: () => [...griff('#6b4226', '#8a5a34'), ...klinge('#c98a5a')],
  schwert: () => [...griff('#7a2030', '#ffc533'), ...klinge('#dfe5f0'), box(0.05, 0.74, 0.085, '#aeb7c9', 0, 0.55, 0, 0.01)],
  eis: () => [...griff('#2b6fc0', '#d6f8ff', 0.3), ...klinge('#8be9ff', 0.35, 0.2), ...[[0.12, 0.4], [-0.12, 0.6], [0.12, 0.8]].map(([x, y]) => dreh(cyl(0.01, 0.07, 0.24, '#d6f8ff', x, y, 0, 5, 0.4), 0, 0, -Math.sign(x) * 0.7))],
  leucht: () => [box(0.13, 0.36, 0.13, '#5d6472', 0, 0, 0, 0.04), box(0.15, 0.05, 0.15, '#20222b', 0, 0.12, 0, 0.02), box(0.06, 0.06, 0.04, '#ff4d4d', 0, 0.02, 0.07, 0.01, 0.8), box(0.11, 1.05, 0.11, '#5cff8f', 0, 0.71, 0, 0.05, 1)],
  feuer: (bewegt) => [...griff('#20222b', '#ff8a2b', 0.4), ...klinge('#ff5a1f', 0.7), ...flackern(bewegt, [[0.11, 0.36], [-0.11, 0.52], [0.11, 0.68], [-0.11, 0.84], [0, 1.12]].map(([x, y], i) => cyl(0.01, 0.09, 0.26, i % 2 ? '#ffd84a' : '#ff8a2b', x, y, 0.02, 6, 0.9)))],
  diamant: () => [...griff('#6b4226', '#2bb5c4', 0.2), ...[0, 1, 2, 3, 4].map((i) => box(0.24, 0.2, 0.09, i % 2 ? '#8ff2ff' : '#4fd8ec', 0, 0.28 + i * 0.18, 0, 0.01, 0.35)), box(0.12, 0.12, 0.09, '#d6fbff', 0, 1.14, 0, 0.01, 0.4)],
  regenbogen: (bewegt) => [...griff('#ffffff', '#ffd84a', 0.4), ...REGENBOGEN.map((f, i) => box(0.2, 0.16, 0.09, f, 0, 0.26 + i * 0.155, 0, 0.02, 0.6)), ...flackern(bewegt, [an(stern(0.26, '#ffffff', 0.9), 0, 1.2, 0)], 5)],
  stab: (bewegt) => [box(0.08, 0.86, 0.08, '#20222b', 0, 0.2, 0, 0.02), box(0.09, 0.12, 0.09, '#ffffff', 0, 0.6, 0, 0.02), ...flackern(bewegt, [an(stern(0.36, '#ffd84a', 0.8), 0, 0.8, 0)], 4)],
  fackel: (bewegt) => [box(0.13, 0.7, 0.13, '#8a5a34', 0, 0.12, 0, 0.03), box(0.2, 0.14, 0.2, '#3d2a1c', 0, 0.5, 0, 0.03), ...flackern(bewegt, [cyl(0.02, 0.15, 0.4, '#ff5a1f', 0, 0.74, 0, 7, 0.8), cyl(0.01, 0.09, 0.28, '#ffd84a', 0, 0.7, 0.07, 7, 1)])],
  mikro: () => [cyl(0.07, 0.05, 0.4, '#20222b', 0, 0.06, 0), cyl(0.09, 0.09, 0.05, '#ff4d88', 0, 0.27, 0, 16, 0.4), box(0.24, 0.24, 0.24, '#c9ced9', 0, 0.4, 0, 0.11)],
  hacke: () => [box(0.1, 1.1, 0.1, '#8a5a34', 0, 0.28, 0, 0.03), box(0.5, 0.15, 0.13, '#7c8699', 0, 0.84, 0, 0.03), ...beide((s) => dreh(box(0.3, 0.12, 0.12, '#aeb7c9', s * 0.34, 0.77, 0, 0.03), 0, 0, -s * 0.5))],
  lolli: () => [box(0.07, 0.9, 0.07, '#ffffff', 0, 0.24, 0, 0.02), scheibe(0.34, 0.13, '#ff6fb5', 0, 0.94, 0), scheibe(0.24, 0.15, '#ffffff', 0, 0.94, 0), scheibe(0.14, 0.17, '#ff6fb5', 0, 0.94, 0)],
  bogen: () => {
    const b = new T.Mesh(new T.TorusGeometry(0.62, 0.05, 6, 20, Math.PI * 0.9), box(0.1, 0.1, 0.1, '#8a5a34').material);
    b.castShadow = true;
    return [dreh(an(b, -0.6, 0, 0), 0, 0, -Math.PI * 0.45), box(0.02, 1.24, 0.02, '#ffffff', -0.5, 0, 0, 0.005), dreh(box(0.8, 0.04, 0.04, '#c98a5a', -0.2, 0.02, 0.05, 0.01), 0, 0, 0), dreh(cyl(0.01, 0.07, 0.16, '#aeb7c9', 0.26, 0.02, 0.05, 4), 0, 0, -Math.PI / 2), box(0.12, 0.2, 0.12, '#e0353b', 0.02, 0, 0, 0.03)];
  },
  dreizack: () => [box(0.08, 1.2, 0.08, '#e0a01c', 0, 0.2, 0, 0.02), box(0.5, 0.09, 0.09, '#ffc533', 0, 0.8, 0, 0.02, 0.15), ...[-0.21, 0, 0.21].flatMap((x) => [box(0.08, 0.3, 0.08, '#ffc533', x, 0.95, 0, 0.02, 0.15), cyl(0.01, 0.08, 0.16, '#fff0b8', x, 1.17, 0, 4, 0.2)]), box(0.12, 0.12, 0.1, '#5cf2ff', 0, 0.8, 0.03, 0.03, 0.7)],
  hammer: (bewegt) => [box(0.11, 0.84, 0.11, '#6b4226', 0, 0.18, 0, 0.03), box(0.66, 0.36, 0.36, '#7c8699', 0, 0.74, 0, 0.05), ...beide((s) => box(0.09, 0.4, 0.4, '#c3cad8', s * 0.3, 0.74, 0, 0.03)), ...flackern(bewegt, [group(dreh(box(0.07, 0.2, 0.04, '#ffe48a', 0.03, 0.8, 0.2, 0.01, 1), 0, 0, -0.5), dreh(box(0.07, 0.2, 0.04, '#ffe48a', -0.03, 0.68, 0.2, 0.01, 1), 0, 0, -0.5))], 3)],
  zepter: () => [box(0.09, 0.9, 0.09, '#ffc533', 0, 0.2, 0, 0.03, 0.2), box(0.2, 0.08, 0.2, '#fff0b8', 0, 0.64, 0, 0.03, 0.2), box(0.26, 0.26, 0.26, '#e0353b', 0, 0.82, 0, 0.1, 0.4), box(0.05, 0.2, 0.05, '#ffc533', 0, 1.04, 0, 0.01, 0.3), box(0.16, 0.05, 0.05, '#ffc533', 0, 1.06, 0, 0.01, 0.3)],
};
HAND.master = (bewegt) => [box(0.11, 0.3, 0.11, '#7a3ff0', 0, -0.02, 0, 0.03), dreh(box(0.18, 0.18, 0.14, '#5cf2ff', 0, -0.22, 0, 0.03, 0.8), 0, 0, Math.PI / 4), box(0.62, 0.11, 0.16, '#ffc533', 0, 0.16, 0, 0.03, 0.5), ...beide((s) => dreh(box(0.2, 0.1, 0.14, '#ffc533', s * 0.32, 0.24, 0, 0.03, 0.5), 0, 0, s * 0.8)), ...klinge('#ffe48a', 0.7, 0.26, 1.05), box(0.08, 0.95, 0.09, '#ffffff', 0, 0.66, 0, 0.02, 1), ...flackern(bewegt, [an(stern(0.24, '#ffffff', 1), 0.16, 0.6, 0.06), an(stern(0.2, '#ffffff', 1), -0.14, 1, 0.06)], 4)];
// Schilde zeigen mit der Vorderseite nach vorne (z)
const wappen = (rand, flaeche, glow = 0) => [box(0.72, 0.6, 0.08, rand, 0, 0.12, 0, 0.05, glow), dreh(box(0.51, 0.51, 0.08, rand, 0, -0.18, 0, 0.05, glow), 0, 0, Math.PI / 4), box(0.6, 0.5, 0.1, flaeche, 0, 0.12, 0.01, 0.04, glow), dreh(box(0.42, 0.42, 0.1, flaeche, 0, -0.16, 0.01, 0.04, glow), 0, 0, Math.PI / 4)];
const SCHILD = {
  holz: () => [scheibe(0.42, 0.09, '#6b4226', 0, 0, 0), scheibe(0.36, 0.12, '#c98a5a', 0, 0, 0), ...[-0.14, 0.14].map((x) => box(0.03, 0.62, 0.125, '#8a5a34', x, 0, 0, 0.01)), scheibe(0.12, 0.18, '#aeb7c9', 0, 0, 0)],
  ritter: () => [...wappen('#c3cad8', '#3b82ff'), box(0.12, 0.8, 0.12, '#ffffff', 0, 0, 0.012, 0.02), box(0.6, 0.12, 0.12, '#ffffff', 0, 0.12, 0.014, 0.02)],
  stern: () => [scheibe(0.44, 0.08, '#ffc533', 0, 0, 0), scheibe(0.38, 0.11, '#8d6bff', 0, 0, 0), an(stern(0.5, '#ffd84a', 0.4), 0, 0, 0.05)],
  eis: () => [scheibe(0.3, 0.12, '#5cd4ff', 0, 0, 0, 0.3), ...[0, 1, 2, 3, 4, 5].map((i) => dreh(box(0.2, 0.34, 0.09, i % 2 ? '#8be9ff' : '#d6f8ff', Math.sin(i * 1.047) * 0.3, Math.cos(i * 1.047) * 0.3, 0, 0.03, 0.35), 0, 0, -i * 1.047)), an(flocke(0.34, '#ffffff', 0.7), 0, 0, 0.07)],
  drache: () => [...wappen('#ffb52e', '#b3202a'), ...beide((s) => group(dreh(box(0.17, 0.08, 0.05, '#ffe48a', s * 0.15, 0.16, 0.06, 0.02, 0.8), 0, 0, s * 0.4), dreh(cyl(0.01, 0.07, 0.26, '#f4ead2', s * 0.3, 0.5, 0, 6), 0, 0, -s * 0.3), cyl(0.05, 0.01, 0.14, '#f4ead2', s * 0.1, -0.13, 0.07, 4))), box(0.36, 0.06, 0.05, '#20222b', 0, -0.05, 0.06, 0.02)],
  energie: (bewegt) => {
    const ring = [0, 1, 2, 3, 4, 5].map((i) => box(0.1, 0.1, 0.1, '#d6fbff', 0, 0, 0, 0.02, 1));
    bewegt.push((t) => ring.forEach((m, i) => m.position.set(Math.cos(t * 2 + i * 1.047) * 0.48, Math.sin(t * 2 + i * 1.047) * 0.48, 0.02)));
    return [glas(scheibe(0.48, 0.04, '#5cf2ff', 0, 0, 0), '#5cf2ff', 0.5), scheibe(0.16, 0.12, '#20222b', 0, 0, 0), scheibe(0.09, 0.15, '#5cf2ff', 0, 0, 0, 1), ...ring];
  },
};

/* ---------- Schimmer: kleine Teile, die um die Figur schweben ---------- */

const SCHIMMER = {
  blasen: { n: 9, bau: (i) => glas(new T.Mesh(new T.SphereGeometry(0.09 + (i % 3) * 0.04, 12, 10)), ['#bfe9ff', '#ffd3ea', '#d6f8c9'][i % 3], 0.5), weg: 'hoch', tempo: 0.35 },
  schnee: { n: 14, bau: () => flocke(0.15, '#ffffff', 0.5), weg: 'runter', tempo: 0.3 },
  herzen: { n: 8, bau: (i) => herz(0.2, i % 2 ? '#ff4d88' : '#ff9ed2', 0.5), weg: 'hoch', tempo: 0.4 },
  schimmer: { n: 16, bau: (i) => dreh(box(0.12, 0.12, 0.12, i % 3 ? '#ffd84a' : '#fff6cf', 0, 0, 0, 0.01, 1), 0.6, 0.6, 0.6), weg: 'hoch', tempo: 0.45, blinkt: true },
  sterne: { n: 8, bau: (i) => stern(0.22, i % 2 ? '#ffd84a' : '#ffffff', 0.7), weg: 'kreis', tempo: 1.1 },
  noten: { n: 7, bau: (i) => group(box(0.13, 0.1, 0.05, REGENBOGEN[i % 6], 0, 0, 0, 0.04, 0.5), box(0.03, 0.26, 0.04, REGENBOGEN[i % 6], 0.05, 0.13, 0, 0.01, 0.5), box(0.12, 0.05, 0.04, REGENBOGEN[i % 6], 0.1, 0.25, 0, 0.01, 0.5)), weg: 'hoch', tempo: 0.45 },
  feuer: { n: 16, bau: (i) => box(0.12, 0.12, 0.12, ['#ff5a1f', '#ff8a2b', '#ffd84a'][i % 3], 0, 0, 0, 0.02, 1), weg: 'hoch', tempo: 0.9 },
  regenbogen: { n: 24, bau: (i) => box(0.15, 0.15, 0.15, REGENBOGEN[i % 6], 0, 0, 0, 0.04, 0.7), weg: 'kreis', tempo: 1.6 },
};
SCHIMMER.master = { n: 18, bau: (i) => (i % 3 ? stern(0.17, i % 2 ? '#ffd84a' : '#ffffff', 0.9) : dreh(box(0.13, 0.13, 0.13, ['#ff4d88', '#5cf2ff', '#8d6bff'][(i / 3) % 3], 0, 0, 0, 0.02, 0.8), 0.6, 0.6, 0)), weg: 'spirale', tempo: 0.5 };
function schimmer(art, bewegt) {
  if (art === 'heilig') {
    const ring = new T.Mesh(new T.TorusGeometry(0.4, 0.055, 8, 28), box(0.1, 0.1, 0.1, '#ffe48a', 0, 0, 0, 0.01, 1).material);
    dreh(ring, Math.PI / 2);
    bewegt.push((t) => (ring.position.y = 2.95 + Math.sin(t * 2) * 0.05));
    return ring;
  }
  const s = SCHIMMER[art], teile = Array.from({ length: s.n }, (_, i) => s.bau(i));
  for (const m of teile) m.traverse((x) => (x.castShadow = x.receiveShadow = false));
  bewegt.push((t) => teile.forEach((m, i) => {
    const w = i * 2.4, k = (((t * s.tempo * 0.6 + i / s.n) % 1) + 1) % 1;
    if (s.weg === 'kreis') {
      const a = (i / s.n) * Math.PI * 2 + t * s.tempo;
      m.position.set(Math.cos(a) * 1.05, 1.15 + Math.sin(a * 2 + t) * 0.18, Math.sin(a) * 1.05);
      m.rotation.y = -a + Math.PI / 2;
    } else if (s.weg === 'spirale') {
      // Zwei Bänder winden sich um die Figur nach oben.
      const a = k * Math.PI * 4 + (i % 2) * Math.PI;
      m.position.set(Math.cos(a) * 1.02, 0.1 + k * 2.8, Math.sin(a) * 1.02);
      m.rotation.y = -a + Math.PI / 2;
      m.scale.setScalar(Math.max(0.01, Math.min(1, Math.sin(k * Math.PI) * 2.5)));
    } else {
      const y = s.weg === 'hoch' ? k : 1 - k, r = 0.75 + (i % 3) * 0.16;
      m.position.set(Math.cos(w + t * 0.4) * r, 0.15 + y * 2.6, Math.sin(w + t * 0.4) * r);
      m.scale.setScalar(Math.max(0.01, Math.min(1, Math.sin(k * Math.PI) * 1.8) * (s.blinkt ? 0.55 + 0.45 * Math.sin(t * 9 + i * 2) : 1)));
      if (s.weg === 'runter') m.rotation.z = t + i;
    }
  }));
  return group(...teile);
}

/* ---------- Tiere ---------- */

const auge = (x, y, z, w = 0.07, h = 0.09) => box(w, h, 0.02, '#20222b', x, y, z, 0.01);
const augen = (x, y, z) => [auge(x, y, z), auge(-x, y, z)];
const wippe = (g, fn) => ((g.regt = fn), g);
export const PET = {
  cat: () => group(box(0.42, 0.36, 0.5, '#ff9b3d', 0, 0.2), box(0.44, 0.38, 0.36, '#ffb162', 0, 0.46, 0.24), box(0.12, 0.14, 0.08, '#ff9b3d', -0.14, 0.7, 0.24, 0.02), box(0.12, 0.14, 0.08, '#ff9b3d', 0.14, 0.7, 0.24, 0.02), box(0.07, 0.09, 0.02, '#20222b', -0.1, 0.5, 0.425, 0.01), box(0.07, 0.09, 0.02, '#20222b', 0.1, 0.5, 0.425, 0.01), box(0.08, 0.36, 0.08, '#ff9b3d', 0, 0.44, -0.28, 0.03)),
  chick: () => group(box(0.44, 0.44, 0.42, '#ffd84a', 0, 0.26, 0, 0.12), box(0.16, 0.08, 0.14, '#ff8a2b', 0, 0.28, 0.25, 0.03), box(0.07, 0.09, 0.02, '#20222b', -0.11, 0.36, 0.215, 0.01), box(0.07, 0.09, 0.02, '#20222b', 0.11, 0.36, 0.215, 0.01), box(0.08, 0.2, 0.26, '#ffc21f', 0.24, 0.26, 0, 0.03), box(0.08, 0.2, 0.26, '#ffc21f', -0.24, 0.26, 0, 0.03)),
  robot: () => group(box(0.46, 0.4, 0.42, '#aeb7c9', 0, 0.26), box(0.36, 0.2, 0.03, '#20222b', 0, 0.3, 0.21, 0.01), box(0.07, 0.07, 0.03, '#5cf2ff', -0.09, 0.3, 0.225, 0.01, 0.9), box(0.07, 0.07, 0.03, '#5cf2ff', 0.09, 0.3, 0.225, 0.01, 0.9), box(0.04, 0.18, 0.04, '#7c8699', 0, 0.54, 0, 0.01), box(0.1, 0.1, 0.1, '#ff4d4d', 0, 0.66, 0, 0.04, 0.5)),
  dragon: () => {
    const wing = (s) => {
      const w = box(0.4, 0.05, 0.3, '#ff8a2b', s * 0.38, 0.44, -0.05, 0.02);
      w.rotation.z = s * 0.5;
      return w;
    };
    return group(box(0.4, 0.38, 0.52, '#36c275', 0, 0.24), box(0.4, 0.34, 0.36, '#4fdc8d', 0, 0.54, 0.24), box(0.26, 0.14, 0.14, '#4fdc8d', 0, 0.47, 0.46, 0.04), box(0.07, 0.1, 0.02, '#20222b', -0.1, 0.62, 0.425, 0.01), box(0.07, 0.1, 0.02, '#20222b', 0.1, 0.62, 0.425, 0.01), box(0.08, 0.16, 0.08, '#ffd84a', -0.12, 0.76, 0.18, 0.02), box(0.08, 0.16, 0.08, '#ffd84a', 0.12, 0.76, 0.18, 0.02), box(0.14, 0.14, 0.4, '#36c275', 0, 0.16, -0.42, 0.04), wing(1), wing(-1));
  },
  hund: () => {
    const schwanz = dreh(box(0.09, 0.3, 0.09, '#8a5a34', 0, 0.46, -0.26, 0.03), -0.5);
    return wippe(group(box(0.4, 0.34, 0.52, '#c98a5a', 0, 0.22), box(0.44, 0.4, 0.36, '#d9a066', 0, 0.52, 0.22), box(0.22, 0.16, 0.14, '#fbe6c8', 0, 0.44, 0.44, 0.05), box(0.1, 0.07, 0.05, '#20222b', 0, 0.49, 0.52, 0.02), ...augen(0.12, 0.6, 0.405), ...beide((s) => box(0.1, 0.3, 0.2, '#8a5a34', s * 0.26, 0.52, 0.2, 0.05)), box(0.42, 0.07, 0.3, '#ff4d4d', 0, 0.32, 0.16, 0.02), schwanz), (t) => (schwanz.rotation.z = Math.sin(t * 12) * 0.5));
  },
  hase: () => group(box(0.4, 0.36, 0.46, '#f4f6fa', 0, 0.22), box(0.42, 0.38, 0.36, '#ffffff', 0, 0.52, 0.18), ...beide((s) => group(box(0.12, 0.44, 0.08, '#ffffff', s * 0.11, 0.9, 0.14, 0.05), box(0.06, 0.3, 0.03, '#ffb7cf', s * 0.11, 0.9, 0.185, 0.02))), ...augen(0.11, 0.56, 0.365), box(0.07, 0.05, 0.03, '#ff8fb8', 0, 0.48, 0.37, 0.02), box(0.2, 0.2, 0.18, '#ffffff', 0, 0.26, -0.28, 0.08)),
  schleim: () => {
    const g = group(glas(box(0.62, 0.52, 0.58, '#5fe07a', 0, 0.27, 0, 0.16), '#5fe07a', 0.72), box(0.24, 0.2, 0.24, '#2fa84c', 0, 0.24, -0.06, 0.08), ...augen(0.12, 0.34, 0.295), box(0.16, 0.04, 0.02, '#20222b', 0, 0.22, 0.295, 0.01));
    return wippe(g, (t) => g.scale.set(1 + Math.sin(t * 6) * 0.1, 1 - Math.sin(t * 6) * 0.14, 1 + Math.sin(t * 6) * 0.1));
  },
  pinguin: () => group(box(0.44, 0.6, 0.4, '#2b3045', 0, 0.38, 0, 0.12), box(0.3, 0.42, 0.04, '#ffffff', 0, 0.3, 0.2, 0.06), box(0.34, 0.18, 0.04, '#ffffff', 0, 0.56, 0.195, 0.05), ...augen(0.09, 0.57, 0.222), box(0.13, 0.07, 0.12, '#ff9b3d', 0, 0.47, 0.25, 0.02), ...beide((s) => group(dreh(box(0.07, 0.36, 0.22, '#2b3045', s * 0.26, 0.36, 0, 0.03), 0, 0, s * 0.25), box(0.16, 0.06, 0.2, '#ff9b3d', s * 0.11, 0.05, 0.08, 0.02))), box(0.48, 0.09, 0.44, '#ff4d6d', 0, 0.44, 0, 0.03)),
  fuchs: () => {
    const s1 = dreh(group(box(0.2, 0.2, 0.44, '#f0742b', 0, 0, -0.18, 0.08), box(0.17, 0.17, 0.16, '#ffffff', 0, 0, -0.44, 0.06)), 0.6);
    return wippe(group(box(0.38, 0.32, 0.5, '#f0742b', 0, 0.24), box(0.44, 0.36, 0.34, '#ff8a3d', 0, 0.54, 0.2), box(0.42, 0.14, 0.06, '#ffffff', 0, 0.44, 0.36, 0.03), box(0.16, 0.12, 0.16, '#ffffff', 0, 0.46, 0.42, 0.04), box(0.07, 0.06, 0.05, '#20222b', 0, 0.51, 0.51, 0.02), ...augen(0.12, 0.6, 0.375), ...beide((s) => cyl(0.01, 0.11, 0.24, '#f0742b', s * 0.15, 0.82, 0.18, 4)), an(s1, 0, 0.36, -0.22)), (t) => (s1.rotation.y = Math.sin(t * 3) * 0.4));
  },
  panda: () => group(box(0.5, 0.44, 0.46, '#ffffff', 0, 0.26, 0, 0.12), box(0.54, 0.44, 0.42, '#ffffff', 0, 0.66, 0.08, 0.12), ...beide((s) => group(scheibe(0.1, 0.1, '#20222b', s * 0.21, 0.9, 0.04), box(0.15, 0.17, 0.02, '#20222b', s * 0.12, 0.68, 0.29, 0.05), box(0.05, 0.05, 0.02, '#ffffff', s * 0.11, 0.7, 0.305, 0.01), box(0.16, 0.18, 0.18, '#20222b', s * 0.17, 0.09, 0.2, 0.06), box(0.14, 0.3, 0.16, '#20222b', s * 0.27, 0.34, 0.12, 0.06))), box(0.09, 0.06, 0.04, '#20222b', 0, 0.58, 0.3, 0.02), dreh(box(0.07, 0.5, 0.07, '#4fd06b', 0.28, 0.44, 0.28, 0.02), 0, 0, -0.4)),
  axolotl: () => {
    const kiemen = beide((s) => an(group(...[-1, 0, 1].map((i) => dreh(box(0.26, 0.07, 0.07, '#ff5c93', s * 0.12, i * 0.12, 0, 0.03), 0, 0, s * i * 0.5))), s * 0.24, 0.5, 0.1));
    return wippe(group(box(0.34, 0.26, 0.56, '#ffb3cf', 0, 0.2, -0.1), box(0.52, 0.36, 0.36, '#ffc4da', 0, 0.44, 0.18, 0.1), ...augen(0.17, 0.48, 0.365), box(0.2, 0.03, 0.02, '#d9487d', 0, 0.38, 0.365, 0.01), box(0.08, 0.26, 0.36, '#ff8fb8', 0, 0.24, -0.5, 0.03), ...kiemen), (t) => kiemen.forEach((k, i) => (k.rotation.y = (i ? 1 : -1) * Math.sin(t * 5) * 0.3)));
  },
  geist: () => {
    const g = group(glas(box(0.54, 0.62, 0.46, '#ffffff', 0, 0.52, 0, 0.2), '#ffffff', 0.82), ...[-0.18, 0, 0.18].map((x) => glas(box(0.16, 0.18, 0.42, '#ffffff', x, 0.2, 0, 0.06), '#ffffff', 0.82)), auge(0.12, 0.6, 0.235, 0.1, 0.14), auge(-0.12, 0.6, 0.235, 0.1, 0.14), box(0.1, 0.1, 0.02, '#20222b', 0, 0.44, 0.235, 0.04), ...beide((s) => box(0.09, 0.05, 0.02, '#ff9ed2', s * 0.19, 0.5, 0.235, 0.02)));
    return wippe(g, (t) => (g.position.y += 0.25 + Math.sin(t * 2.2) * 0.1));
  },
  hai: () => group(box(0.46, 0.42, 0.7, '#5f86b8', 0, 0.42, 0, 0.14), box(0.42, 0.14, 0.64, '#ffffff', 0, 0.24, 0.02, 0.05), dreh(cyl(0.01, 0.2, 0.36, '#4d709e', 0, 0.76, -0.04, 4), -0.35), dreh(box(0.06, 0.5, 0.2, '#4d709e', 0, 0.5, -0.46, 0.03), 0.3), ...beide((s) => group(auge(s * 0.13, 0.5, 0.355), dreh(box(0.3, 0.06, 0.2, '#4d709e', s * 0.32, 0.34, 0.02, 0.03), 0, 0, -s * 0.4), box(0.1, 0.18, 0.14, '#ffd84a', s * 0.12, 0.09, 0.04, 0.03))), box(0.3, 0.1, 0.02, '#20222b', 0, 0.33, 0.35, 0.02), ...[-0.1, 0, 0.1].map((x) => box(0.06, 0.06, 0.02, '#ffffff', x, 0.36, 0.362, 0.01))),
  einhorn: () => group(box(0.36, 0.34, 0.6, '#ffffff', 0, 0.42), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => box(0.12, 0.28, 0.12, '#ffffff', x * 0.11, 0.14, z * 0.2, 0.03)), box(0.24, 0.4, 0.24, '#ffffff', 0, 0.68, 0.24), box(0.28, 0.26, 0.42, '#ffffff', 0, 0.88, 0.34), box(0.26, 0.14, 0.1, '#ffd3ea', 0, 0.82, 0.54, 0.04), ...beide((s) => auge(s * 0.145, 0.92, 0.36, 0.02, 0.09)), cyl(0.01, 0.06, 0.3, '#ffd84a', 0, 1.14, 0.42, 10, 0.5), ...REGENBOGEN.slice(0, 5).map((f, i) => box(0.12, 0.14, 0.13, f, 0, 1.02 - i * 0.1, 0.18 - i * 0.05, 0.04)), ...REGENBOGEN.slice(0, 4).map((f, i) => box(0.09, 0.12, 0.1, f, 0, 0.52 - i * 0.09, -0.34 - i * 0.03, 0.03))),
  ufo: () => {
    const lichter = [0, 1, 2, 3, 4, 5].map((i) => box(0.09, 0.09, 0.09, REGENBOGEN[i], Math.cos(i * 1.047) * 0.42, 0.5, Math.sin(i * 1.047) * 0.42, 0.03, 0.9));
    const g = group(cyl(0.26, 0.5, 0.16, '#aeb7c9', 0, 0.55, 0, 20), cyl(0.5, 0.24, 0.14, '#7c8699', 0, 0.42, 0, 20), glas(new T.Mesh(new T.SphereGeometry(0.27, 16, 12)), '#8be9ff', 0.45), box(0.2, 0.22, 0.2, '#6fe07a', 0, 0.7, 0, 0.08), ...augen(0.055, 0.73, 0.105), ...lichter);
    g.children[2].position.y = 0.64;
    return wippe(g, (t) => ((g.position.y += 0.35 + Math.sin(t * 2.4) * 0.1), (g.rotation.z = Math.sin(t * 1.7) * 0.12), lichter.forEach((l, i) => l.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(t * 4 + i))))));
  },
  phoenix: () => {
    const f = beide((s) => an(group(...[0, 1, 2].map((i) => dreh(box(0.5 - i * 0.1, 0.12, 0.2, ['#ff5a1f', '#ff8a2b', '#ffd84a'][i], s * (0.26 - i * 0.03), 0.06 - i * 0.1, 0, 0.04, 0.6), 0, 0, s * 0.25))), s * 0.16, 0.6, 0));
    const g = group(box(0.36, 0.4, 0.36, '#ff6a1f', 0, 0.52, 0, 0.12, 0.35), box(0.32, 0.3, 0.3, '#ff8a2b', 0, 0.84, 0.08, 0.1, 0.35), cyl(0.01, 0.06, 0.14, '#ffd84a', 0, 0.83, 0.28, 6), ...augen(0.09, 0.88, 0.235), ...[-0.08, 0, 0.08].map((x, i) => cyl(0.01, 0.05, 0.22 + (i % 2) * 0.1, '#ffd84a', x, 1.06, 0.04, 6, 0.9)), ...[-0.1, 0, 0.1].map((x, i) => dreh(box(0.08, 0.44, 0.06, ['#ff5a1f', '#ffd84a', '#ff8a2b'][i], x, 0.26, -0.26, 0.03, 0.7), 0.6, 0, x * 3)), ...f);
    g.children[2].rotation.x = Math.PI / 2;
    return wippe(g, (t) => ((g.position.y += 0.2 + Math.sin(t * 3) * 0.1), f.forEach((x, i) => (x.rotation.z = (i ? -1 : 1) * Math.sin(t * 8) * 0.5))));
  },
};

PET.master = () => {
  const f = beide((s) => an(group(dreh(box(0.62, 0.08, 0.3, '#ffe48a', s * 0.3, 0.08, 0, 0.03, 0.5), 0, 0, s * 0.3), dreh(box(0.4, 0.07, 0.24, '#ffffff', s * 0.24, -0.04, 0.02, 0.03, 0.4), 0, 0, s * 0.2)), s * 0.18, 0.62, -0.05));
  const g = group(box(0.44, 0.44, 0.56, '#ffc533', 0, 0.42, 0, 0.12, 0.3), box(0.3, 0.3, 0.06, '#fff0b8', 0, 0.4, 0.28, 0.06, 0.3), box(0.46, 0.4, 0.42, '#ffd84a', 0, 0.86, 0.16, 0.1, 0.3), box(0.34, 0.2, 0.2, '#ffc533', 0, 0.78, 0.42, 0.06, 0.3), ...augen(0.13, 0.94, 0.375), ...beide((s) => dreh(cyl(0.01, 0.07, 0.26, '#ffffff', s * 0.14, 1.16, 0.06, 6, 0.5), -0.3)), ...[0, 1, 2].map((i) => dreh(box(0.24 - i * 0.05, 0.2 - i * 0.04, 0.24, '#ffc533', 0, 0.32 + i * 0.05, -0.36 - i * 0.2, 0.05, 0.3), 0.2)), dreh(box(0.16, 0.16, 0.05, '#ff4d88', 0, 0.5, -0.9, 0.02, 0.7), 0, 0, Math.PI / 4), ...beide((s) => box(0.14, 0.18, 0.16, '#e0a01c', s * 0.14, 0.14, 0.12, 0.04)), ...f);
  return wippe(g, (t) => ((g.position.y += 0.22 + Math.sin(t * 2.6) * 0.1), f.forEach((x, i) => (x.rotation.z = (i ? -1 : 1) * Math.sin(t * 7) * 0.45))));
};

PET.koenig = () => {
  const krone = group(cyl(0.24, 0.22, 0.12, '#ff4d88', 0, 0, 0, 8, 0.4), ...[0, 1, 2, 3, 4, 5].map((i) => cyl(0.01, 0.06, 0.22, '#ffe48a', Math.sin(i * 1.047) * 0.2, 0.15, Math.cos(i * 1.047) * 0.2, 5, 0.6)));
  const g = group(box(0.72, 0.6, 0.66, '#ffc533', 0, 0.32, 0, 0.2, 0.3), ...augen(0.15, 0.42, 0.335), box(0.26, 0.07, 0.04, '#7a2a10', 0, 0.22, 0.335, 0.02), ...beide((s) => dreh(box(0.18, 0.05, 0.04, '#14161c', s * 0.15, 0.55, 0.335, 0.02), 0, 0, s * 0.35)), an(krone, 0, 0.7, 0));
  return wippe(g, (t) => { const h = Math.abs(Math.sin(t * 3.4)); g.position.y += h * 0.32; g.scale.set(1.1 - h * 0.12, 0.88 + h * 0.16, 1.1 - h * 0.12); });
};

/* ---------- Zusammenbauen ---------- */

export function makeAvatar(a) {
  const skin = SKINS[a.skin] ?? SKINS.sand, shirt = COLORS[a.shirt] ?? COLORS.blau, pants = HOSENFARBEN[a.pants] ?? HOSENFARBEN.nacht, haar = HAARE[a.haircolor] ?? HAARE.braun;
  const bewegt = []; // alles, was sich von selbst bewegt: Flügel, Propeller, Schimmer
  const kleid = (KLEID[a.outfit] ?? KLEID.none)({ shirt, pants, haut: skin }, bewegt), bauch = kleid.bauch ?? shirt, unten = hose(a, skin, bewegt);
  const limb = (w, h, d, colorTop, colorEnd, x, y, z) => {
    const g = group(box(w, h * 0.7, d, colorTop, 0, -h * 0.35, 0, 0.07), box(w * 0.98, h * 0.32, d * 1.02, colorEnd, 0, -h * 0.84, 0.01, 0.06));
    g.position.set(x, y, z);
    return g;
  };
  const [armL, armR] = [-0.6, 0.6].map((x) => limb(0.3, 0.86, 0.32, kleid.arm ?? shirt, kleid.hand ?? skin, x, 1.5, 0));
  const [legL, legR] = [-0.21, 0.21].map((x) => limb(0.38, 0.72, 0.4, unten?.bein ?? kleid.bein ?? pants, unten?.schuh ?? kleid.schuh ?? '#f4f6fa', x, 0.72, 0));
  if (unten?.je) legL.add(...unten.je(-1, bewegt)), legR.add(...unten.je(1, bewegt));
  const face = new T.Mesh(faceGeo(), faceMat('calm', a.face));
  face.position.set(0, 0.4, 0.411);
  const kopf = box(0.8, 0.8, 0.8, skin, 0, 0.4, 0, 0.16), head = group(kopf, face);
  head.position.y = 1.54;

  const haare = HAAR[a.hair]?.(haar), hut = HAT[a.hat]?.(bewegt), zu = hut && !OFFEN.has(a.hat);
  if (haare) {
    head.add(...haare.unten);
    if (haare.oben && !zu) {
      const oben = group(...haare.oben);
      head.add(oben);
      if (haare.wabert) bewegt.push((t) => haare.oben.forEach((m, i) => (m.scale.y = 1 + Math.sin(t * 9 + i * 1.9) * 0.16)));
    }
  }
  if (hut) {
    hut.position.y = haare && !zu && a.hat !== 'phones' && a.hat !== 'astro' ? 0.86 : 0.8;
    if (haare) hut.scale.multiplyScalar(1.07);
    head.add(hut);
  }
  if (BART[a.beard]) head.add(...BART[a.beard](haar));
  if (BRILLE[a.glasses]) head.add(...BRILLE[a.glasses]());
  if (kleid.maske) head.add(box(0.84, 0.3, 0.84, kleid.maske, 0, 0.13, 0, 0.12));
  if (OHR[a.ears]) {
    const ohren = group(...OHR[a.ears](skin, bewegt));
    if (zu && a.ears !== 'elf') ohren.position.y = 0.16;
    else if (haare && a.ears !== 'elf') ohren.position.y = 0.07;
    head.add(ohren);
  }

  const body = group(box(0.86, 0.84, 0.46, bauch, 0, 1.12, 0, 0.08), armL, armR, legL, legR, head, ...(kleid.teile ?? []), ...(unten?.bund ?? []));
  if (!kleid.ohneBild) body.add(box(0.3, 0.3, 0.03, '#ffffff', 0, 1.2, 0.225, 0.02), box(0.16, 0.16, 0.03, bauch, 0, 1.2, 0.24, 0.02));
  if (RUECKEN[a.back]) body.add(...RUECKEN[a.back](bewegt));
  // Rechts die Waffe oder das Werkzeug leicht nach außen geneigt, links der Schild vor dem Unterarm
  if (HAND[a.hand]) armR.add(armR.hand = dreh(an(group(...HAND[a.hand](bewegt)), 0.02, -0.72, 0.22), 0.22, 0, -0.3));
  if (SCHILD[a.shield]) armL.add(an(group(...SCHILD[a.shield](bewegt)), -0.06, -0.5, 0.27));
  const root = group(body);
  if (a.glow && a.glow !== 'none' && (SCHIMMER[a.glow] || a.glow === 'heilig')) root.add(schimmer(a.glow, bewegt));
  if (PET[a.pet]) {
    root.pet = PET[a.pet]();
    root.pet.position.set(1.15, 0, HAND[a.hand] || RUECKEN[a.back] ? 0.45 : -0.1); // vor Flügeln und Schwert ist es besser zu sehen
    root.add(root.pet);
  }
  // Der Kopf wird in jedem Bild gezeichnet und treibt so alles an, egal in welcher Szene die Figur steht.
  if (bewegt.length) {
    const los = () => {
      const t = performance.now() / 1000;
      for (const f of bewegt) f(t);
    };
    los();
    kopf.onBeforeRender = los;
  }
  return Object.assign(root, { body, head, armL, armR, legL, legR, setMood: (m) => (face.material = faceMat(m, a.face)) });
}
let gesicht, brust;
const brustGeo = () => (brust ??= new T.PlaneGeometry(0.75, 0.75));
const faceGeo = () => (gesicht ??= new T.PlaneGeometry(0.72, 0.72));

export function pose(av, t, { air = 0, cheer = 0 } = {}) {
  const swing = Math.sin(t * 2.2) * 0.07;
  av.armL.rotation.set(swing - air * 2.4, 0, -0.06 - cheer * 2.6 + Math.sin(t * 9) * 0.2 * cheer);
  av.armR.rotation.set(-swing - air * 2.4, 0, 0.06 + cheer * 2.6 - Math.sin(t * 9) * 0.2 * cheer);
  av.legL.rotation.x = air * 0.7;
  av.legR.rotation.x = -air * 0.6;
  av.body.scale.y = 1 + Math.sin(t * 2.2) * 0.01;
  if (av.pet) av.pet.position.y = 0.12 + Math.abs(Math.sin(t * 3)) * 0.16;
  av.pet?.regt?.(t);
}

