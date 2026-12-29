// Lernstand auf dem Gerät. Kein Server, keine Datenbank: alles liegt in localStorage unter einem Schlüssel.
import { WAREN } from './items.js';

const KEY = 'klotzquest';
const VERSION = 1;
const MAX_DETAIL = 400; // ältere Runden behalten nur ihr Ergebnis, damit der Speicher klein bleibt
const MAX_MISTAKES = 60;

const empty = () => ({ v: VERSION, active: null, profiles: {}, settings: { sound: true, examDate: null } });
export const DEFAULT_AVATAR = { skin: 'sand', shirt: 'blau', pants: 'nacht', haircolor: 'braun', ...Object.fromEntries(Object.keys(WAREN).map((k) => [k, 'none'])) };

let state = null;
let failed = false;

export function load(storage = globalThis.localStorage) {
  let raw = null;
  try {
    raw = storage?.getItem(KEY) ?? null;
    state = raw ? normalize(JSON.parse(raw)) : empty();
  } catch {
    // Unlesbarer Stand: nicht überschreiben, sondern zur Seite legen.
    try { if (raw) storage.setItem(`${KEY}-defekt`, raw); } catch { /* Speicher gesperrt */ }
    state = empty();
  }
  return state;
}

export function normalize(data) {
  if (!data || typeof data !== 'object' || data.v !== VERSION || typeof data.profiles !== 'object' || !data.profiles) throw new Error('Unbekanntes Format');
  const out = empty();
  for (const [id, p] of Object.entries(data.profiles)) {
    if (!p || typeof p.name !== 'string') throw new Error('Unbekanntes Format');
    out.profiles[id] = {
      ...newProfile(id, p.name.slice(0, 20)), ...p, id, name: p.name.slice(0, 20),
      avatar: { ...DEFAULT_AVATAR, ...p.avatar }, coins: Number(p.coins) || 0,
      sessions: (Array.isArray(p.sessions) ? p.sessions : []).filter((s) => s && Number.isFinite(s.start) && Number.isFinite(s.total)),
      mistakes: Array.isArray(p.mistakes) ? p.mistakes.filter((m) => m?.task?.answer) : [],
    };
  }
  out.active = out.profiles[data.active] ? data.active : Object.keys(out.profiles)[0] ?? null;
  out.settings = { ...out.settings, ...data.settings };
  return out;
}

const newProfile = (id, name) => ({
  id, name, avatar: { ...DEFAULT_AVATAR }, owned: [], coins: 0, created: Date.now(),
  levels: {}, bonus: {}, master: {}, stadt: {}, mega: {}, grund: {}, sessions: [], mistakes: [], intro: {}, running: null, badges: {},
});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const get = () => state;
export const profile = () => state.profiles[state.active] ?? null;
export const profiles = () => Object.values(state.profiles);
export const saveFailed = () => failed;

export function save(storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify(state));
    failed = false;
  } catch {
    failed = true;
  }
}

export function addProfile(name, avatar) {
  const p = newProfile(uid(), name.trim().slice(0, 20));
  Object.assign(p.avatar, avatar);
  state.profiles[p.id] = p;
  state.active = p.id;
  save();
  return p;
}
export function setActive(id) {
  if (state.profiles[id]) state.active = id;
  save();
}
export function removeProfile(id) {
  delete state.profiles[id];
  if (state.active === id) state.active = Object.keys(state.profiles)[0] ?? null;
  save();
}

export const starsFor = (score, total) => {
  const q = score / total;
  return q === 1 ? 3 : q >= 0.8 ? 2 : q >= 0.6 ? 1 : 0;
};

export function addSession(p, s) {
  const session = { id: uid(), ...s };
  if (s.kind === 'level' && !s.aborted) {
    const key = `${s.subject}/${s.world}/${s.level}`;
    const alt = p.levels[key] ?? { stars: 0, best: 0, plays: 0 };
    p.levels[key] = { stars: Math.max(alt.stars, starsFor(s.score, s.total)), best: Math.max(alt.best, s.score), plays: alt.plays + 1 };
  }
  p.coins += s.coins ?? 0;
  p.sessions.push(session);
  if (p.sessions.length > MAX_DETAIL) delete p.sessions[p.sessions.length - 1 - MAX_DETAIL].items;
  save();
  return session;
}

// Bonusspiel: gibt es, wenn alle Levels einer Welt mindestens einen Stern haben.
// Eine Runde gibt es fürs Fertigwerden, danach eine weitere für jedes geschaffte Level in dieser Welt.
const bonusKey = (subject, world) => `${subject.id}/${world.id}`;
export const worldDone = (p, subject, world) => world.levels.every((_, i) => p.levels[`${subject.id}/${world.id}/${i + 1}`]?.stars > 0);
export const bonusRounds = (p, subject, world) => (worldDone(p, subject, world) ? p.bonus[bonusKey(subject, world)]?.rounds ?? 1 : 0);
export function earnBonus(p, subject, world) {
  if (!worldDone(p, subject, world)) return;
  const b = p.bonus[bonusKey(subject, world)];
  if (b) b.rounds = Math.min(3, b.rounds + 1);
  else p.bonus[bonusKey(subject, world)] = { rounds: 1, best: 0 };
}
export function useBonus(p, subject, world) {
  const n = bonusRounds(p, subject, world);
  if (!n) return false;
  p.bonus[bonusKey(subject, world)] = { best: 0, ...p.bonus[bonusKey(subject, world)], rounds: n - 1 };
  save();
  return true;
}
// `was` nennt den Rekord des Spiels. Ohne Angabe sind es die Münzen im Münzen-Lauf.
export function finishBonus(p, subject, world, coins, { was = 'best', wert = coins, wenigerIstBesser = false } = {}) {
  const b = p.bonus[bonusKey(subject, world)], neu = wenigerIstBesser ? !b[was] || wert < b[was] : wert > (b[was] ?? 0);
  if (neu) b[was] = wert;
  p.coins += coins;
  save();
  return neu;
}

export function addMistake(p, subject, task) {
  if (task.mistakeId && p.mistakes.some((m) => m.id === task.mistakeId)) return;
  const { mistakeId, ...rest } = task;
  p.mistakes.push({ id: uid(), subject, task: rest });
  if (p.mistakes.length > MAX_MISTAKES) p.mistakes.shift();
}
export function solveMistake(p, task) {
  if (task.mistakeId) p.mistakes = p.mistakes.filter((m) => m.id !== task.mistakeId);
}

export const exportData = () => JSON.stringify(state);
export function importData(text) {
  const next = normalize(JSON.parse(text));
  if (!Object.keys(next.profiles).length) throw new Error('Keine Spieler enthalten');
  state = next;
  save();
}
export const sizeKB = () => Math.max(1, Math.round((JSON.stringify(state).length * 2) / 1024));
