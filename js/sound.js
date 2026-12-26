// Kurze Töne aus dem Synthesizer des Browsers, dazu Vorlesen mit der Gerätestimme.
import * as store from './store.js';
let ctx;
const on = () => store.get()?.settings.sound;
function tone(freq, at, dur, type = 'square', vol = 0.05) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur);
}
const SOUNDS = {
  tap: () => tone(520, 0, 0.05, 'triangle', 0.05),
  good: () => [660, 880, 1175].forEach((f, i) => tone(f, i * 0.08, 0.16)),
  bad: () => [240, 190].forEach((f, i) => tone(f, i * 0.12, 0.2, 'triangle', 0.09)),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.24)),
  coin: () => [1047, 1397].forEach((f, i) => tone(f, i * 0.05, 0.1, 'square', 0.03)),
  jump: () => [330, 494].forEach((f, i) => tone(f, i * 0.06, 0.1, 'triangle', 0.06)),
  hack: () => [150, 90].forEach((f, i) => tone(f, i * 0.03, 0.08, 'square', 0.06)),
  treffer: () => [150, 988].forEach((f, i) => tone(f, i * 0.04, 0.12, 'square', 0.05)),
  buy: () => [988, 1319].forEach((f, i) => tone(f, i * 0.09, 0.25)),
};
export function play(name) {
  if (!on()) return;
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    SOUNDS[name]();
  } catch { /* kein Ton verfügbar */ }
}
export const canSpeak = () => 'speechSynthesis' in globalThis;
// Die Gerätestimme ist je nach Tablet launisch. Was hier schiefgeht, darf nie die App aufhalten.
let sagen = 0, reden = []; // reden hält die Sätze fest, sonst räumt Chrome sie mitten im Vorlesen weg
export function hush() {
  clearTimeout(sagen);
  reden = [];
  try {
    if (canSpeak()) speechSynthesis.cancel();
  } catch { /* keine Stimme verfügbar */ }
}
// Liest einen Text oder mehrere nacheinander. onpart(i) meldet, welcher gerade dran ist, am Ende -1.
export function speak(text, onpart) {
  hush();
  const parts = [text].flat();
  // Direkt nach dem Abbrechen verschluckt Android den nächsten Satz, deshalb eine kleine Pause.
  sagen = setTimeout(() => {
    try {
      parts.forEach((t, i) => satz(t, i));
    } catch { /* keine Stimme verfügbar */ }
  }, 80);
  function satz(t, i) {
    // Rechenzeichen so aussprechen, wie Kinder sie kennen
    const u = new SpeechSynthesisUtterance(t.replaceAll('≈', 'ist ungefähr').replaceAll('−', 'minus').replaceAll('+', 'plus').replaceAll('=', 'gleich'));
    u.lang = 'de-DE';
    u.rate = 0.9;
    u.onstart = () => onpart?.(i);
    if (i === parts.length - 1) u.onend = () => onpart?.(-1);
    reden.push(u);
    speechSynthesis.speak(u);
  }
}
