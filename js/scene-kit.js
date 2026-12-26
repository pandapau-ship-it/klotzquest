// Gemeinsame Bausteine der Spielszenen: Kamera, Kulisse, Figur, Konfetti.
import * as T from '../vendor/three.js';
import { stage, THEMES, DECO, box, group, makeAvatar } from './stage.js';

export { BUNT } from './effekte.js';
import { BUNT } from './effekte.js';
export const ease = (x) => 1 - (1 - x) ** 3;
export const huepf = (k) => Math.sin(k * Math.PI);
export const V = (x, y, z) => new T.Vector3(x, y, z);

// Kamera so weit weg, dass ein Bereich von w × h ins Bild passt, egal ob hoch- oder querformatig.
export function rahmen(mitte, w, h, dir) {
  const tan = Math.tan((stage.cam.fov * Math.PI) / 360);
  const weit = Math.max(h / 2 / tan, w / 2 / (tan * stage.cam.aspect));
  stage.cam.position.copy(dir).normalize().multiplyScalar(weit).add(mitte);
  stage.cam.lookAt(mitte);
}

export function kulisse(scene, themeId) {
  const theme = THEMES[themeId];
  scene.background = new T.Color(theme.sky);
  scene.fog = new T.Fog(theme.fog, 24, 70);
  const see = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshLambertMaterial({ color: theme.floor, emissive: theme.floor, emissiveIntensity: themeId === 'vulkan' ? 0.5 : 0 }));
  see.rotation.x = -Math.PI / 2;
  see.position.set(0, -5, -20);
  scene.add(see);
  for (let i = 0; i < 9; i++) {
    const w = (i / 8) * Math.PI * 0.9 + 0.05 * Math.PI, r = 11 + (i % 3) * 3;
    const insel = group(box(3, 0.4, 3, theme.top, 0, -0.2, 0, 0.12), box(2.6, 1, 2.6, theme.side, 0, -0.8, 0, 0.16), DECO[theme.deco[i % theme.deco.length]]());
    insel.position.set(Math.cos(w) * r, -1.5 + (i % 2) * 0.6, -Math.sin(w) * r);
    scene.add(insel);
  }
  return theme;
}

export function held(scene, look, x, y, z, dreh = 0) {
  const av = makeAvatar({ ...look, pet: 'none' });
  av.position.set(x, y, z);
  av.rotation.y = dreh;
  scene.add(av);
  stage.figur = av; // hier sprühen die Sterne bei einer richtigen Antwort
  return av;
}

export function konfetti(ort, n = 36) {
  const scene = stage.scene;
  if (!scene) return;
  const teile = Array.from({ length: n }, (_, i) => {
    const m = box(0.2, 0.2, 0.05, BUNT[i % BUNT.length], ort.x, ort.y, ort.z, 0.02);
    m.v = V((Math.random() - 0.5) * 7, 4 + Math.random() * 5, (Math.random() - 0.5) * 5);
    scene.add(m);
    return m;
  });
  let alt = 0;
  stage.tween(2.2, (k) => {
    const dt = (k - alt) * 2.2;
    alt = k;
    for (const m of teile) m.v.y -= 9 * dt, m.position.addScaledVector(m.v, dt), (m.rotation.x += dt * 7), (m.rotation.z += dt * 5);
  }).then(() => scene.remove(...teile));
}

export const wackel = (obj, stark = 0.1) => stage.tween(0.5, (k) => (obj.rotation.z = Math.sin(k * Math.PI * 5) * (1 - k) * stark));
export async function schreck(av) {
  av.setMood('oops');
  await stage.tween(0.5, (k) => (av.head.rotation.y = Math.sin(k * Math.PI * 5) * (1 - k) * 0.6));
  av.setMood('calm');
}
