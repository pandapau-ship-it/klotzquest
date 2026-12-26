import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mathe from '../js/subjects/mathe/index.js';
import { diagnose } from '../js/subjects/mathe/diagnose.js';
import { runde } from '../js/subjects/mathe/generators.js';
import { zahlwort } from '../js/subjects/mathe/zahlwort.js';
import { buildLevel, buildTest, buildMix, isCorrect, LEVEL_SIZE } from '../js/rounds.js';
import { auswahl } from '../js/subjects/mathe/auswahl.js';
import { MODES } from '../js/scenes.js';

const slotIds = (x) => (x && typeof x === 'object' ? ('s' in x ? [x.s] : Object.values(x).flatMap(slotIds)) : []);
const each = (fn) => {
  for (const world of mathe.worlds) world.levels.forEach((_, i) => {
    for (let seed = 0; seed < 150; seed++) for (const t of buildLevel(world, i + 1, `${world.id}${i}${seed}`)) fn(t, world, i + 1);
  });
};

test('Runden stimmt mit den Merksätzen der Arbeitsblätter überein', () => {
  for (const [n, z, h] of [[46, 50, 0], [63, 60, 100], [65, 70, 100], [146, 150, 100], [363, 360, 400], [164, 160, 200], [336, 340, 300], [349, 350, 300], [345, 350, 300], [396, 400, 400], [995, 1000, 1000], [950, 950, 1000], [999, 1000, 1000]]) {
    assert.equal(runde(n, 10), z);
    assert.equal(runde(n, 100), h);
  }
});

test('jede Aufgabe ist vollständig, eindeutig lösbar und bleibt im Zahlenraum', () => {
  each((t, w, l) => {
    const wo = `${w.id}/${l}: ${JSON.stringify(t)}`;
    assert.ok(MODES[w.levels[l - 1].spiel] && t.prompt && t.text && t.hint && t.explain, wo);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(t)), wo);
    assert.ok(isCorrect(t, t.answer.map(String)), wo);
    assert.deepEqual(JSON.parse(JSON.stringify(t)).answer, t.answer, wo);
    if (t.input === 'slots') assert.deepEqual(slotIds(t.view).sort(), t.answer.map((_, i) => i), wo);
    if (t.input === 'choice') {
      assert.equal(t.options.filter((o) => o === t.answer[0]).length, 1, wo);
      assert.equal(new Set(t.options).size, t.options.length, wo);
      if (t.skill === 'leporello') assert.ok(t.options.length >= 3, wo);
    } else for (const a of t.answer) assert.ok(Number.isInteger(a) && a >= 0 && a <= 1000, wo);
  });
});

test('Lösungen werden unabhängig vom Generator nachgerechnet', () => {
  each((t, w, l) => {
    const wo = `${w.id}/${l}: ${JSON.stringify(t)}`;
    if (t.view.v === 'tafel') {
      const werte = t.view.cells.map((c) => ({ ...c, n: typeof c.n === 'number' ? c.n : t.answer[c.n.s] }));
      for (const a of werte) for (const b of werte) assert.equal(a.n - b.n, (a.r - b.r) * 10 + (a.c - b.c), wo);
      assert.equal(new Set(werte.map((c) => Math.floor((c.n - 1) / 100))).size, 1, wo);
      for (const c of werte) assert.equal((c.n - 1) % 10 - c.c, (werte[0].n - 1) % 10 - werte[0].c, wo);
    }
    if (t.view.v === 'bloecke') assert.equal(t.view.h * 100 + t.view.z * 10 + t.view.e, t.answer[0], wo);
    if (t.skill === 'tafelLesen') assert.equal(Number(t.view.d.join('')), t.answer[0], wo);
    if (t.skill === 'wort') assert.equal(t.view.word, zahlwort(t.answer[0]), wo);
    if (t.view.v === 'folge') {
      const f = t.view.items.map((x) => (typeof x === 'number' ? x : t.answer[x.s]));
      f.slice(1).forEach((x, i) => assert.equal(Math.abs(x - f[i]), t.data.step, wo));
    }
    if (t.view.v === 'line') assert.equal((t.answer[0] - t.view.min) % t.view.step, 0, wo);
    if (/Welche Zahl rundet/.test(t.text)) assert.equal(t.options.filter((o) => runde(o, t.data.base) === t.data.z).length, 1, wo);
    if (t.view.v === 'runden') assert.ok(Math.abs(t.answer[0] - t.view.n) <= t.data.base / 2, wo);
  });
});

test('Zahlwörter', () => {
  for (const [n, w] of [[101, 'einhunderteins'], [345, 'dreihundertfünfundvierzig'], [716, 'siebenhundertsechzehn'], [217, 'zweihundertsiebzehn'], [930, 'neunhundertdreißig'], [612, 'sechshundertzwölf'], [421, 'vierhunderteinundzwanzig'], [1000, 'eintausend']]) assert.equal(zahlwort(n), w);
  assert.equal(new Set(Array.from({ length: 1000 }, (_, i) => zahlwort(i + 1))).size, 1000);
});

