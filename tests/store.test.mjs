import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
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
