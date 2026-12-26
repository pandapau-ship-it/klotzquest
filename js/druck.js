// Bedruckte T-Shirts: Spruch und Motiv werden auf eine kleine Leinwand gemalt und vorne auf die Brust gelegt.
// Neues Shirt: hier einen Eintrag anlegen und in js/items.js unter SHIRTS mit Name und Preis anmelden.
import * as T from '../vendor/three.js';

const G = 256;
const kreis = (g, x, y, r, f) => (g.beginPath(), g.arc(x, y, r, 0, 7), (g.fillStyle = f), g.fill());
const form = (g, f, ...p) => (g.beginPath(), p.forEach(([x, y]) => g.lineTo(x, y)), g.closePath(), (g.fillStyle = f), g.fill());
const kasten = (g, f, x, y, w, h, r = 0) => (g.beginPath(), g.roundRect(x, y, w, h, r), (g.fillStyle = f), g.fill());
const verlauf = (g, ...f) => { const v = g.createLinearGradient(0, 0, G, G); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); g.fillStyle = v; g.fillRect(0, 0, G, G); };
const strahlen = (g, f, n = 12, x = 128, y = 128) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = a + Math.PI / n; form(g, f, [x, y], [x + Math.cos(a) * 260, y + Math.sin(a) * 260], [x + Math.cos(b) * 260, y + Math.sin(b) * 260]); } };
const zacken = (g, f, x, y, r1, r2, n) => form(g, f, ...Array.from({ length: n * 2 }, (_, i) => { const w = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 : r1; return [x + Math.cos(w) * r, y + Math.sin(w) * r]; }));
const blitz = (g, f, x, y, s) => form(g, f, [x + 14 * s, y - 44 * s], [x - 24 * s, y + 6 * s], [x - 3 * s, y + 6 * s], [x - 12 * s, y + 44 * s], [x + 26 * s, y - 10 * s], [x + 4 * s, y - 10 * s]);
const herz = (g, f, x, y, s) => (g.beginPath(), g.moveTo(x, y + 26 * s), g.bezierCurveTo(x - 48 * s, y - 6 * s, x - 22 * s, y - 40 * s, x, y - 14 * s), g.bezierCurveTo(x + 22 * s, y - 40 * s, x + 48 * s, y - 6 * s, x, y + 26 * s), (g.fillStyle = f), g.fill());
// Dicke Schrift mit Rand und hartem Schatten, passt sich der Breite an
function wort(g, text, y, { f = '#ffffff', rand = '#14161c', gross = 84, breit = 226, schief = 0, x = 128 } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(schief);
  g.font = `900 ${gross}px Montserrat, system-ui, sans-serif`;
  const s = Math.min(1, breit / g.measureText(text).width);
  g.scale(s, 1 - (1 - s) * 0.55);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  (g.strokeStyle = rand), (g.lineWidth = 17), g.strokeText(text, 0, 0), g.strokeText(text, 5, 7);
  (g.fillStyle = f), g.fillText(text, 0, 0);
  g.restore();
}

