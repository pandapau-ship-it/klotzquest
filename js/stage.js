// 3D-Bühne: Figur, Hüpf-Parcours und Weltenbilder. Es gibt genau einen Renderer, der dorthin wandert, wo er gebraucht wird.
import * as T from '../vendor/three.js';
import { SKINS, COLORS } from './items.js';

export const THEMES = {
  insel: { sky: '#58c4ff', fog: '#a9e2ff', floor: '#1f8fe0', top: '#5fd35a', side: '#a9713f', deco: ['palm', 'tree', 'rock'], accent: '#ffd84a' },
  fabrik: { sky: '#ffb45e', fog: '#ffd9a3', floor: '#7c4a2a', top: '#ffa22e', side: '#5d6472', deco: ['chimney', 'crate', 'gear'], accent: '#3b82ff' },
  turm: { sky: '#2a1e6b', fog: '#5b3fc0', floor: '#1b1345', top: '#8d6bff', side: '#4630a3', deco: ['tower', 'lamp', 'tower'], accent: '#5cf2ff' },
  eis: { sky: '#8fdcf5', fog: '#e2f8ff', floor: '#57b8e0', top: '#ffffff', side: '#7cc8ea', deco: ['pine', 'ice', 'pine'], accent: '#ff5c7a' },
  zucker: { sky: '#ff9ed2', fog: '#ffd3ea', floor: '#e45fa8', top: '#fff3c9', side: '#ff77b7', deco: ['lolly', 'candy', 'lolly'], accent: '#6fe0ff' },
  vulkan: { sky: '#4a1520', fog: '#8e2b24', floor: '#ff5a1f', top: '#57505e', side: '#352f3d', deco: ['volcano', 'spike', 'spike'], accent: '#ffb52e' },
  arena: { sky: '#123a5a', fog: '#1f6a8f', floor: '#0c2740', top: '#ffc533', side: '#d98a1a', deco: ['lamp', 'crate', 'tower'], accent: '#ff5c7a' },
};

const mats = new Map();
const mat = (color, glow = 0) => {
  const key = color + glow;
  if (!mats.has(key)) mats.set(key, new T.MeshLambertMaterial({ color, emissive: glow ? color : '#000000', emissiveIntensity: glow }));
  return mats.get(key);
};
const geos = new Map();
const geo = (key, make) => {
  if (!geos.has(key)) geos.set(key, make());
  return geos.get(key);
};
export const box = (w, h, d, color, x = 0, y = 0, z = 0, r = 0.06, glow = 0) =>
  put(new T.Mesh(geo(`b${w},${h},${d},${r}`, () => new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2))), mat(color, glow)), x, y, z);
export const cyl = (rt, rb, h, color, x = 0, y = 0, z = 0, seg = 16, glow = 0) =>
  put(new T.Mesh(geo(`c${rt},${rb},${h},${seg}`, () => new T.CylinderGeometry(rt, rb, h, seg)), mat(color, glow)), x, y, z);
function put(mesh, x, y, z) {
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export const group = (...parts) => {
  const g = new T.Group();
  if (parts.length) g.add(...parts);
  return g;
};

/* ---------- Figur ---------- */

const faces = {};
function faceMat(mood) {
  if (faces[mood]) return faces[mood];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = g.strokeStyle = '#20222b';
  g.lineCap = 'round';
  g.lineWidth = 7;
  for (const x of [40, 88]) {
    if (mood === 'happy') g.beginPath(), g.arc(x, 56, 10, Math.PI, 0), g.stroke();
    else {
      g.beginPath(), g.ellipse(x, 50, 8, 12, 0, 0, 7), g.fill();
      g.fillStyle = '#fff';
      g.beginPath(), g.arc(x + 3, 45, 3.5, 0, 7), g.fill();
      g.fillStyle = '#20222b';
    }
  }
  g.beginPath();
  if (mood === 'happy') g.arc(64, 78, 20, 0, Math.PI), g.closePath(), g.fill();
  else if (mood === 'oops') g.arc(64, 92, 9, 0, 7), g.stroke();
  else g.arc(64, 72, 20, 0.35, Math.PI - 0.35), g.stroke();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return (faces[mood] = new T.MeshBasicMaterial({ map, transparent: true }));
}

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
};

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
};

