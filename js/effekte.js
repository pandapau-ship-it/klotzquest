// Spieleffekte über der ganzen App: Sterne, Funken, Ringe, Konfetti, fliegende Münzen und Schrift, die aufploppt.
// Alles malt eine einzige Leinwand. Sie läuft nur, solange etwas zu sehen ist, und wird auf langsamen Geräten sparsamer.
import { play as snd } from './sound.js';

export const BUNT = ['#ff4d4d', '#ff8a2b', '#ffc533', '#2fc46b', '#3bc7ff', '#3b82ff', '#8d6bff', '#ff6fb5'];
export const GOLD = ['#ffc533', '#ffe48a', '#ffffff'];
export const ruhig = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const MAX = 260;

let flaeche, g, raf = 0, letzte = 0, langsam = 0, sparsam = false, dichte = 1;
let teile = [];

const bilder = new Map();
function bild(art, farbe) {
  const key = art + farbe;
  if (bilder.has(key)) return bilder.get(key);
  const c = document.createElement('canvas'), k = c.getContext('2d');
  c.width = c.height = 64;
  k.translate(32, 32);
  if (art === 'stern' || art === 'glanz') {
    const zacken = art === 'stern' ? 5 : 4, innen = art === 'stern' ? 13 : 6;
    k.beginPath();
    for (let i = 0; i < zacken * 2; i++) {
      const r = i % 2 ? innen : 26, w = (i * Math.PI) / zacken - Math.PI / 2;
      k.lineTo(Math.cos(w) * r, Math.sin(w) * r);
    }
    k.closePath();
    k.lineJoin = 'round';
    k.lineWidth = 7;
    k.strokeStyle = art === 'stern' ? '#20222b55' : '#ffffff66';
    k.stroke();
    k.fillStyle = farbe;
    k.fill();
  } else if (art === 'muenze') {
    for (const [r, f] of [[28, '#c98412'], [25, '#ffc533'], [16, '#ffe48a']]) k.beginPath(), k.arc(0, 0, r, 0, 7), (k.fillStyle = f), k.fill();
  } else {
    const v = k.createRadialGradient(0, 0, 2, 0, 0, 30);
    v.addColorStop(0, '#fff');
    v.addColorStop(0.35, farbe);
    v.addColorStop(1, `${farbe}00`);
    k.fillStyle = v;
    k.fillRect(-32, -32, 64, 64);
  }
  bilder.set(key, c);
  return c;
}

function groesse() {
  dichte = sparsam ? 1 : Math.min(globalThis.devicePixelRatio || 1, 1.5);
  flaeche.width = Math.round(innerWidth * dichte);
  flaeche.height = Math.round(innerHeight * dichte);
}

function neu(t) {
  if (ruhig) return;
  if (!flaeche) {
    flaeche = document.createElement('canvas');
    flaeche.className = 'effekte';
    flaeche.setAttribute('aria-hidden', 'true');
    document.body.append(flaeche);
    g = flaeche.getContext('2d');
    addEventListener('resize', () => raf && groesse());
  }
  if (teile.length >= MAX && !t.wichtig) return;
  // Auf dem Tablet ist alles größer als auf dem Handy.
  const gross = t.art === 'schrift' ? 1 : Math.max(1, Math.min(1.8, Math.min(innerWidth, innerHeight) / 450));
  t = { alter: 0, dreh: 0, spin: 0, vx: 0, vy: 0, zug: 0, bremse: 0, ...t };
  for (const k of ['r', 'dick', 'vx', 'vy', 'zug']) if (t[k] && !(t.fest && k !== 'r')) t[k] *= gross;
  teile.push(t);
  if (!raf) {
    groesse();
    flaeche.hidden = false;
    letzte = performance.now();
    raf = requestAnimationFrame(lauf);
  }
}

function lauf(jetzt) {
  const roh = (jetzt - letzte) / 1000, dt = Math.min(roh, 0.05);
  letzte = jetzt;
  langsam = roh > 0.04 ? langsam + 1 : Math.max(0, langsam - 1);
  if (langsam > 30 && !sparsam) (sparsam = true), groesse();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, flaeche.width, flaeche.height);
  const da = teile;
  teile = [];
  for (const t of da) {
    t.alter += dt;
    if (t.alter < 0) teile.push(t);
    else if (t.alter < t.dauer) schritt(t, dt), male(t, t.alter / t.dauer), teile.push(t);
    else t.ende?.();
  }
  if (teile.length) raf = requestAnimationFrame(lauf);
  else (raf = 0), (flaeche.hidden = true);
}

