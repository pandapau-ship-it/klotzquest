// Die Mathe-Stadt: ein Stadtteil je Welt, dazu der Master-Turm in der Mitte. Unfertiges steht grau da.
import * as T from '../vendor/three.js';
import { stage, DECO, box, cyl, group } from './stage.js';

const an = (m, x, y, z, ry = 0) => (m.position.set(x, y, z), (m.rotation.y = ry), m);
const mal = (m, s) => (m.scale.setScalar(s), m);
const reihe = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
// Was sich von selbst bewegt, wird nicht mit dem Rest verschmolzen.
const frei = (obj, regt) => ((obj.regt = regt), obj);

/* ---------- Bausteine ---------- */

// Hochhaus mit leuchtenden Fenstern an Vorder- und Rückseite und den Seiten
function haus(w, h, d, wand, dach, { fenster = '#ffe48a', spalten = 3, etage = 0.62, r = 0.05 } = {}) {
  const g = group(box(w, h, d, wand, 0, h / 2, 0, r), box(w + 0.16, 0.16, d + 0.16, dach, 0, h + 0.04, 0, 0.04));
  const n = Math.floor((h - 0.5) / etage), s = (w - 0.2) / spalten, sd = Math.max(1, Math.round((d - 0.2) / s));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < spalten; x++) {
      const an1 = (x * 7 + y * 5) % 4 ? 0.75 : 0, f = an1 ? fenster : '#3c4a68';
      for (const v of [1, -1]) g.add(box(s * 0.58, etage * 0.55, 0.04, f, (x - (spalten - 1) / 2) * s, 0.55 + y * etage, v * (d / 2 + 0.01), 0.01, an1));
    }
    for (let x = 0; x < sd; x++) for (const v of [1, -1]) g.add(box(0.04, etage * 0.55, s * 0.58, (x + y) % 3 ? fenster : '#3c4a68', v * (w / 2 + 0.01), 0.55 + y * etage, (x - (sd - 1) / 2) * s, 0.01, (x + y) % 3 ? 0.75 : 0));
  }
  return g;
}
// Kleines Haus mit Spitzdach
const huette = (wand, dach, s = 1) => mal(group(box(1.3, 1.1, 1.2, wand, 0, 0.55), an(cyl(0.02, 1.08, 0.8, dach, 0, 1.5, 0, 4), 0, 1.5, 0, Math.PI / 4), box(0.34, 0.6, 0.06, '#6b4226', -0.28, 0.32, 0.61, 0.02), box(0.32, 0.32, 0.06, '#ffe48a', 0.3, 0.66, 0.61, 0.02, 0.7), box(0.22, 0.6, 0.22, '#c9ced9', 0.36, 1.66, -0.2, 0.03)), s);
const fahne = (c, h = 1.4) => {
  const tuch = box(0.6, 0.36, 0.04, c, 0.32, 0, 0, 0.01), halter = group(tuch);
  halter.position.y = h - 0.2;
  return group(box(0.06, h, 0.06, '#ffffff', 0, h / 2, 0, 0.01), frei(halter, (t) => (halter.rotation.y = Math.sin(t * 2.4 + h) * 0.35)));
};
const platte = (oben, seite) => group(box(6.5, 0.34, 6.1, oben, 0, -0.17, 0, 0.12), box(6.1, 0.7, 5.7, seite, 0, -0.66, 0, 0.16), ...reihe(30, (i) => cyl(0.12, 0.12, 0.07, oben, ((i % 6) - 2.5) * 1.05, 0.03, (Math.floor(i / 6) - 2) * 1.15, 10)));

/* ---------- Stadtteile je Thema, jeweils etwa 6 × 6 groß, Vorderseite nach vorne ---------- */