export function makeAvatar(a) {
  const skin = SKINS[a.skin] ?? SKINS.sand, shirt = COLORS[a.shirt] ?? COLORS.blau, pants = COLORS[a.pants] ?? COLORS.nacht;
  const limb = (w, h, d, colorTop, colorEnd, x, y, z) => {
    const g = group(box(w, h * 0.7, d, colorTop, 0, -h * 0.35, 0, 0.07), box(w * 0.98, h * 0.32, d * 1.02, colorEnd, 0, -h * 0.84, 0.01, 0.06));
    g.position.set(x, y, z);
    return g;
  };
  const armL = limb(0.3, 0.86, 0.32, shirt, skin, -0.6, 1.5, 0), armR = limb(0.3, 0.86, 0.32, shirt, skin, 0.6, 1.5, 0);
  const legL = limb(0.38, 0.72, 0.4, pants, '#f4f6fa', -0.21, 0.72, 0), legR = limb(0.38, 0.72, 0.4, pants, '#f4f6fa', 0.21, 0.72, 0);
  const face = new T.Mesh(geo('face', () => new T.PlaneGeometry(0.72, 0.72)), faceMat('calm'));
  face.position.set(0, 0.4, 0.411);
  const head = group(box(0.8, 0.8, 0.8, skin, 0, 0.4, 0, 0.16), face);
  head.position.y = 1.54;
  if (HAT[a.hat]) {
    const hat = HAT[a.hat]();
    hat.position.y = 0.8;
    head.add(hat);
  }
  const body = group(box(0.86, 0.84, 0.46, shirt, 0, 1.12, 0, 0.08), box(0.3, 0.3, 0.03, '#ffffff', 0, 1.2, 0.225, 0.02), box(0.16, 0.16, 0.03, shirt, 0, 1.2, 0.24, 0.02), armL, armR, legL, legR, head);
  const root = group(body);
  if (PET[a.pet]) {
    root.pet = PET[a.pet]();
    root.pet.position.set(1.15, 0, -0.1);
    root.add(root.pet);
  }
  return Object.assign(root, { body, head, armL, armR, legL, legR, setMood: (m) => (face.material = faceMat(m)) });
}

export function pose(av, t, { air = 0, cheer = 0 } = {}) {
  const swing = Math.sin(t * 2.2) * 0.07;
  av.armL.rotation.set(swing - air * 2.4, 0, -0.06 - cheer * 2.6 + Math.sin(t * 9) * 0.2 * cheer);
  av.armR.rotation.set(-swing - air * 2.4, 0, 0.06 + cheer * 2.6 - Math.sin(t * 9) * 0.2 * cheer);
  av.legL.rotation.x = air * 0.7;
  av.legR.rotation.x = -air * 0.6;
  av.body.scale.y = 1 + Math.sin(t * 2.2) * 0.01;
  if (av.pet) av.pet.position.y = 0.12 + Math.abs(Math.sin(t * 3)) * 0.16;
}

/* ---------- Welt ---------- */

