// Kurze Töne aus dem Synthesizer des Browsers, dazu Vorlesen (Aufnahmen in js/stimme.js, zur Not die Gerätestimme).
import * as store from './store.js';
import { sprich, still, ersatz } from './stimme.js';
let ctx, aus, rauschen;
const on = () => store.get()?.settings.sound;
function tone(freq, at, dur, type = 'square', vol = 0.05) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(aus);
  o.start(t);
  o.stop(t + dur);
  return o;
}
// Ton, der hoch- oder runterrutscht
const rutsch = (von, bis, at, dur, type, vol) => tone(von, at, dur, type, vol).frequency.exponentialRampToValueAtTime(bis, ctx.currentTime + at + dur);
// Gefiltertes Rauschen für Holz, Wind und Aufprall
function rausch(at, dur, von, bis, vol, art = 'bandpass') {
  if (!rauschen) {
    rauschen = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = rauschen.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
  s.buffer = rauschen;
  f.type = art;
  f.frequency.setValueAtTime(von, t);
  f.frequency.exponentialRampToValueAtTime(bis, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(aus);
  s.start(t, Math.random() * 0.5, dur);
}
// Serien klettern auf einer Tonleiter, in der jeder Ton zum vorigen passt.
const LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hoch = (stufe = 0) => 2 ** (LEITER[Math.min(LEITER.length - 1, Math.max(0, stufe))] / 12);
const SOUNDS = {
  tap: () => tone(520, 0, 0.05, 'triangle', 0.05),
  good: (s) => [660, 880, 1175].forEach((f, i) => (tone(f * hoch(s), i * 0.07, 0.18), tone(f * 2 * hoch(s), i * 0.07, 0.3, 'sine', 0.03))),
  bad: () => [240, 190].forEach((f, i) => tone(f, i * 0.12, 0.2, 'triangle', 0.09)),
  win: () => {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.24));
    [523, 659, 784].forEach((f) => tone(f, 0.66, 0.7, 'triangle', 0.05));
  },
  coin: (s) => [988, 1319].forEach((f, i) => tone(f * hoch(s), i * 0.05, 0.13, 'square', 0.03)),
  klimper: (s) => tone(1568 * hoch(s % 6), 0, 0.09, 'sine', 0.05),
  serie: (s) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f * hoch(s), i * 0.045, 0.2, 'square', 0.04)),
  stern: (s) => (rausch(0, 0.12, 3000, 600, 0.12), [784, 1175].forEach((f, i) => tone(f * hoch(s * 2), i * 0.06, 0.35, 'triangle', 0.09))),
  tick: () => tone(1200, 0, 0.05, 'square', 0.03),
  los: () => (rutsch(392, 784, 0, 0.18, 'square', 0.05), tone(1047, 0.16, 0.3)),
  plumps: () => rausch(0, 0.12, 500, 120, 0.2, 'lowpass'),
  sausen: () => rausch(0, 0.45, 300, 1800, 0.12),
  krach: () => (rausch(0, 0.5, 900, 60, 0.5, 'lowpass'), rutsch(110, 40, 0, 0.35, 'sine', 0.2)),
  stoss: () => (rausch(0, 0.18, 1200, 150, 0.3, 'lowpass'), rutsch(260, 90, 0, 0.25, 'triangle', 0.12)),
  jump: () => [330, 494].forEach((f, i) => tone(f, i * 0.06, 0.1, 'triangle', 0.06)),
  hack: () => (rausch(0, 0.09, 1400, 300, 0.4), rutsch(190, 80, 0, 0.09, 'triangle', 0.16)),
  treffer: (s) => (rausch(0, 0.12, 2200, 300, 0.5), rutsch(240, 80, 0, 0.12, 'triangle', 0.2), tone(1047 * hoch(s), 0.03, 0.22, 'square', 0.035)),
  buy: () => [784, 988, 1319, 1568].forEach((f, i) => (tone(f, i * 0.07, 0.25), tone(f * 2, i * 0.07, 0.3, 'sine', 0.03))),
};
// `stufe` macht den Ton höher, zum Beispiel bei einer Serie.
function bereit() {
  if (!ctx) {
    ctx = new AudioContext();
    aus = ctx.createDynamicsCompressor(); // viele Töne auf einmal sollen nicht kratzen
    aus.connect(ctx.destination);
  }
  ctx.resume();
}
export function play(name, stufe = 0) {
  if (!on()) return;
  try {
    bereit();
    SOUNDS[name](stufe);
  } catch { /* kein Ton verfügbar */ }
}
// Leise Musik fürs Mega-Spiel: eine kleine Melodie über vier Akkorden, im Finale schneller und heller.
const LIEDER = {
  wiese: { takt: 0.17, bass: [131, 98, 110, 87], melodie: [0, 4, 7, 12, 7, 4, 9, 7, 0, 4, 7, 14, 12, 7, 4, 2] },
  finale: { takt: 0.125, bass: [147, 117, 131, 110], melodie: [0, 7, 12, 7, 16, 12, 7, 12, 0, 7, 12, 19, 16, 12, 7, 4] },
};
let spielt = 0;
export function musik(name) {
  clearInterval(spielt);
  spielt = 0;
  if (!name) return;
  const { takt, bass, melodie } = LIEDER[name];
  let i = 0;
  spielt = setInterval(() => {
    const n = i++;
    if (!on() || !ctx || document.hidden) return;
    try {
      const grund = bass[Math.floor(n / 16) % 4];
      if (n % 4 === 0) tone(grund, 0, takt * 3, 'triangle', 0.07);
      if (n % 8 === 4) rausch(0, 0.07, 2600, 900, 0.05);
      if (n % 2 === 0) rausch(0, 0.025, 7000, 5000, 0.025, 'highpass');
      tone(grund * 2 * 2 ** (melodie[n % 16] / 12), 0, takt * 1.6, 'square', 0.011);
    } catch { /* kein Ton verfügbar */ }
  }, takt * 1000);
}
const geraet = () => 'speechSynthesis' in globalThis;
export const canSpeak = () => 'AudioContext' in globalThis || geraet();
// Die Gerätestimme ist je nach Tablet launisch. Was hier schiefgeht, darf nie die App aufhalten.
let sagen = 0, reden = [], dran = 0; // reden hält die Sätze fest, sonst räumt Chrome sie mitten im Vorlesen weg
export function hush() {
  dran++;
  still();
  clearTimeout(sagen);
  reden = [];
  try {
    if (geraet()) speechSynthesis.cancel();
  } catch { /* keine Stimme verfügbar */ }
}
// Liest einen Text oder mehrere nacheinander. onpart(i) meldet, welcher gerade dran ist, am Ende -1.
// Gibt null zurück, wenn die Aufnahme spricht, sonst den Fehler, wegen dem die Gerätestimme einspringt.
export async function speak(text, onpart) {
  hush();
  const ich = dran, parts = [text].flat().map((t) => t ?? '');
  try {
    bereit();
    await sprich(parts, ctx, aus, onpart);
    return null;
  } catch (e) {
    if (ich === dran) mitGeraet(parts, onpart);
    return e;
  }
}
function mitGeraet(parts, onpart) {
  if (!geraet()) return;
  const da = parts.map((t, i) => [ersatz(t), i]).filter(([t]) => t);
  // Direkt nach dem Abbrechen verschluckt Android den nächsten Satz, deshalb eine kleine Pause.
  sagen = setTimeout(() => {
    try {
      da.forEach(([t, i], n) => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = 'de-DE';
        u.rate = 0.9;
        u.onstart = () => onpart?.(i);
        if (n === da.length - 1) u.onend = () => onpart?.(-1);
        reden.push(u);
        speechSynthesis.speak(u);
      });
    } catch { /* keine Stimme verfügbar */ }
  }, 80);
}