test('fünf verschiedene Tests mit je 20 Aufgaben aus allen Themen', () => {
  const alle = mathe.tests.map((t) => buildTest(mathe, t, 1));
  assert.equal(alle.length, 5);
  for (const aufgaben of alle) {
    assert.equal(aufgaben.length, 20);
    assert.equal(new Set(aufgaben.map((a) => a.world)).size, 6);
    assert.equal(new Set(aufgaben.map((a) => a.text + a.answer)).size, 20);
  }
  assert.equal(new Set(alle.map((a) => JSON.stringify(a))).size, 5);
  assert.deepEqual(buildTest(mathe, mathe.tests[0], 1), alle[0]);
  assert.notDeepEqual(buildTest(mathe, mathe.tests[0], 2), alle[0]);
});

test('typische Denkfehler werden erkannt', () => {
  const r = (n, base, g) => diagnose({ skill: base === 10 ? 'rundenZ' : 'rundenH', input: 'slots', answer: [runde(n, base)], data: { n, base } }, [String(g)]);
  assert.equal(r(65, 10, 60), 'runden5');
  assert.equal(r(67, 10, 80), 'rundenSprung');
  assert.equal(r(432, 100, 500), 'rundenRichtung');
  assert.equal(r(345, 100, 30), 'nullFehlt');
  assert.equal(r(347, 100, 350), 'rundenStelle');
  assert.equal(diagnose({ skill: 'raetsel', answer: [473], data: { n: 453, dr: 2, dc: 0 } }, ['433']), 'tafelRichtung');
  const cut = { skill: 'ausschnitt', answer: [845, 855], data: {}, view: { cells: [{ r: 0, c: 0, n: { s: 0 } }, { r: 1, c: 0, n: { s: 1 } }, { r: 2, c: 0, n: 865 }] } };
  assert.equal(diagnose(cut, ['885', '875']), 'tafelRichtung');
  assert.equal(diagnose({ skill: 'durcheinander', answer: [405], data: {} }, ['45']), 'nullStelle');
  each((t) => assert.doesNotThrow(() => diagnose(t, t.answer.map(() => '7'))));
});

test('Kniffel-Runde nimmt alte Fehler auf', () => {
  const task = { ...buildLevel(mathe.worlds[0], 1, 1)[0] };
  const mix = buildMix(mathe, { mistakes: [{ id: 'x', subject: 'mathe', task }], sessions: [], levels: {} }, 5);
  assert.equal(mix.length, 10);
  assert.ok(mix.some((t) => t.mistakeId === 'x'));
  assert.equal(buildLevel(mathe.worlds[0], 1).length, LEVEL_SIZE);
});

test('zu jeder Aufgabe gibt es ein Beispiel, das die Lösung nicht verrät', () => {
  each((t, w, l) => {
    const b = mathe.beispiel(t, `${t.text}${l}`), wo = `${w.id}/${l}: ${JSON.stringify([t, b])}`;
    assert.ok(b && b.schritte.length >= 2 && !/undefined|NaN|null,|Infinity/.test(JSON.stringify(b)), wo);
    assert.equal(b.input, t.input, wo);
    assert.notEqual(JSON.stringify([b.prompt, b.view]), JSON.stringify([t.prompt, t.view]), wo);
    if (t.maxLen === 1) assert.notDeepEqual(b.answer, t.answer, wo);
    else if (t.options?.length !== 2) assert.ok(!b.answer.some((a) => t.answer.includes(a)), wo);
    // Die Erklärung nennt jede Zahl der Lösung.
    for (const a of b.answer) if (typeof a === 'number') assert.ok(b.schritte.join(' ').includes(String(a)), wo);
  });
});

test('Levels in der 3D-Welt: drei verschiedene Antworten, genau eine richtig', () => {
  each((t, w, l) => {
    if (!MODES[w.levels[l - 1].spiel].drin) return;
    const a = auswahl(t), wo = `${w.id}/${l} ${t.text}: ${a.join(' | ')}`;
    assert.notEqual(t.input, 'line', wo);
    assert.equal(a.length, 3, wo);
    assert.equal(new Set(a.map(String)).size, 3, wo);
    assert.equal(a.filter((x) => isCorrect(t, x)).length, 1, wo);
    assert.ok(a.every((x) => x.length === t.answer.length), wo);
  });
});

test('Jedes Level und jede Welt hat ein passendes Bild', () => {
  for (const w of mathe.worlds) {
    assert.ok(MODES[w.titel] && existsSync(new URL(`../assets/${w.theme}.webp`, import.meta.url)), w.id);
    for (const l of w.levels) assert.ok(existsSync(new URL(`../assets/level/${w.theme}-${l.spiel}.webp`, import.meta.url)), `${w.theme}-${l.spiel}`);
  }
});

test('Nochmal rechnen: gleiche Aufgabenart, neue Zahlen', () => {
  each((t, w, l) => {
    const n = mathe.aehnlich(t, t.text), wo = `${w.id}/${l} ${t.text}`;
    assert.equal(n.skill, t.skill, wo);
    assert.equal(n.input, t.input, wo);
    assert.equal(n.world, w.id, wo);
    assert.notEqual(n.text, t.text, wo);
  });
});