export const DECO = {
  tree: () => group(box(0.4, 1.4, 0.4, '#8a5a34', 0, 0.7), box(1.6, 1.1, 1.6, '#3fae4c', 0, 1.8), box(1, 0.8, 1, '#56c95f', 0, 2.6)),
  palm: () => {
    const g = group(box(0.34, 2.4, 0.34, '#a9713f', 0, 1.2));
    for (let i = 0; i < 4; i++) {
      const l = box(1.5, 0.14, 0.5, '#3fbf57', 0, 0, 0, 0.05), arm = group(l);
      l.position.x = 0.7;
      l.rotation.z = -0.35;
      arm.position.y = 2.5;
      arm.rotation.y = (i * Math.PI) / 2 + 0.4;
      g.add(arm);
    }
    return g;
  },
  rock: () => group(box(1.4, 0.9, 1.2, '#9aa3b2', 0, 0.4, 0, 0.2), box(0.8, 0.6, 0.7, '#b6becb', 0.5, 0.9, 0.1, 0.15)),
  chimney: () => group(box(2, 1.6, 1.6, '#c8563b', 0, 0.8), cyl(0.3, 0.38, 2.4, '#e8e2d6', -0.5, 2.4), cyl(0.32, 0.32, 0.3, '#ff4d4d', -0.5, 3.3), box(0.6, 0.6, 0.6, '#ffffff', -0.4, 4, 0, 0.2), box(0.8, 0.8, 0.8, '#ffffff', 0, 4.7, 0, 0.26), box(0.4, 0.5, 0.05, '#ffe48a', 0.5, 0.9, 0.8, 0.02, 0.5)),
  crate: () => group(box(1.2, 1.2, 1.2, '#c98a45', 0, 0.6), box(1.26, 0.18, 1.26, '#8f5c27', 0, 0.6, 0, 0.03), box(0.8, 0.8, 0.8, '#e0a45c', 0.1, 1.6)),
  gear: () => {
    const g = group();
    const a = cyl(0.9, 0.9, 0.34, '#8b93a5', 0, 1.2);
    a.rotation.x = Math.PI / 2;
    g.add(a);
    for (let i = 0; i < 8; i++) {
      const w = (i * Math.PI) / 4, b = box(0.34, 0.34, 0.34, '#8b93a5', Math.cos(w), 1.2 + Math.sin(w), 0, 0.04);
      b.rotation.z = w;
      g.add(b);
    }
    return g;
  },
  tower: () => {
    const g = group(box(1.5, 5, 1.5, '#3a2a8c', 0, 1.5), box(1.8, 0.3, 1.8, '#8d6bff', 0, 4.1));
    for (let i = 0; i < 6; i++) g.add(box(0.3, 0.36, 0.04, i % 3 ? '#ffe48a' : '#5cf2ff', (i % 2 ? 1 : -1) * 0.34, 0.6 + Math.floor(i / 2) * 1.1, 0.76, 0.02, 0.9));
    return g;
  },
  lamp: () => group(box(0.18, 2.2, 0.18, '#20222b', 0, 1.1), box(0.56, 0.56, 0.56, '#5cf2ff', 0, 2.4, 0, 0.12, 0.9)),
  pine: () => group(box(0.34, 0.8, 0.34, '#7b5236', 0, 0.4), cyl(0.35, 1.1, 1.2, '#2f8f77', 0, 1.3, 0, 4), cyl(0.1, 0.8, 1.1, '#e9fbff', 0, 2.2, 0, 4)),
  ice: () => {
    const g = group(cyl(0, 0.5, 2.6, '#c6f3ff', 0, 1.3, 0, 5, 0.15), cyl(0, 0.34, 1.5, '#9fe4fb', 0.6, 0.75, 0.2, 5, 0.15), cyl(0, 0.3, 1.2, '#e3fbff', -0.5, 0.6, 0.2, 5, 0.15));
    return g;
  },
  lolly: () => {
    const a = cyl(0.8, 0.8, 0.3, '#ff4d88', 0, 2.7, 0, 24), b = cyl(0.5, 0.5, 0.34, '#ffffff', 0, 2.7, 0, 24), c = cyl(0.22, 0.22, 0.38, '#ff4d88', 0, 2.7, 0, 24);
    a.rotation.x = b.rotation.x = c.rotation.x = Math.PI / 2;
    return group(box(0.16, 2, 0.16, '#ffffff', 0, 1), a, b, c);
  },
  candy: () => group(box(1.1, 1.1, 1.1, '#6fe0ff', 0, 0.6, 0, 0.3), box(0.7, 0.7, 0.7, '#b79bff', 0.6, 0.4, 0.6, 0.2), box(0.6, 0.6, 0.6, '#ffd84a', -0.7, 0.3, 0.4, 0.2)),
  volcano: () => group(cyl(0.7, 2.2, 2.8, '#40343f', 0, 1, 0, 8), cyl(0.72, 0.85, 0.3, '#ff6a1f', 0, 2.4, 0, 8, 0.9), box(0.3, 1.9, 0.12, '#ff7a2b', 0.1, 1.5, 1.25, 0.04, 0.9), box(0.4, 0.4, 0.4, '#ffb52e', 0.2, 3.1, 0, 0.1, 0.9)),
  spike: () => group(cyl(0, 0.6, 2.4, '#4a3f4c', 0, 1.2, 0, 5), cyl(0, 0.4, 1.4, '#5d5060', 0.6, 0.7, 0.2, 5)),
};

