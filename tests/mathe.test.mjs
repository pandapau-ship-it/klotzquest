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
import { makeRng } from '../js/rng.js';
import { koennen, naechsterSchritt, tricksFuer } from '../js/stats.js';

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
    const b = mathe.beispiel(t, (t.text.length * 7 % 10) / 10), wo = `${w.id}/${l}: ${JSON.stringify([t, b])}`;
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

test('Grundprinzipien: jede Mini-Aufgabe ist eindeutig und richtig', () => {
  const hze = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
  assert.equal(new Set(mathe.grund.map((g) => g.id)).size, mathe.grund.length);
  for (const g of mathe.grund) {
    assert.ok(g.merke && g.schritte.length >= 2 && mathe.worlds.find((w) => w.id === g.welt)?.levels[g.level - 1], g.id);
    for (const t of g.tags) assert.ok(mathe.fehler[t], `${g.id}: ${t}`);
    for (let seed = 0; seed < 200; seed++) for (const a of g.aufgaben(makeRng(seed))) {
      const wo = `${g.id}: ${JSON.stringify(a)}`;
      assert.ok(a.prompt && a.hint && a.explain && !/undefined|NaN/.test(wo), wo);
      if (a.input === 'choice') {
        assert.equal(new Set(a.options).size, a.options.length, wo);
        assert.ok(a.options.includes(a.answer), wo);
      } else assert.ok('HZE'.includes(a.answer) && new Set(a.view.d).size === 3, wo);
      // Runden und Nachbarn unabhängig nachrechnen
      let m = a.prompt.match(/^(\d+) auf (Zehner|Hunderter)/);
      if (m) assert.equal(a.answer === 'aufrunden', runde(+m[1], m[2] === 'Zehner' ? 10 : 100) > +m[1], wo);
      m = a.prompt.match(/vollen (Zehnern|Hundertern) liegt die (\d+)/);
      if (m) for (const o of a.options) assert.equal(o === a.answer, +o.split(' und ')[0] < +m[2] && +m[2] < +o.split(' und ')[1], wo);
      m = a.prompt.match(/rundest auf (Zehner|Hunderter)/);
      if (m) assert.equal(a.answer, m[1] === 'Zehner' ? 'E' : 'Z', wo);
      if (/voller Zehner\?/.test(a.prompt)) assert.deepEqual(a.options.filter((o) => o % 10 === 0), [a.answer], wo);
      if (/voller Hunderter\?/.test(a.prompt)) assert.deepEqual(a.options.filter((o) => o % 100 === 0), [a.answer], wo);
      if (/hier wert/.test(a.prompt)) assert.equal(+a.answer, hze(Number(a.view.d.join('')))['HZE'.indexOf(a.view.an)] * { H: 100, Z: 10, E: 1 }[a.view.an], wo);
    }
  }
});

test('Mein Können empfiehlt das Schwächste zuerst und passt den Trick an den Fehler an', () => {
  const p = { levels: { 'mathe/zehner/1': { stars: 3 } }, grund: {}, sessions: [] };
  const runde8 = (w, ok, tag) => p.sessions.push({ subject: 'mathe', items: Array.from({ length: 8 }, (_, i) => ({ w, s: 'x', ok: i < ok ? 1 : 0, tag: i < ok ? null : tag })) });
  assert.deepEqual(koennen(p, mathe).tipps.map((t) => t.world.id), ['nachbarn', 'stellen']);
  assert.equal(koennen(p, mathe).gespielt, false);
  runde8('nachbarn', 8);
  runde8('zehner', 3, 'runden5');
  runde8('stellen', 6, null);
  const k = koennen(p, mathe), [erster, zweiter] = k.tipps;
  assert.deepEqual([erster.world.id, erster.trick.id, erster.level, erster.erstTrick], ['zehner', 'aufab', 2, true]);
  assert.equal(zweiter.world.id, 'stellen');
  assert.equal(k.themen[0].status, 'sitzt');
  runde8('zehner', 8);
  assert.ok(koennen(p, mathe).themen[4].besser);
});

test('Es gibt genau einen nächsten Schritt, und er passt zu Mein Können', () => {
  const p = { levels: {}, grund: {}, sessions: [] }, items = (w, ok, n = 10) => Array.from({ length: n }, (_, i) => ({ w, ok: i < ok ? 1 : 0, tag: null }));
  assert.equal(naechsterSchritt(p, mathe).world.id, 'nachbarn');
  assert.equal(naechsterSchritt(p, mathe).trickNeu, true);
  p.levels['mathe/tafel/1'] = { stars: 1, best: 5, plays: 1 };
  p.sessions.push({ subject: 'mathe', kind: 'level', items: [...items('nachbarn', 10), ...items('tafel', 5)] });
  const s = naechsterSchritt(p, mathe);
  assert.deepEqual([s.world.id, s.level, s.trick.id], ['tafel', 2, 'tafel']);
  assert.equal(s.world.id, koennen(p, mathe).tipps[0].world.id);
  p.grund['mathe/tafel'] = { n: 1 };
  assert.equal(naechsterSchritt(p, mathe).trickNeu, false);
  // Wenn alle Themen sitzen, fehlen nur noch Sterne
  p.sessions.push({ subject: 'mathe', kind: 'level', items: mathe.worlds.flatMap((w) => items(w.id, 30, 30)) });
  assert.ok(naechsterSchritt(p, mathe).world);
  for (const w of mathe.worlds) for (let i = 1; i <= 4; i++) p.levels[`mathe/${w.id}/${i}`] = { stars: 3, best: 8, plays: 1 };
  assert.equal(naechsterSchritt(p, mathe), null);
});

test('Zu jeder Welt gehört mindestens ein Trick', () => {
  for (const w of mathe.worlds) assert.ok(tricksFuer(mathe, w.id).length, w.id);
});