const TEILE = {
  // Hafenviertel mit Leuchtturm
  insel: () => {
    const licht = group(box(3, 0.16, 0.3, '#fff3b8', 1.5, 0, 0, 0.05, 1));
    const boot = group(box(1.2, 0.34, 0.6, '#ff4d4d', 0, 0.1, 0, 0.12), box(0.06, 1.1, 0.06, '#ffffff', 0, 0.7), box(0.62, 0.7, 0.04, '#ffffff', 0.34, 0.76, 0, 0.02));
    return [platte('#5fd35a', '#a9713f'), box(3, 0.1, 1.9, '#3fb4f0', 1.6, 0.03, 2, 0.04), box(0.5, 0.16, 1.7, '#c98a5a', 0.2, 0.12, 2, 0.03),
      an(cyl(0.42, 0.62, 3.6, '#ffffff', 0, 0, 0, 14), -2.3, 1.8, -1.5), an(cyl(0.52, 0.56, 0.6, '#ff4d4d', 0, 0, 0, 14), -2.3, 1.2, -1.5), an(cyl(0.45, 0.49, 0.6, '#ff4d4d', 0, 0, 0, 14), -2.3, 2.7, -1.5), an(cyl(0.38, 0.38, 0.5, '#ffe48a', 0, 0, 0, 12, 1), -2.3, 3.85, -1.5), an(cyl(0.05, 0.56, 0.5, '#ff4d4d', 0, 0, 0, 12), -2.3, 4.35, -1.5), frei(an(licht, -2.3, 3.85, -1.5), (t) => (licht.rotation.y = t * 0.9)),
      an(huette('#ffd84a', '#e0533d'), -0.6, 0, -1.8), an(huette('#8fd0ff', '#3b6fc4', 1.15), 1, 0, -1.7), an(huette('#ff9ed2', '#b0406f', 0.95), 2.5, 0, -1.5), an(huette('#ffffff', '#2f9a4c', 0.95), -2.2, 0, 1),
      frei(an(boot, 1.9, 0.1, 2.05, 0.3), (t) => ((boot.position.y = 0.1 + Math.sin(t * 1.8) * 0.06), (boot.rotation.z = Math.sin(t * 1.4) * 0.07))), an(mal(DECO.palm(), 0.75), -0.8, 0, 1.4), an(mal(DECO.palm(), 0.6), 2.9, 0, 0.4), an(mal(DECO.tree(), 0.55), -2.8, 0, 2.4)];
  },
  // Fabrikviertel mit Kran und dampfenden Schloten
  fabrik: () => {
    const rauch = reihe(6, (i) => box(0.5, 0.5, 0.5, '#ffffff', 0, 0, 0, 0.16));
    const rad = group(cyl(0.72, 0.72, 0.24, '#ffc533', 0, 0, 0, 20), cyl(0.3, 0.3, 0.3, '#5d6472', 0, 0, 0, 12), ...reihe(8, (i) => an(box(0.26, 0.26, 0.24, '#ffc533', 0, 0, 0, 0.04), Math.cos(i * 0.785) * 0.8, 0, Math.sin(i * 0.785) * 0.8, -i * 0.785)));
    rad.rotation.x = Math.PI / 2;
    const arm = group(box(3, 0.2, 0.2, '#ffc533', 0.9, 0, 0, 0.03), box(0.6, 0.4, 0.4, '#5d6472', -0.7, 0, 0, 0.05), box(0.04, 1.2, 0.04, '#20222b', 2.1, -0.6, 0, 0.01), box(0.6, 0.5, 0.6, '#c98a45', 2.1, -1.4, 0, 0.04));
    const lage = [[-2, 4.1, -1.6], [-1.1, 3.6, -1.6]];
    return [platte('#ffa22e', '#5d6472'), an(box(3.2, 1.9, 2.2, '#c8563b', 0, 0, 0, 0.06), -1.2, 0.95, -1.4), ...reihe(3, (i) => an(cyl(0.02, 0.76, 0.6, '#8f3b28', 0, 0, 0, 4), -2.2 + i, 2.15, -0.9, Math.PI / 4)), ...reihe(4, (i) => box(0.46, 0.6, 0.06, '#ffe48a', -2.35 + i * 0.78, 1.15, -0.28, 0.02, 0.8)),
      cyl(0.24, 0.32, 3.2, '#e8e2d6', -2, 2.2, -1.9), cyl(0.26, 0.26, 0.3, '#ff4d4d', -2, 3.6, -1.9), cyl(0.22, 0.3, 2.7, '#e8e2d6', -1.1, 1.95, -1.9), cyl(0.24, 0.24, 0.3, '#ff4d4d', -1.1, 3.1, -1.9),
      ...rauch.map((m, i) => frei(m, (t) => { const k = (t * 0.22 + i / 6) % 1, [x, y, z] = lage[i % 2]; m.position.set(x + k * 0.9, y + k * 1.9, z - 0.2); m.scale.setScalar(0.35 + k * 0.9 * (1 - k * 0.5)); })),
      frei(an(rad, 0.2, 1.7, -0.1), (t) => (rad.rotation.y = t * 0.8)), box(0.3, 4.3, 0.3, '#ffc533', 2.1, 2.15, -1.2, 0.03), frei(an(arm, 2.1, 4.2, -1.2), (t) => (arm.rotation.y = 0.9 + Math.sin(t * 0.4) * 0.7)),
      an(haus(1.5, 1.5, 1.3, '#4b7fb8', '#2f569b', { spalten: 2 }), 1.7, 0, 1.4), an(mal(DECO.crate(), 0.6), -0.2, 0, 1.6), an(mal(DECO.crate(), 0.5), -1.2, 0, 2), an(cyl(0.55, 0.55, 1.3, '#aeb7c9', 0, 0, 0, 18), -2.4, 0.65, 1.3), an(cyl(0.05, 0.6, 0.35, '#7c8699', 0, 0, 0, 18), -2.4, 1.45, 1.3)];
  },
  // Hochhäuser mit Lichtern
  turm: () => {
    const strahl = box(0.16, 0.9, 0.16, '#5cf2ff', 0, 0, 0, 0.04, 1);
    return [platte('#8d6bff', '#4630a3'), an(haus(1.7, 5.6, 1.6, '#3a2a8c', '#8d6bff'), 0, 0, -1.5), an(haus(1.1, 0.9, 1, '#4c39ad', '#b79bff', { spalten: 2 }), 0, 5.7, -1.5), frei(an(strahl, 0, 7.1, -1.5), (t) => strahl.scale.setScalar(0.85 + Math.abs(Math.sin(t * 2.4)) * 0.4)),
      an(haus(1.4, 3.9, 1.4, '#5b3fc0', '#ff6fb5', { fenster: '#ff9ed2' }), -2.1, 0, -1), an(haus(1.4, 4.6, 1.4, '#2a4fa8', '#5cf2ff', { fenster: '#8be9ff' }), 2.1, 0, -1.2), an(haus(1.3, 2.3, 1.2, '#7a4fd8', '#ffd84a', { spalten: 2 }), -1.3, 0, 1.2), an(haus(1.2, 1.7, 1.2, '#3a2a8c', '#5cf2ff', { spalten: 2, fenster: '#8be9ff' }), 1.5, 0, 1.3),
      an(mal(DECO.lamp(), 0.6), 0.1, 0, 2.2), an(mal(DECO.lamp(), 0.6), -2.7, 0, 2.3), an(mal(DECO.lamp(), 0.6), 2.8, 0, 2.3)];
  },
  // Eispalast mit Brücke
  eis: () => {
    const turm = (h) => group(cyl(0.44, 0.5, h, '#dff6ff', 0, h / 2, 0, 10), cyl(0.02, 0.62, 1, '#3f9fd8', 0, h + 0.5, 0, 10), box(0.22, 0.44, 0.06, '#5cd4ff', 0, h * 0.62, 0.47, 0.02, 0.7), box(0.12, 0.12, 0.12, '#ffffff', 0, h + 1.05, 0, 0.04, 0.8));
    return [platte('#ffffff', '#7cc8ea'), box(6.5, 0.1, 1.5, '#57b8e0', 0, 0.04, 1.5, 0.04), an(turm(3.4), -2, 0, -1.7), an(turm(3.4), 2, 0, -1.7), an(turm(4.6), 0, 0, -2), box(3.4, 1.7, 1.1, '#bfeaff', 0, 0.85, -1.7, 0.08), box(0.8, 1.1, 0.1, '#2f7fb5', 0, 0.55, -1.12, 0.05), ...reihe(5, (i) => box(0.36, 0.3, 1.2, '#ffffff', -1.4 + i * 0.7, 1.85, -1.7, 0.05)),
      // Bogenbrücke über das Eiswasser
      ...reihe(9, (i) => { const x = (i - 4) * 0.36; return box(1.1, 0.2, 0.42, '#d8f4ff', 0, 0.72 - x * x * 0.24, 1.5 + x, 0.04); }), ...[-0.55, 0.55].flatMap((s) => reihe(5, (i) => { const z = (i - 2) * 0.62; return box(0.1, 0.4, 0.1, '#3f9fd8', s, 1 - z * z * 0.24, 1.5 + z, 0.02); })),
      an(mal(DECO.ice(), 0.7), 2.4, 0, 2.5), an(mal(DECO.pine(), 0.75), -2.7, 0, 0.1), an(mal(DECO.pine(), 0.65), 2.8, 0, 0), an(mal(DECO.pine(), 0.6), -2.6, 0, 2.6),
      group(box(0.6, 0.56, 0.56, '#ffffff', -1.6, 0.28, 0.1, 0.22), box(0.42, 0.4, 0.4, '#ffffff', -1.6, 0.72, 0.1, 0.16), box(0.08, 0.08, 0.26, '#ff8a2b', -1.6, 0.72, 0.36, 0.02))];
  },
  // Jahrmarkt aus Süßigkeiten mit Riesenrad
  zucker: () => {
    const farben = ['#ff4d88', '#6fe0ff', '#ffd84a', '#7ee08a', '#b79bff', '#ff8a2b', '#ff4d88', '#6fe0ff'];
    const reifen = new T.Mesh(new T.TorusGeometry(1.75, 0.09, 6, 32), box(0.1, 0.1, 0.1, '#ffffff').material);
    const gondeln = farben.map((f) => group(box(0.5, 0.42, 0.42, f, 0, -0.26, 0, 0.12), box(0.56, 0.08, 0.48, '#ffffff', 0, 0, 0, 0.03)));
    const rad = group(reifen, ...reihe(4, (i) => { const s = box(3.5, 0.07, 0.07, '#ffd3ea', 0, 0, 0, 0.02); s.rotation.z = (i * Math.PI) / 4; return s; }), cyl(0.2, 0.2, 0.3, '#ff4d88'), ...gondeln);
    rad.children[5].rotation.x = Math.PI / 2;
    const donut = new T.Mesh(new T.TorusGeometry(0.5, 0.24, 8, 20), box(0.1, 0.1, 0.1, '#ff8fc4').material);
    return [platte('#fff3c9', '#ff77b7'), frei(an(rad, 1.3, 2.5, -1.2), (t) => { rad.rotation.z = t * 0.35; gondeln.forEach((g, i) => { const w = (i * Math.PI) / 4; g.position.set(Math.cos(w) * 1.75, Math.sin(w) * 1.75, 0); g.rotation.z = -t * 0.35; }); }),
      ...[-0.5, 0.5].flatMap((z) => [-1, 1].map((s) => { const b = box(0.14, 2.8, 0.14, '#ff4d88', 1.3 + s * 0.6, 1.25, -1.2 + z, 0.03); b.rotation.z = s * 0.45; return b; })),
      box(1.9, 1.5, 1.5, '#ffffff', -1.8, 0.75, -1.4, 0.12), ...reihe(5, (i) => box(0.39, 0.16, 0.7, i % 2 ? '#ffffff' : '#ff4d88', -2.58 + i * 0.39, 1.35, -0.4, 0.03)), box(1.1, 0.6, 0.06, '#ffe48a', -1.8, 0.8, -0.62, 0.03, 0.7), an(donut, -1.8, 2.15, -1.3),
      box(1.4, 0.8, 1.2, '#b87a4a', -0.9, 0.4, 1.5, 0.12), box(1.44, 0.3, 1.24, '#ff9ed2', -0.9, 0.9, 1.5, 0.1), box(0.9, 0.44, 0.8, '#fff0f7', -0.9, 1.24, 1.5, 0.14), box(0.26, 0.26, 0.26, '#ff2e4d', -0.9, 1.58, 1.5, 0.11),
      an(mal(DECO.lolly(), 0.75), 2.7, 0, 1.5), an(mal(DECO.lolly(), 0.6), -2.8, 0, 0.7), an(mal(DECO.candy(), 0.6), 1.2, 0, 1.9)];
  },
  // Vulkan mit Drachenburg
  vulkan: () => {
    const funken = reihe(7, (i) => box(0.2, 0.2, 0.2, i % 2 ? '#ffb52e' : '#ff5a1f', 0, 0, 0, 0.04, 1));
    return [platte('#57505e', '#352f3d'), cyl(0.75, 2.5, 3.6, '#40343f', 0.9, 1.8, -1, 9), cyl(0.78, 0.92, 0.3, '#ff6a1f', 0.9, 3.55, -1, 9, 1), ...[[0.2, 0.9, 0.25], [1.5, 0.6, 0.5], [2.2, 0.8, -0.4]].map(([x, l, z]) => { const s = box(0.3, 2.4 * l, 0.14, '#ff7a2b', x, 2.4 - l * 0.6, z - 0.1, 0.04, 1); s.rotation.x = -0.45; return s; }),
      ...funken.map((m, i) => frei(m, (t) => { const k = (t * 0.45 + i / 7) % 1, w = i * 2.4; m.position.set(0.9 + Math.cos(w) * k * 1.3, 3.7 + Math.sin(k * Math.PI) * 1.7 - k * 0.4, -1 + Math.sin(w) * k * 1.3); m.scale.setScalar(1.2 - k); })),
      box(3, 0.12, 0.8, '#ff6a1f', 0.6, 0.05, 1.9, 0.04, 0.9),
      ...[[-2.5, -1.9, 2.6], [-1, -2.1, 2.2], [-2.5, 0.1, 2.1]].flatMap(([x, z, l]) => [box(0.9, l, 0.9, '#6a5f74', x, l / 2, z, 0.06), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(0.26, 0.26, 0.26, '#6a5f74', x + a * 0.3, l + 0.1, z + b * 0.3, 0.03))), box(0.24, 0.4, 0.05, '#ffb52e', x, l * 0.65, z + 0.46, 0.02, 1)]), box(1.3, 1.4, 0.5, '#5a5063', -1.75, 0.7, -2, 0.04), box(0.5, 1.4, 1.4, '#5a5063', -2.5, 0.7, -0.9, 0.04),
      an(fahne('#ff4d4d', 1.3), -2.5, 2.6, -1.9), an(mal(DECO.spike(), 0.5), 2.6, 0, 1.8), an(mal(DECO.spike(), 0.4), -1.2, 0, 1.2), an(mal(DECO.spike(), 0.5), -2.6, 0, 2.4)];
  },
};
TEILE.arena = TEILE.insel;