const stepPos = (i) => new T.Vector3(Math.sin(i * 1.1) * 0.9, i * 0.22, -i * 3.3);

export function platform(theme, big = false) {
  const w = big ? 4.4 : 2.1;
  const g = group(box(w, 0.36, w, theme.top, 0, -0.18, 0, 0.08), box(w * 0.92, 0.5, w * 0.92, theme.side, 0, -0.56, 0, 0.1), box(w * 0.5, 0.5, w * 0.5, theme.side, 0, -1, 0, 0.12));
  const k = big ? 8 : 4, studs = new T.InstancedMesh(geo('stud', () => new T.CylinderGeometry(0.15, 0.15, 0.08, 12)), mat(theme.top), k * k);
  const o = new T.Object3D();
  for (let i = 0; i < k * k; i++) {
    o.position.set(((i % k) - (k - 1) / 2) * 0.5, 0.04, (Math.floor(i / k) - (k - 1) / 2) * 0.5);
    o.updateMatrix();
    studs.setMatrixAt(i, o.matrix);
  }
  studs.castShadow = studs.receiveShadow = true;
  g.add(studs);
  return g;
}

export function makeCoin() {
  const c = cyl(0.34, 0.34, 0.1, '#ffc533', 0, 0, 0, 20, 0.25), i = cyl(0.2, 0.2, 0.13, '#ffe48a', 0, 0, 0, 20, 0.25);
  c.rotation.x = i.rotation.x = Math.PI / 2;
  return group(c, i);
}

function makeWorld(themeId, steps) {
  const theme = THEMES[themeId] ?? THEMES.insel;
  const world = new T.Group();
  const floor = put(new T.Mesh(geo('floor', () => new T.PlaneGeometry(260, 260)), mat(theme.floor, themeId === 'vulkan' ? 0.5 : 0)), 0, -4.5, -20);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  world.add(floor);
  const platforms = [], coins = [];
  for (let i = 0; i <= steps; i++) {
    const p = platform(theme, i === steps);
    p.position.copy(stepPos(i));
    if (i === steps) p.position.z -= 1.2;
    p.base = p.position.y;
    world.add(p);
    platforms.push(p);
    if (i > 0 && i < steps) {
      const c = makeCoin();
      c.position.copy(p.position).y += 1;
      world.add(c);
      coins[i] = c;
    }
  }
  const end = platforms[steps].position;
  const pokal = group(box(1, 0.4, 1, '#ffffff', 0, 0.2), cyl(0.12, 0.3, 0.5, '#ffc533', 0, 0.6, 0, 16, 0.2), cyl(0.5, 0.24, 0.6, '#ffc533', 0, 1.1, 0, 16, 0.2), box(0.2, 0.36, 0.14, '#ffc533', 0.55, 1.15, 0, 0.05, 0.2), box(0.2, 0.36, 0.14, '#ffc533', -0.55, 1.15, 0, 0.05, 0.2));
  pokal.position.set(end.x, end.y + 0.06, end.z - 1.2);
  world.add(pokal);
  for (const s of [-1, 1]) {
    const f = group(box(0.12, 2.6, 0.12, '#ffffff', 0, 1.3), box(0.9, 0.6, 0.06, theme.accent, 0.5, 2.2, 0, 0.02));
    f.position.set(end.x + s * 1.8, end.y, end.z - 1.7);
    world.add(f);
  }
  // Inseln mit Deko links und rechts vom Weg
  const len = (steps + 1) * 3.3;
  for (let i = 0, z = 1; z > -len - 14; i++, z -= 4.6) {
    for (const side of [-1, 1]) {
      const d = DECO[theme.deco[(i + (side > 0 ? 1 : 0)) % theme.deco.length]]();
      const isle = group(box(3, 0.4, 3, theme.top, 0, -0.2, 0, 0.12), box(2.6, 1, 2.6, theme.side, 0, -0.8, 0, 0.16), d);
      isle.position.set(side * (5.6 + ((i * 7) % 5) * 0.7), -1.6 + ((i * 5) % 4) * 0.35 - z * 0.05, z + side * 1.2);
      isle.rotation.y = i * 1.3 * side;
      world.add(isle);
    }
  }
  const clouds = [];
  const cloudColor = { turm: '#6b4fd0', vulkan: '#6d2a2a', arena: '#2b7fa8' }[themeId] ?? '#ffffff';
  for (let i = 0; i < 9; i++) {
    const c = group(box(3, 0.9, 1.4, cloudColor, 0, 0, 0, 0.3), box(1.6, 1, 1.3, cloudColor, 0.3, 0.6, 0, 0.3));
    c.position.set(((i * 37) % 34) - 17, 6 + ((i * 13) % 4), -8 - i * 5);
    c.children.forEach((m) => (m.castShadow = false));
    world.add(c);
    clouds.push(c);
  }
  return { world, theme, platforms, coins, clouds, pokal };
}

