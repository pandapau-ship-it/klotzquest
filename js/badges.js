import { totals, streak, topicStats } from './stats.js';
import { subjects } from './subjects/index.js';
import { istMaster, istGold, istKoenig, pruefeMaster } from './master.js';

const levels = (p) => Object.values(p.levels);
const tests = (p) => p.sessions.filter((s) => s.kind === 'test');
export const BADGES = [
  { id: 'start', name: 'Los geht’s', text: 'Schaffe dein erstes Level', ic: 'play', color: '#2fc46b', ok: (p) => levels(p).some((l) => l.stars > 0) },
  { id: 'perfekt', name: 'Volltreffer', text: 'Hol 3 Sterne in einem Level', ic: 'star', color: '#ffc533', ok: (p) => levels(p).some((l) => l.stars === 3) },
  { id: 'hundert', name: 'Hunderter-Held', text: 'Löse 100 Aufgaben', ic: 'bolt', color: '#ff8a2b', ok: (p) => totals(p).ok >= 100 },
  { id: 'dreitage', name: 'Drei am Stück', text: 'Übe 3 Tage hintereinander', ic: 'flame', color: '#ff4d4d', ok: (p) => streak(p) >= 3 },
  { id: 'welt', name: 'Weltmeister', text: 'Schaffe alle Level einer Welt', ic: 'cup', color: '#8d6bff', ok: (p) => subjects.some((s) => s.worlds.some((w) => w.levels.every((_, i) => p.levels[`${s.id}/${w.id}/${i + 1}`]?.stars > 0))) },
  { id: 'allewelten', name: 'Entdecker', text: 'Spiele in jeder Welt', ic: 'home', color: '#3b82ff', ok: (p) => subjects.some((s) => s.worlds.every((w) => topicStats(p, s)[w.id].all > 0)) },
  { id: 'grund', name: 'Durchblick', text: 'Verstehe alle Grundprinzipien', ic: 'bulb', color: '#ffc533', ok: (p) => subjects.some((s) => s.grund?.every((g) => p.grund[`${s.id}/${g.id}`])) },
  { id: 'test', name: 'Testpilot', text: 'Mach deinen ersten Test', ic: 'test', color: '#5cc8ff', ok: (p) => tests(p).length > 0 },
  { id: 'test90', name: 'Testprofi', text: 'Schaffe 18 von 20 in einem Test', ic: 'check', color: '#2fc46b', ok: (p) => tests(p).some((t) => t.score / t.total >= 0.9) },
  { id: 'sicher', name: 'Alles sitzt', text: 'Alle Themen eines Fachs sitzen', ic: 'chart', color: '#ff6fb5', ok: (p) => subjects.some((s) => Object.values(topicStats(p, s)).every((t) => t.status === 'sitzt')) },
  { id: 'master', name: 'Stadtmeister', text: 'Baue eine ganze Stadt und werde Master', ic: 'cup', color: '#ffc533', ok: (p) => subjects.some((s) => istMaster(p, s)) },
  { id: 'gold', name: 'Goldener Master', text: 'Hol alle Sterne in allen Levels', ic: 'star', color: '#ff8a2b', ok: (p) => subjects.some((s) => istGold(p, s)) },
  { id: 'koenig', name: 'König-Bezwinger', text: 'Besiege den Klotz-König im Mega-Spiel', ic: 'bolt', color: '#ff4d88', ok: (p) => subjects.some((s) => istKoenig(p, s)) },
  { id: 'style', name: 'Neuer Look', text: 'Hol dir etwas im Shop', ic: 'shirt', color: '#ff8a2b', ok: (p) => p.owned.length > 0 },
];
export function checkBadges(p) {
  pruefeMaster(p);
  const neu = BADGES.filter((b) => !p.badges[b.id] && b.ok(p));
  for (const b of neu) p.badges[b.id] = Date.now();
  return neu;
}