// Platz in der Mitte mit dem Master-Turm
function platz() {
  const krone = group(cyl(0.62, 0.5, 0.36, '#ffc533', 0, 0, 0, 10, 0.35), ...reihe(5, (i) => cyl(0.02, 0.16, 0.44, '#ffe48a', Math.cos(i * 1.257) * 0.5, 0.34, Math.sin(i * 1.257) * 0.5, 6, 0.4)), box(0.3, 0.3, 0.3, '#ff4d88', 0, 0.42, 0, 0.1, 0.6));
  return [box(6.1, 0.34, 6.1, '#e8d9b0', 0, -0.17, 0, 0.12), box(5.8, 0.7, 5.8, '#a9713f', 0, -0.66, 0, 0.16), cyl(2.3, 2.3, 0.14, '#f7ecc9', 0, 0.06, 0, 28), cyl(1.7, 1.8, 0.4, '#ffffff', 0, 0.3, 0, 12), box(2, 2.4, 2, '#fdf6e2', 0, 1.6, 0, 0.08), box(2.2, 0.2, 2.2, '#ffc533', 0, 2.85, 0, 0.05, 0.2), box(1.5, 2, 1.5, '#fdf6e2', 0, 3.9, 0, 0.08), box(1.7, 0.2, 1.7, '#ffc533', 0, 4.95, 0, 0.05, 0.2), box(1, 1.2, 1, '#fdf6e2', 0, 5.6, 0, 0.08), box(1.2, 0.18, 1.2, '#ffc533', 0, 6.25, 0, 0.05, 0.2),
    box(0.7, 1.1, 0.06, '#6b4226', 0, 1, 1.02, 0.05), ...[-0.62, 0.62].map((x) => box(0.34, 0.7, 0.06, '#8be9ff', x, 1.8, 1.02, 0.03, 0.7)), ...[-0.38, 0.38].map((x) => box(0.3, 0.8, 0.06, '#8be9ff', x, 3.9, 0.77, 0.03, 0.7)), box(0.36, 0.6, 0.06, '#ffe48a', 0, 5.6, 0.52, 0.03, 0.8),
    frei(an(krone, 0, 6.75, 0), (t) => ((krone.rotation.y = t * 0.7), (krone.position.y = 6.75 + Math.sin(t * 1.7) * 0.1))), ...[-2.3, 2.3].flatMap((x) => [an(fahne('#ff4d88', 1.8), x, 0, 2.3), an(mal(DECO.tree(), 0.5), x, 0, -2.2)]), an(mal(DECO.lamp(), 0.5), -1.3, 0, 2.5), an(mal(DECO.lamp(), 0.5), 1.3, 0, 2.5)];
}