/* ---------- Bühne ---------- */

const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const hilf = new T.Vector3();

class Stage {
  constructor() {
    this.ok = true;
    try {
      this.gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    } catch {
      this.ok = false; // Ohne WebGL läuft die App weiter, nur ohne 3D.
      return;
    }
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = T.PCFShadowMap;
    this.ratio = Math.min(globalThis.devicePixelRatio || 1, 1.6);
    this.canvas = this.gl.domElement;
    this.canvas.className = 'stage-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.cam = new T.PerspectiveCamera(38, 1, 0.1, 120);
    this.look = new T.Vector3();
    this.tweens = [];
    this.stopp = this.ruck = 0;
    this.slow = 0;
    this.rand = this.randZiel = { oben: 0, unten: 0, links: 0 };
    this.observer = new ResizeObserver(() => this.resize());
    this.loop = this.loop.bind(this);
    document.addEventListener('visibilitychange', () => (document.hidden ? this.pause() : this.play()));
  }

  mount(el, build) {
    if (!this.ok) return;
    this.unmount();
    this.el = el;
    el.append(this.canvas);
    this.scene = new T.Scene();
    this.sun = new T.DirectionalLight('#ffffff', 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 });
    this.sun.shadow.bias = -0.002;
    this.scene.add(new T.HemisphereLight('#ffffff', '#8f96b8', 2.1), this.sun, this.sun.target);
    this.tweens = [];
    this.t = this.stopp = this.ruck = 0;
    this.figur = null;
    this.cam.fov = 38;
    this.rand = this.randZiel = { oben: 0, unten: 0, links: 0 };
    build(this.scene);
    this.observer.observe(el);
    this.resize();
    this.play();
  }

  unmount() {
    if (!this.ok || !this.el) return;
    this.pause();
    this.observer.disconnect();
    this.canvas.remove();
    this.scene?.traverse((o) => o.isInstancedMesh && o.dispose());
    this.el = this.scene = this.tick = null;
  }

  resize() {
    if (!this.el) return;
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.gl.setPixelRatio(this.ratio);
    this.gl.setSize(w, h, false);
    this.ausschnitt();
    this.render();
  }

  // Oben, unten und links kann Bedienung über dem Bild liegen. Die Kamera zielt dann auf die freie Mitte.
  ausschnitt() {
    const w = this.el.clientWidth, h = this.el.clientHeight, { oben, unten, links } = this.rand;
    const hoch = Math.max(120, h - oben - unten), breit = Math.max(120, w - links);
    this.cam.aspect = breit / hoch;
    if (oben || unten || links) this.cam.setViewOffset(breit, hoch, -links, -oben, w, h);
    else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }
  abstand(oben, unten = 0, links = 0) {
    this.randZiel = { oben, unten, links };
  }

  play() {
    if (this.el && !this.raf && !document.hidden) this.last = performance.now(), (this.raf = requestAnimationFrame(this.loop));
  }
  pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const raw = (now - this.last) / 1000;
    this.last = now;
    // Ruckelt es dauerhaft, Schatten und Auflösung einmalig senken.
    if (this.ratio > 1 || this.gl.shadowMap.enabled) {
      this.slow = raw > 0.04 ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 45) this.slow = 0, (this.ratio = 1), (this.gl.shadowMap.enabled = false), (this.sun.castShadow = false), this.resize();
    }
    this.step(Math.min(raw, 0.05));
    this.render();
  }

  // Kurzer Halt bei einem Volltreffer: Der Schlag fühlt sich dadurch kräftiger an.
  halt(sek) {
    if (!reduced) this.stopp = sek;
  }
  // Bild wackelt kurz, stark in Metern der Spielwelt
  beben(stark) {
    if (!reduced) this.ruck = Math.max(this.ruck, stark);
  }
  // Punkt der Spielwelt als Stelle auf dem Bildschirm
  ort(x, y, z) {
    const b = this.el.getBoundingClientRect();
    hilf.set(x, y, z).project(this.cam);
    return [b.left + ((hilf.x + 1) / 2) * b.width, b.top + ((1 - hilf.y) / 2) * b.height];
  }

  step(dt) {
    this.ruck *= Math.exp(-dt * 9);
    if (this.stopp > 0) (this.stopp -= dt), (dt *= 0.08);
    this.t += dt;
    this.tweens = this.tweens.filter((w) => {
      w.t += dt;
      const k = Math.min(1, w.t / w.dur);
      w.fn(k);
      if (k === 1) w.done?.();
      return k < 1;
    });
    const { rand: r, randZiel: z } = this;
    if (r !== z) {
      const k = 1 - Math.exp(-dt * 9), nah = Math.abs(z.oben - r.oben) + Math.abs(z.unten - r.unten) + Math.abs(z.links - r.links) < 1;
      this.rand = nah ? z : { oben: r.oben + (z.oben - r.oben) * k, unten: r.unten + (z.unten - r.unten) * k, links: r.links + (z.links - r.links) * k };
      this.ausschnitt();
    }
    this.tick?.(this.t, dt);
  }
  render() {
    if (!this.scene) return;
    if (this.ruck < 0.004) return this.gl.render(this.scene, this.cam);
    hilf.copy(this.cam.position);
    this.cam.position.x += (Math.random() - 0.5) * 2 * this.ruck;
    this.cam.position.y += (Math.random() - 0.5) * 2 * this.ruck;
    this.gl.render(this.scene, this.cam);
    this.cam.position.copy(hilf);
  }
  tween(dur, fn) {
    if (!this.ok || !this.el) return Promise.resolve();
    return new Promise((done) => this.tweens.push({ t: 0, dur: reduced ? 0.01 : dur, fn, done }));
  }
  sunAt(v) {
    this.sun.position.set(v.x + 5, v.y + 11, v.z + 7);
    this.sun.target.position.copy(v);
  }

  /* Figur auf einem Podest, mit dem Finger drehbar */
  avatar(el, look, { themeId = 'insel', spin = true } = {}) {
    let av, turn = 0.35, drag = null, jubel = 0, wirbel = 0;
    this.mount(el, (scene) => {
      const theme = THEMES[themeId];
      scene.background = new T.Color(theme.sky);
      const p = platform(theme);
      p.scale.setScalar(1.35);
      scene.add(p);
      av = makeAvatar(look);
      av.position.y = 0.1;
      scene.add(av);
      this.sunAt(new T.Vector3());
      this.cam.position.set(0, 2, 7.6);
      this.cam.lookAt(0.1, 1.15, 0);
      this.tick = (t) => {
        av.rotation.y = turn + wirbel + (spin && !drag ? Math.sin(t * 0.7) * 0.3 : 0);
        pose(av, t, { cheer: jubel });
      };
    });
    if (!this.ok) return { update() {}, jubel() {} };
    if (spin) {
      el.onpointerdown = (e) => (drag = e.clientX);
      el.onpointermove = (e) => { if (drag !== null) turn += (e.clientX - drag) * 0.012, (drag = e.clientX); };
      el.onpointerup = el.onpointerleave = () => (drag = null);
    }
    return {
      update: (next) => {
        this.scene.remove(av);
        av = makeAvatar(next);
        av.position.y = 0.1;
        this.scene.add(av);
        av.setMood('happy');
        this.tween(0.45, (k) => (av.position.y = 0.1 + Math.sin(k * Math.PI) * 0.6));
      },
      // Freudensprung mit Drehung, wenn etwas gekauft wurde
      jubel: () => this.tween(1.1, (k) => {
        const e = Math.min(1, k / 0.6);
        wirbel = e < 1 ? ease(e) * Math.PI * 2 : 0;
        av.position.y = 0.1 + Math.sin(e * Math.PI) * 0.8;
        jubel = k < 0.8 ? Math.min(1, k * 6) : (1 - k) * 5;
      }),
    };
  }

  /* Hüpf-Parcours: jede gelöste Aufgabe bringt die Figur eine Plattform weiter */
  course(el, look, themeId, steps) {
    let av, w, at = 0, air = 0, cheer = 0;
    const camPos = new T.Vector3(), focus = new T.Vector3();
    const aim = (dt) => {
      const wide = this.cam.aspect > 1.5;
      camPos.set(av.position.x * 0.5 + (wide ? 4.6 : 3.6), focus.y + 3.4, av.position.z + (wide ? 6.2 : 7.6));
      const k = dt === 1 ? 1 : 1 - Math.exp(-dt * 4);
      this.cam.position.lerp(camPos, k);
      this.look.lerp(new T.Vector3(av.position.x * 0.6, focus.y + 1, av.position.z - 1.8), k);
      this.cam.lookAt(this.look);
      this.sunAt(av.position);
    };
    this.mount(el, (scene) => {
      w = makeWorld(themeId, steps);
      scene.add(w.world);
      scene.background = new T.Color(w.theme.sky);
      scene.fog = new T.Fog(w.theme.fog, 16, 52);
      av = makeAvatar(look);
      av.position.copy(w.platforms[0].position).y += 0.08;
      av.rotation.y = Math.PI - 0.5;
      focus.copy(av.position);
      scene.add(av);
      this.figur = av;
      aim(1);
      this.tick = (t, dt) => {
        pose(av, t, { air, cheer });
        w.coins.forEach((c, i) => c && ((c.rotation.y = t * 2.4 + i), (c.position.y = w.platforms[i].position.y + 1 + Math.sin(t * 2 + i) * 0.1)));
        w.clouds.forEach((c, i) => (c.position.x += dt * (0.2 + (i % 3) * 0.1), c.position.x > 20 && (c.position.x = -20)));
        w.pokal.rotation.y = t;
        aim(dt);
      };
    });
    if (!this.ok) return { hop: async () => {}, oops: async () => {}, finish: async () => {} };
    return {
      hop: async (withCoin = true) => {
        if (at >= steps) return;
        const from = av.position.clone(), to = w.platforms[++at].position.clone();
        to.y += 0.08;
        const coin = w.coins[at];
        av.setMood('happy');
        await this.tween(0.62, (k) => {
          const e = ease(k);
          av.position.lerpVectors(from, to, e).y += Math.sin(k * Math.PI) * 1.5;
          focus.lerpVectors(from, to, e);
          air = Math.sin(k * Math.PI);
          if (k > 0.75 && coin && withCoin) coin.scale.setScalar(Math.max(0.01, (1 - k) * 4));
        });
        air = 0;
        if (coin && withCoin) this.scene?.remove(coin), (w.coins[at] = null);
        const p = w.platforms[at];
        this.tween(0.35, (k) => {
          const d = Math.sin(k * Math.PI) * -0.18;
          p.position.y = p.base + d;
          av.position.y = to.y + d;
        }).then(() => av.setMood('calm'));
      },
      oops: async () => {
        av.setMood('oops');
        const p = w.platforms[at];
        await this.tween(0.5, (k) => {
          const s = Math.sin(k * Math.PI * 5) * (1 - k);
          p.rotation.z = s * 0.09;
          av.head.rotation.y = s * 0.7;
        });
        av.setMood('calm');
      },
      finish: async (happy) => {
        const from = av.rotation.y;
        if (happy) av.setMood('happy');
        await this.tween(0.5, (k) => {
          av.rotation.y = from + (0.45 - from) * ease(k);
          cheer = happy ? k : 0;
        });
      },
    };
  }
}

export const stage = new Stage();
