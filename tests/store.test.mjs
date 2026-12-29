import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { readFileSync, existsSync } from 'node:fs';
import * as M from '../js/master.js';
import { WAREN, HAARE, COLORS, HOSENFARBEN } from '../js/items.js';
import mathe from '../js/subjects/mathe/index.js';
import { topicStats, streak, nextLevel, daysUntil, errorPatterns, perDay } from '../js/stats.js';

class Mem { constructor() { this.m = {}; } getItem(k) { return this.m[k] ?? null; } setItem(k, v) { this.m[k] = v; } }
const T = new Date(2026, 11, 26, 10).getTime();
const TAG = 864e5;
const runde = (start, ok, total = 8, extra = {}) => ({
  kind: 'level', subject: 'mathe', world: 'zehner', level: 1, start, ms: 1000, score: ok, total, coins: 5,
  items: Array.from({ length: total }, (_, i) => ({ w: 'zehner', t: 'x', g: '1', a: '2', ok: i < ok ? 1 : 0, tag: i < ok ? null : 'runden5' })), ...extra,
});

test('speichern, laden, sichern und zurückholen', () => {
  const mem = (globalThis.localStorage = new Mem());
  store.load();
  const p = store.addProfile('  Testheld  ', { shirt: 'rot' });
  store.addSession(p, runde(T, 8));
  assert.equal(p.name, 'Testheld');
  assert.equal(p.levels['mathe/zehner/1'].stars, 3);
  const datei = store.exportData();
  store.removeProfile(p.id);
  assert.equal(store.profile(), null);
  store.importData(datei);
  assert.equal(store.profile().sessions.length, 1);
  assert.equal(store.load().profiles[p.id].avatar.shirt, 'rot');
  assert.throws(() => store.importData('{"foo":1}'));
  assert.equal(store.profile().name, 'Testheld');
  mem.setItem('klotzquest', '{kaputt');
  store.load();
  assert.equal(mem.getItem('klotzquest-defekt'), '{kaputt');
});

test('Sterne sinken nie, abgebrochene Runden zählen nicht als geschafft', () => {
  globalThis.localStorage = new Mem();
  store.load();
  const p = store.addProfile('A');
  store.addSession(p, runde(T, 3, 3, { aborted: true }));
  assert.equal(p.levels['mathe/zehner/1'], undefined);
  store.addSession(p, runde(T, 7));
  store.addSession(p, runde(T, 2));
  assert.deepEqual(p.levels['mathe/zehner/1'], { stars: 2, best: 7, plays: 2 });
});

test('Auswertung', () => {
  globalThis.localStorage = new Mem();
  store.load();
  const p = store.addProfile('A');
  assert.equal(nextLevel(p, mathe).world.id, 'nachbarn');
  store.addSession(p, runde(T - 2 * TAG, 2));
  store.addSession(p, runde(T - TAG, 8));
  assert.equal(streak(p, T), 2);
  store.addSession(p, runde(T, 8));
  assert.equal(streak(p, T), 3);
  const s = topicStats(p, mathe);
  assert.equal(s.zehner.status, 'fast');
  assert.equal(s.nachbarn.status, 'neu');
  assert.equal(errorPatterns(p, mathe)[0].tag, 'runden5');
  assert.deepEqual(perDay(p, 3, T).map((d) => d.tasks), [8, 8, 8]);
  assert.equal(daysUntil('2027-03-01', T), 65);
  assert.equal(daysUntil('quatsch', T), null);
});

test('sehr viele Runden bleiben klein', () => {
  globalThis.localStorage = new Mem();
  store.load();
  const p = store.addProfile('A');
  for (let i = 0; i < 450; i++) store.addSession(p, runde(T + i, 5));
  assert.equal(p.sessions.length, 450);
  assert.equal(p.sessions.filter((x) => x.items).length, 400);
});