/** `stoff` färbt den Bauch, `arm` die Ärmel, `male` bedruckt die Brust */
export const DRUCK = {
  bigvibe: { stoff: '#7a2ff0', arm: '#ff4fa3', male: (g) => { verlauf(g, '#7a2ff0', '#ff4fa3', '#ffb13d'); strahlen(g, '#ffffff2e'); wort(g, 'BIG', 86, { f: '#ffe14d', gross: 104, schief: -0.09 }); wort(g, 'VIBE', 172, { gross: 100, schief: -0.09 }); } },
  boom: { stoff: '#ffc21f', arm: '#ff4d2e', male: (g) => { verlauf(g, '#ffd23d', '#ff9a1f'); zacken(g, '#ff3b2f', 128, 128, 124, 84, 11); zacken(g, '#fff6d0', 128, 128, 102, 70, 11); wort(g, 'BOOM!', 130, { f: '#ffd21f', gross: 74, breit: 204, schief: -0.12 }); } },
  levelup: { stoff: '#0f7a47', arm: '#7dff6b', male: (g) => { verlauf(g, '#12924f', '#0a5c3c'); form(g, '#7dff6b', [128, 12], [196, 84], [156, 84], [156, 134], [100, 134], [100, 84], [60, 84]); wort(g, 'LEVEL', 148, { gross: 74 }); wort(g, 'UP', 212, { f: '#d9ff5c', gross: 80, breit: 150 }); } },
  gameon: { stoff: '#15171f', arm: '#22e3ff', male: (g) => { verlauf(g, '#15171f', '#262a3d'); kasten(g, '#22e3ff', 48, 24, 160, 86, 42); kasten(g, '#15171f', 82, 46, 14, 42, 4); kasten(g, '#15171f', 68, 60, 42, 14, 4); kreis(g, 160, 78, 11, '#ff4fa3'); kreis(g, 184, 56, 11, '#ffd21f'); wort(g, 'GAME', 150, { f: '#22e3ff', rand: '#05060a', gross: 74 }); wort(g, 'ON', 214, { f: '#ff4fa3', rand: '#05060a', gross: 78, breit: 140 }); } },
  onfire: { stoff: '#1d1a22', arm: '#ff5a1f', male: (g) => { verlauf(g, '#1d1a22', '#3a1a1a'); for (const [f, y, h] of [['#ff3d1f', 256, 150], ['#ff8a1f', 256, 104], ['#ffd21f', 256, 58]]) form(g, f, [0, y], ...Array.from({ length: 11 }, (_, i) => [i * 25.6, y - (i % 2 ? h : h * 0.5) * (0.8 + ((i * 7) % 5) * 0.08)]), [256, y]); wort(g, 'ON', 78, { gross: 88, breit: 150 }); wort(g, 'FIRE', 158, { f: '#ffe14d', gross: 96 }); } },
  mathe: { stoff: '#1f6b4a', arm: '#c98a45', male: (g) => { verlauf(g, '#1f6b4a', '#175238'); g.font = '800 30px Montserrat, sans-serif'; g.fillStyle = '#ffffff59'; [['7×8', 14, 40], ['+', 196, 48], ['56', 190, 236], ['÷', 24, 238], ['=', 120, 30]].forEach(([t, x, y]) => g.fillText(t, x, y)); wort(g, 'MATHE', 100, { gross: 74 }); wort(g, 'BOSS', 176, { f: '#ffd21f', gross: 94 }); } },
  chill: { stoff: '#19a9e5', arm: '#ffffff', male: (g) => { verlauf(g, '#2fc4ff', '#1c7fe0'); kreis(g, 128, 78, 62, '#ffd84a'); kasten(g, '#14161c', 70, 56, 52, 34, 12); kasten(g, '#14161c', 134, 56, 52, 34, 12); kasten(g, '#14161c', 70, 54, 116, 10, 4); g.beginPath(), g.arc(128, 94, 24, 0.3, 2.84), (g.lineWidth = 7), (g.strokeStyle = '#14161c'), g.stroke(); wort(g, 'CHILL', 166, { gross: 76 }); wort(g, 'MAL', 222, { f: '#ffe14d', gross: 60, breit: 140 }); } },
  loading: { stoff: '#2a2f45', arm: '#5cf2ff', male: (g) => { verlauf(g, '#2a2f45', '#1a1d2c'); wort(g, 'COOL', 74, { f: '#5cf2ff', gross: 88 }); wort(g, 'LÄDT …', 140, { gross: 54, breit: 200 }); kasten(g, '#ffffff', 24, 180, 208, 44, 12); kasten(g, '#14161c', 32, 188, 192, 28, 6); for (let i = 0; i < 6; i++) kasten(g, '#7dff6b', 37 + i * 25, 193, 20, 18, 3); } },
  stark: { stoff: '#1c49c9', arm: '#ffd21f', male: (g) => { verlauf(g, '#2f6bff', '#1a37a8'); blitz(g, '#ffd21f', 128, 128, 2.9); wort(g, 'MEGA', 90, { gross: 82, schief: -0.06 }); wort(g, 'STARK', 172, { f: '#ffe14d', gross: 82, schief: -0.06 }); } },
  dino: { stoff: '#3fa544', arm: '#ff8a2b', male: (g) => { verlauf(g, '#58c94f', '#2c8a3f'); for (let i = 0; i < 8; i++) form(g, '#ffffff', [i * 32, 0], [i * 32 + 32, 0], [i * 32 + 16, 40]), form(g, '#ffffff', [i * 32, 256], [i * 32 + 32, 256], [i * 32 + 16, 216]); wort(g, 'DINO', 96, { f: '#ffe14d', gross: 90 }); wort(g, 'POWER', 166, { gross: 74 }); } },
  girl: { stoff: '#ff5fae', arm: '#ffffff', male: (g) => { verlauf(g, '#ff7fc4', '#c94fe0'); herz(g, '#ffffff59', 128, 134, 3.6); wort(g, 'GIRL', 92, { f: '#ffe14d', gross: 96 }); wort(g, 'POWER', 170, { gross: 74 }); } },
  star: { stoff: '#24205c', arm: '#ffd21f', male: (g) => { verlauf(g, '#3a2fa0', '#1a1748'); zacken(g, '#ffd21f', 128, 118, 118, 52, 5); for (const [x, y] of [[26, 40], [226, 52], [30, 210], [224, 214]]) zacken(g, '#ffffff', x, y, 15, 6, 5); wort(g, 'SUPER', 112, { gross: 70 }); wort(g, 'STAR', 180, { f: '#ff9ed2', gross: 88 }); } },
  stress: { stoff: '#ff8a2b', arm: '#6fe0ff', male: (g) => { verlauf(g, '#ffb13d', '#ff6a2b'); for (let i = 0; i < 4; i++) { g.beginPath(); for (let x = -10; x <= 266; x += 8) g.lineTo(x, 196 + i * 18 + Math.sin(x * 0.06 + i) * 8); (g.lineWidth = 9), (g.strokeStyle = i % 2 ? '#ffffff' : '#6fe0ff'), g.stroke(); } wort(g, 'KEIN', 66, { gross: 80, breit: 190 }); wort(g, 'STRESS', 140, { f: '#fff3a8', gross: 82 }); } },
  secret: { stoff: '#d9dde6', arm: '#e0353b', male: (g) => { verlauf(g, '#eef1f6', '#c6ccd8'); g.save(), g.translate(128, 128), g.rotate(-0.2), (g.strokeStyle = '#e0353b'), (g.lineWidth = 12), g.strokeRect(-112, -68, 224, 136), g.restore(); wort(g, 'STRENG', 104, { f: '#e0353b', rand: '#ffffff', gross: 60, breit: 190, schief: -0.2 }); wort(g, 'GEHEIM', 154, { f: '#e0353b', rand: '#ffffff', gross: 66, breit: 196, schief: -0.2 }); } },
  eins: { stoff: '#14161c', arm: '#b6ff3d', male: (g) => { verlauf(g, '#1b1e28', '#0c0d12'); wort(g, '1+1=', 88, { f: '#b6ff3d', rand: '#3b6b00', gross: 92 }); wort(g, 'COOL', 172, { f: '#ffffff', rand: '#3b6b00', gross: 92 }); } },
  pizza: { stoff: '#e0353b', arm: '#ffd84a', male: (g) => { verlauf(g, '#ff5a4d', '#c4222f'); form(g, '#e8a24a', [62, 18], [194, 18], [186, 42], [70, 42]); form(g, '#ffd84a', [70, 40], [186, 40], [128, 142]); for (const [x, y] of [[104, 60], [146, 66], [126, 96]]) kreis(g, x, y, 12, '#c4222f'); wort(g, 'PIZZA', 160, { gross: 78 }); wort(g, 'PROFI', 220, { f: '#ffe14d', gross: 66, breit: 200 }); } },
  koenig: { stoff: '#c2307d', arm: '#ffc533', male: (g) => { verlauf(g, '#ff5f9e', '#8d1f8f'); strahlen(g, '#ffffff26', 14); kasten(g, '#ffc533', 78, 52, 100, 74, 18); form(g, '#ffe48a', [82, 58], [74, 16], [104, 38], [128, 8], [152, 38], [182, 16], [174, 58]); for (const x of [106, 150]) (g.lineWidth = 8), (g.strokeStyle = '#14161c'), g.beginPath(), g.moveTo(x - 9, 72), g.lineTo(x + 9, 90), g.moveTo(x + 9, 72), g.lineTo(x - 9, 90), g.stroke(); wort(g, 'KÖNIG', 148, { gross: 76 }); wort(g, 'BESIEGT', 212, { f: '#ffe14d', gross: 66 }); } },
  master: { stoff: '#e0a01c', arm: '#7a3ff0', male: (g) => { verlauf(g, '#fff0a8', '#ffc533', '#e08a12'); strahlen(g, '#ffffff50', 14); form(g, '#7a3ff0', [70, 78], [62, 22], [96, 48], [128, 12], [160, 48], [194, 22], [186, 78]); kreis(g, 128, 60, 9, '#ff4d88'); wort(g, 'MATHE', 122, { rand: '#4b1fa8', gross: 70 }); wort(g, 'MASTER', 190, { f: '#ffe14d', rand: '#4b1fa8', gross: 78 }); } },
};
const fertig = new Map();
const SCHRIFT = '900 40px Montserrat';
export function druckBild(id) {
  if (!fertig.has(id)) {
    const c = document.createElement('canvas');
    c.width = c.height = G;
    const g = c.getContext('2d'), map = new T.CanvasTexture(c);
    g.beginPath(), g.roundRect(0, 0, G, G, 14), g.clip(); // runde Ecken, passend zum runden Klotz
    DRUCK[id].male(g);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    // Ist die Schrift noch nicht da, wird das Shirt gleich danach noch einmal bedruckt
    if (!document.fonts.check(SCHRIFT)) document.fonts.load(SCHRIFT).then(() => (DRUCK[id].male(g), (map.needsUpdate = true)), () => {});
    fertig.set(id, new T.MeshLambertMaterial({ map, transparent: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18 }));
  }
  return fertig.get(id);
}