function schritt(t, dt) {
  if (t.pfad) return t.pfad(t, t.alter / t.dauer);
  const b = Math.exp(-t.bremse * dt);
  t.vx *= b;
  t.vy = t.vy * b + t.zug * dt;
  t.x += t.vx * dt;
  t.y += t.vy * dt;
  t.dreh += t.spin * dt;
}

function male(t, k) {
  const d = dichte;
  g.globalAlpha = Math.min(1, (1 - k) * (t.blende ?? 3));
  if (t.art === 'ring') {
    g.setTransform(d, 0, 0, d, 0, 0);
    g.beginPath();
    g.arc(t.x, t.y, t.r * (1 - (1 - k) ** 3), 0, 7);
    g.lineWidth = Math.max(0.5, t.dick * (1 - k));
    g.strokeStyle = t.farbe;
    g.stroke();
    return;
  }
  if (t.art === 'schrift') {
    // Ploppt über die Zielgröße hinaus, steht kurz und steigt dann weg.
    const s = k < 0.12 ? 0.4 + (k / 0.12) * 0.85 : k < 0.24 ? 1.25 - ((k - 0.12) / 0.12) * 0.25 : 1;
    g.setTransform(d * s, 0, 0, d * s, t.x * d, (t.y - Math.max(0, k - 0.2) * t.hoch) * d);
    g.font = `900 ${t.r}px Montserrat, system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = t.r * 0.24;
    g.strokeStyle = '#20222b';
    g.strokeText(t.text, 0, 0);
    g.fillStyle = t.farbe;
    g.fillText(t.text, 0, 0);
    return;
  }
  const c = Math.cos(t.dreh), s = Math.sin(t.dreh), r = t.r * (t.art === 'konfetti' ? 1 : t.waechst ? huegel(k) : 1 - k * 0.6);
  // Münzen und Konfetti drehen sich auch um die eigene Achse.
  const flach = t.kippe ? Math.cos(t.alter * t.kippe) : 1;
  g.setTransform(d * c * flach, d * s * flach, -d * s, d * c, t.x * d, t.y * d);
  if (t.art === 'konfetti') (g.fillStyle = t.farbe), g.fillRect(-r / 2, -r / 3, r, r / 1.5);
  else g.drawImage(bild(t.art, t.farbe), -r, -r, r * 2, r * 2);
}
const huegel = (k) => Math.sin(k * Math.PI);
const eine = (liste) => liste[Math.floor(Math.random() * liste.length)];
const zufall = (a, b) => a + Math.random() * (b - a);
const menge = (n) => Math.ceil(sparsam ? n / 2 : n);

/* ---------- Bausteine ---------- */

// Teile spritzen von einem Punkt weg. art: stern, glanz, licht oder konfetti
export function spritz(x, y, { fest = false, n = 12, art = 'stern', farben = GOLD, kraft = 320, r = 13, zug = 700, dauer = 0.7, winkel = -Math.PI / 2, breite = Math.PI * 2, warte = 0 } = {}) {
  for (let i = 0; i < menge(n); i++) {
    const w = winkel + (Math.random() - 0.5) * breite, v = kraft * zufall(0.45, 1);
    neu({ fest, art, farbe: eine(farben), x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, r: r * zufall(0.6, 1.1), zug, bremse: 1.6, spin: zufall(-9, 9), dreh: zufall(0, 6), kippe: art === 'konfetti' ? zufall(5, 12) : 0, dauer: dauer * zufall(0.7, 1.15), alter: -warte });
  }
}
export const ring = (x, y, { r = 70, farbe = '#ffffff', dick = 12, dauer = 0.4, warte = 0 } = {}) => neu({ art: 'ring', x, y, r, farbe, dick, dauer, blende: 2, alter: -warte });
export const blitz = (x, y, { r = 90, farbe = '#ffe48a', dauer = 0.22 } = {}) => neu({ art: 'licht', x, y, r, farbe, dauer });
export const glitzer = (x, y, { r = 14, farbe = '#ffffff', dauer = 0.5 } = {}) => neu({ art: 'glanz', x, y, r, farbe, dauer, waechst: true, spin: 2 });
export function schrift(x, y, text, { r = 32, farbe = '#ffd84a', dauer = 0.8, hoch = 90 } = {}) {
  if (g) g.font = `900 ${r}px Montserrat, system-ui, sans-serif`;
  // Bleibt immer ganz im Bild, auch auf dem Handy.
  const halb = ((g?.measureText(text).width ?? text.length * r * 0.65) + r * 0.3) * 0.63;
  if (halb * 2 > innerWidth) r *= innerWidth / (halb * 2);
  neu({ art: 'schrift', text, x: Math.max(Math.min(halb, innerWidth / 2), Math.min(innerWidth - Math.min(halb, innerWidth / 2), x)), y: Math.max(r, y), r, farbe, dauer, hoch, wichtig: true });
}

// Konfetti aus beiden unteren Ecken
export function salut(n = 70) {
  const h = innerHeight, kraft = Math.min(1500, h * 1.7);
  for (const [x, w] of [[0, -1.15], [innerWidth, -Math.PI + 1.15]]) spritz(x, h * 0.9, { fest: true, n: n / 2, art: 'konfetti', farben: BUNT, kraft, r: 17, zug: 900, dauer: 2.3, winkel: w, breite: 0.75 });
}

// Punkt auf dem Bildschirm in der Mitte eines Elements
export function mitteVon(el) {
  const b = el.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
}

// Münzen springen heraus und sausen in einem Bogen zum Münzzähler.
export function muenzflug(x, y, ziel, n = 5, { ton = true } = {}) {
  if (!ziel?.isConnected || ruhig) return;
  const [zx, zy] = mitteVon(ziel), anzahl = Math.min(n, sparsam ? 6 : 12);
  for (let i = 0; i < anzahl; i++) {
    const w = zufall(0, 7), weit = n === 1 ? 0 : zufall(30, 80), ax = x + Math.cos(w) * weit, ay = y + Math.sin(w) * weit - 20;
    neu({
      art: 'muenze', farbe: '', x, y, r: 17, dauer: 0.62 + i * 0.05, blende: 20, kippe: 9, wichtig: true,
      pfad(t, k) {
        // Erst auseinander, dann mit Schwung ins Ziel
        const a = Math.min(1, k / 0.3), b = Math.max(0, (k - 0.3) / 0.7) ** 2.2;
        const px = x + (ax - x) * (1 - (1 - a) ** 2), py = y + (ay - y) * (1 - (1 - a) ** 2);
        t.x = px + (zx - px) * b;
        t.y = py + (zy - py) * b;
      },
      ende() {
        if (!ziel.isConnected) return;
        puls(ziel);
        spritz(zx, zy, { n: 3, art: 'glanz', farben: GOLD, kraft: 170, r: 10, zug: 0, dauer: 0.35 });
        if (ton) snd('klimper', i);
      },
    });
  }
}

/* ---------- Bewegung für Knöpfe, Zähler und Karten ---------- */

const bewege = (el, bilderfolge, duration, easing = 'ease-out') => { if (!ruhig) el?.animate?.(bilderfolge, { duration, easing }); };
export const puls = (el, s = 1.22) => bewege(el, [{ scale: '1' }, { scale: String(s), offset: 0.35 }, { scale: '1' }], 220);
export const plopp = (el) => bewege(el, [{ scale: '0.6' }, { scale: '1.14', offset: 0.55 }, { scale: '1' }], 320);
export const ruettel = (el, weit = 9) => bewege(el, [0, -1, 1, -0.7, 0.7, -0.3, 0].map((k) => ({ translate: `${k * weit}px 0` })), 340);

// Zahl läuft sichtbar hoch oder runter
const zaehler = new WeakMap();
export function zaehle(el, bis, { ms = 600, text = (n) => String(n) } = {}) {
  const alt = zaehler.get(el), von = alt?.jetzt ?? 0, start = performance.now(), z = { jetzt: von };
  cancelAnimationFrame(alt?.raf);
  zaehler.set(el, z);
  const schreib = (n) => ((z.jetzt = n), (el.textContent = text(n)));
  if (ruhig || von === bis) return schreib(bis);
  const weiter = (t) => {
    const k = Math.min(1, Math.max(0, t - start) / ms);
    schreib(Math.round(von + (bis - von) * (1 - (1 - k) ** 2)));
    if (k < 1) z.raf = requestAnimationFrame(weiter);
  };
  z.raf = requestAnimationFrame(weiter);
}
export const zaehlstand = (el, n) => (zaehler.set(el, { jetzt: n }), (el.textContent = n));

// Kleine Funken bei jedem wichtigen Knopf in der ganzen App
export function knopfFunken() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.btn.go, .bonus-btn, .tile, .level, .banner, .spielwahl button');
    if (!b || b.disabled) return;
    const [x, y] = e.detail ? [e.clientX, e.clientY] : mitteVon(b);
    ring(x, y, { r: 46, dick: 7, dauer: 0.3 });
    spritz(x, y, { n: 7, art: 'glanz', farben: GOLD, kraft: 260, r: 11, zug: 200, dauer: 0.45 });
  }, true);
}