test('Bonusspiel erst nach allen Levels, danach eine Runde je geschafftem Level', () => {
  globalThis.localStorage = new Mem();
  store.load();
  const p = store.addProfile('A'), w = mathe.worlds.find((x) => x.id === 'zehner');
  const spiel = (level, ok = 6) => (store.addSession(p, runde(T, ok, 8, { level })), ok >= 5 && store.earnBonus(p, mathe, w));
  [1, 2, 3].forEach((l) => spiel(l));
  assert.equal(store.bonusRounds(p, mathe, w), 0);
  assert.equal(store.useBonus(p, mathe, w), false);
  spiel(4);
  assert.equal(store.bonusRounds(p, mathe, w), 1);
  assert.ok(store.useBonus(p, mathe, w));
  assert.equal(store.bonusRounds(p, mathe, w), 0);
  assert.ok(store.finishBonus(p, mathe, w, 30));
  assert.ok(!store.finishBonus(p, mathe, w, 20));
  // Beim Baumhacken zählen die Punkte, der Rekord vom Münzen-Lauf bleibt.
  assert.ok(store.finishBonus(p, mathe, w, 50, { was: 'holz', wert: 900 }));
  assert.ok(!store.finishBonus(p, mathe, w, 60, { was: 'holz', wert: 800 }));
  assert.deepEqual([p.bonus['mathe/' + w.id].best, p.bonus['mathe/' + w.id].holz], [30, 900]);
  // Beim Sprint ist die kürzere Zeit der Rekord.
  const zeit = (wert) => store.finishBonus(p, mathe, w, 90, { was: 'sprint', wert, wenigerIstBesser: true });
  assert.deepEqual([zeit(15000), zeit(16000), zeit(14000)], [true, false, true]);
  assert.equal(p.bonus['mathe/' + w.id].sprint, 14000);
  spiel(1);
  assert.equal(store.bonusRounds(p, mathe, w), 1);
  // Wer die Welt schon vor diesem Update geschafft hat, bekommt seine erste Runde auch.
  p.bonus = {};
  assert.equal(store.bonusRounds(p, mathe, w), 1);
});

test('Shop: jede Sache hat eine eindeutige Kennung, einen Bauplan und ein Bild', () => {
  const figur = readFileSync(new URL('../js/figur.js', import.meta.url), 'utf8');
  const druck = readFileSync(new URL('../js/druck.js', import.meta.url), 'utf8');
  const plan = { hair: 'HAAR', beard: 'BART', glasses: 'BRILLE', hat: 'HAT', ears: 'OHR', outfit: 'KLEID', hose: 'HOSE', back: 'RUECKEN', hand: 'HAND', shield: 'SCHILD', pet: 'PET', glow: 'SCHIMMER' };
  for (const [kind, liste] of Object.entries(WAREN)) {
    assert.equal(new Set(liste.map((x) => x.id)).size, liste.length, kind);
    assert.equal(liste[0].id, 'none');
    assert.equal(liste[0].price, 0);
    const teil = plan[kind] && figur.split(`const ${plan[kind]} = {`)[1].split('\n};')[0];
    for (const { id } of liste.slice(1)) {
      if (liste.find((x) => x.id === id).druck) assert.match(druck, new RegExp(`^  ${id}: `, 'm'), `Druck ${id}`);
      else if (liste.find((x) => x.id === id).master) assert.ok(figur.includes(`\n${plan[kind]}.${id} = `), kind);
      else if (teil && id !== 'heilig') assert.match(teil, new RegExp(`^  ${id}: `, 'm'), `${kind}:${id}`);
      if (kind === 'face') assert.ok(figur.includes(`art === '${id}'`), `${kind}:${id}`);
      assert.ok(existsSync(new URL(`../assets/shop/${kind}-${id}.webp`, import.meta.url)), `Bild ${kind}-${id}`);
    }
  }
});