/* ---------- Verschmelzen: aus vielen Klötzen werden zwei Zeichenaufrufe ---------- */

const matt = new T.MeshLambertMaterial({ vertexColors: true }), hell = new T.MeshBasicMaterial({ vertexColors: true });
const farbe = new T.Color();
function toene(c, grau) {
  farbe.copy(c);
  if (grau) {
    const l = farbe.r * 0.3 + farbe.g * 0.59 + farbe.b * 0.11;
    farbe.setScalar(0.1 + l * 0.32);
  }
  return farbe;
}
export function verschmelze(g, grau = false, still = false) {
  if (still) g.traverse((o) => o.regt?.(1.4)); // in einer schönen Stellung anhalten
  g.updateMatrixWorld(true);
  const topf = [[], []], bleibt = [];
  const sammle = (o) => {
    if (o.regt && !grau && !still) return bleibt.push(o);
    if (o.isMesh) topf[!grau && o.material.emissiveIntensity > 0.3 && o.material.emissive?.getHex() ? 1 : 0].push(o);
    o.children.slice().forEach(sammle);
  };
  g.children.forEach(sammle);
  const raus = group();
  // Bewegtes behält seinen Platz im Stadtteil.
  for (const o of bleibt) {
    const halter = o.parent === g ? group() : o.parent.clone(false);
    if (o.parent !== g) o.parent.matrixWorld.decompose(halter.position, halter.quaternion, halter.scale);
    halter.add(o);
    raus.add(halter);
  }
  topf.forEach((meshes, i) => {
    if (!meshes.length) return;
    const pos = [], nor = [], col = [];
    for (const m of meshes) {
      const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
      toene(m.material.color, grau);
      for (const v of geo.attributes.position.array) pos.push(v);
      for (const v of geo.attributes.normal.array) nor.push(v);
      for (let k = 0; k < geo.attributes.position.count; k++) col.push(farbe.r, farbe.g, farbe.b);
      geo.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const m = new T.Mesh(geo, i ? hell : matt);
    m.castShadow = !i;
    m.receiveShadow = !i;
    m.eigen = true; // gehört nur dieser Szene und wird mit ihr weggeräumt
    raus.add(m);
  });
  return raus;
}

/** Ein Stadtteil. Grau, solange die Welt nicht fertig ist. */
export const stadtteil = (theme, grau, still) => verschmelze(group(...TEILE[theme]()), grau, still);
export const masterTurm = (grau) => verschmelze(group(...platz()), grau);
/** Dieselben Teile einzeln, damit sie nacheinander aufploppen können. Das erste Teil ist der Boden. */
export const bauteile = (theme) => (theme ? TEILE[theme]() : platz());

/* ---------- Anordnung ---------- */

// Breit: alles nebeneinander wie eine Skyline. Sonst im Kreis um den Platz.
export function plan(n, breit) {
  if (breit) {
    const m = Math.ceil(n / 2);
    return { mitte: [0, 0, 0], teile: reihe(n, (i) => [(i < m ? i - m : i - m + 1) * 6.75, 0, Math.abs(i < m ? i - m : i - m + 1) % 2 ? 0.7 : -0.7]), w: (n + 1) * 6.75, h: 8.4 };
  }
  const reihen = Math.ceil(n / 6);
  return { mitte: [0, 0, 0], teile: reihe(n, (i) => { const w = Math.PI * (1 + ((i % 6) + 0.5) / 3), r = 8.3 * (1 + Math.floor(i / 6)); return [Math.cos(w) * r, 0, Math.sin(w) * r * 0.98]; }), w: 24.5 * reihen, h: 18.5 * reihen };
}

export function himmel(scene, oben = '#4fb8ff', unten = '#d3f0ff') {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const x = c.getContext('2d'), v = x.createLinearGradient(0, 0, 0, 128);
  v.addColorStop(0, oben), v.addColorStop(1, unten);
  (x.fillStyle = v), x.fillRect(0, 0, 4, 128);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  scene.background = t;
}
export function wolken(scene, n, weit, y = 10, tiefe = -14) {
  return reihe(n, (i) => {
    const w = group(box(3.4, 0.8, 1.5, '#ffffff', 0, 0, 0, 0.3), box(1.9, 0.9, 1.3, '#ffffff', 0.4, 0.55, 0, 0.3));
    w.traverse((m) => (m.castShadow = m.receiveShadow = false));
    w.position.set(((i * 0.618) % 1) * weit * 2 - weit, y + ((i * 13) % 5) * 0.8, tiefe - ((i * 7) % 6) * 2);
    scene.add(w);
    return w;
  });
}

/** Stellt die ganze Stadt auf. `farbig` sagt je Stadtteil, ob er schon steht. Gibt die Plätze zurück. */
export function stelleAuf(scene, themen, farbig, turmFertig, breit) {
  const p = plan(themen.length, breit);
  const wasser = box(400, 0.3, breit ? 90 : 400, '#2f9fe6', 0, -1.25, breit ? -20 : 0, 0.05);
  wasser.castShadow = false;
  scene.add(wasser);
  const setze = (g, [x, y, z]) => (g.position.set(x, y, z), scene.add(g), g);
  const strassen = p.teile.map(([x, , z]) => {
    const s = box(Math.hypot(x, z), 0.3, 1.3, '#5d6472', x / 2, -0.32, z / 2, 0.05);
    s.rotation.y = -Math.atan2(z, x);
    return s;
  });
  if (!breit) scene.add(verschmelze(group(...strassen)));
  const teile = themen.map((t, i) => setze(stadtteil(t, !farbig[i]), p.teile[i]));
  const mitte = setze(masterTurm(!turmFertig), p.mitte);
  return { ...p, teile, plaetze: p.teile, mitte, setze };
}
export const regen = (g, t) => g.traverse((o) => o.regt?.(t));

// Foto der Stadt für die Startseite. So bleibt die eine 3D-Bühne für die Spielfigur frei.
let foto = { key: '', bild: null };
export function stadtFoto(el, themen, farbig, turmFertig) {
  const w = el.clientWidth, h = el.clientHeight, breit = w / h > 2.4;
  const key = [w, h, themen, farbig, turmFertig].join();
  if (foto.key !== key && stage.ok) {
    stage.mount(el, (scene) => {
      himmel(scene, '#38a6f5', '#c9ecff');
      const s = stelleAuf(scene, themen, farbig, turmFertig, breit);
      wolken(scene, 9, breit ? 34 : 18, breit ? 7 : 9, breit ? -10 : -16);
      scene.traverse((o) => o.regt?.(2.3));
      kamera(s, breit, w / h);
    });
    stage.pause();
    stage.render();
    const c = document.createElement('canvas');
    c.width = stage.canvas.width;
    c.height = stage.canvas.height;
    c.getContext('2d').drawImage(stage.canvas, 0, 0);
    stage.unmount();
    foto = { key, bild: c };
  }
  return foto.bild;
}
export function kamera({ w, h }, breit, aspect, turn = 0) {
  const cam = stage.cam, tan = Math.tan((cam.fov * Math.PI) / 360);
  const mitte = breit ? [0, 2.9, 0] : [0, 0.6, 2], weit = Math.max(h / 2 / tan, w / 2 / (tan * aspect)) + (breit ? 3.4 : 1);
  const hoch = breit ? 0.16 : 0.62;
  cam.position.set(Math.sin(turn) * Math.cos(hoch) * weit + mitte[0], Math.sin(hoch) * weit + mitte[1], Math.cos(turn) * Math.cos(hoch) * weit + mitte[2]);
  cam.lookAt(...mitte);
  const s = stage.sun, r = breit ? 27 : 15;
  if (s.shadow.camera.right !== r) Object.assign(s.shadow.camera, { left: -r, right: r, top: 14, bottom: -14, far: 80 }), s.shadow.camera.updateProjectionMatrix(), s.shadow.mapSize.set(2048, 2048);
  s.position.set(9, 20, 14);
  s.target.position.set(0, 0, 0);
}