test('Figur von früher: Gekauftes, Münzen und Aussehen bleiben erhalten', () => {
  const avatar = { skin: 'honig', shirt: 'rot', pants: 'nacht', hat: 'viking', pet: 'cat' };
  const alt = { v: 1, active: 'a', settings: {}, profiles: { a: { name: 'A', coins: 321, owned: ['hat:viking', 'pet:cat'], avatar } } };
  const p = store.normalize(alt).profiles.a;
  assert.equal(p.coins, 321);
  assert.deepEqual(p.owned, ['hat:viking', 'pet:cat']);
  for (const [k, v] of Object.entries(avatar)) assert.equal(p.avatar[k], v);
  for (const k of Object.keys(WAREN)) assert.ok(WAREN[k].some((x) => x.id === p.avatar[k]), k);
  assert.ok(HAARE[p.avatar.haircolor]);
  // Jede frühere Hosenfarbe gibt es noch, im selben Ton.
  for (const [k, c] of Object.entries(COLORS)) assert.equal(HOSENFARBEN[k], c);
  // Preise von früher Verkauftem bleiben, damit nichts plötzlich teurer wirkt.
  assert.equal(WAREN.hat.find((x) => x.id === 'viking').price, 180);
});

test('Stadt und Master: fertige Welten zählen sofort, einmal Master bleibt Master', () => {
  globalThis.localStorage = new Mem();
  store.load();
  const p = store.addProfile('M');
  const schaffe = (w, sterne) => w.levels.forEach((_, i) => (p.levels[`mathe/${w.id}/${i + 1}`] = { stars: sterne, best: 8, plays: 1 }));
  schaffe(mathe.worlds[0], 1);
  assert.deepEqual(M.stadtteile(p, mathe).map((t) => t.fertig), [true, false, false, false, false, false]);
  assert.deepEqual(M.ungesehen(p, mathe), [mathe.worlds[0].id]);
  M.gesehen(p, mathe, mathe.worlds[0].id);
  assert.deepEqual(M.ungesehen(p, mathe), []);
  assert.deepEqual(M.pruefeMaster(p), []);
  assert.equal(M.masterLevel(p), 0);
  assert.equal(M.megaRunden(p, mathe), 0);
  mathe.worlds.forEach((w) => schaffe(w, 1));
  assert.deepEqual(M.pruefeMaster(p), ['mathe/stadt']);
  assert.deepEqual(M.pruefeMaster(p), []);
  assert.equal(M.masterLevel(p), 1);
  assert.equal(M.megaRunden(p, mathe), 1);
  M.nutzeMega(p, mathe);
  assert.equal(M.megaRunden(p, mathe), 0);
  M.verdieneMega(p, mathe);
  assert.equal(M.megaRunden(p, mathe), 1);
  assert.equal(M.beendeMega(p, mathe, 900, 40), true);
  assert.equal(M.beendeMega(p, mathe, 500, 10), false);
  assert.equal(p.coins, 50);
  // Der besiegte König zählt als eigenes Master-Level, schaltet aber nicht die Sachen für alle Sterne frei.
  assert.equal(M.besiegtKoenig(p, mathe), true);
  assert.equal(M.besiegtKoenig(p, mathe), false);
  assert.equal(M.masterLevel(p), 2);
  assert.deepEqual([1, 2, 3].map((n) => M.gehoertMeister(p, n)), [true, false, true]);
  for (let i = 0; i < 6; i++) M.verdieneMega(p, mathe);
  assert.equal(M.megaRunden(p, mathe), 3);
  mathe.worlds.forEach((w) => schaffe(w, 3));
  M.pruefeMaster(p);
  assert.equal(M.masterLevel(p), 3);
  p.levels = {};
  assert.equal(M.istMaster(store.load().profiles[p.id], mathe), true);
  // Meisterstücke gibt es für jedes Master-Level, und keins davon hat einen Preis.
  const stuecke = Object.values(WAREN).flat().filter((x) => x.master);
  for (const l of [1, 2, 3]) assert.ok(stuecke.some((x) => x.master === l));
  assert.ok(stuecke.every((x) => x.price === 0));
});
