import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { alleStuecke } from '../tools/stimme.mjs';
import { gesprochen, stuecke } from '../js/sprache.js';
import { makeRng } from '../js/rng.js';
import { subjects } from '../js/subjects/index.js';

const ordner = new URL('../assets/stimme/', import.meta.url), index = JSON.parse(readFileSync(new URL('index.json', ordner), 'utf8'));

test('Vorlesen: Zahlen und Zeichen werden so gesagt, wie man spricht', () => {
  assert.equal(gesprochen('347 ≈ 350'), 'Aus dreihundertsiebenundvierzig wird dreihundertfünfzig!');
  assert.equal(gesprochen('Was steht da? Eine 7!'), 'Was steht da? Eine Sieben!');
  assert.equal(gesprochen('Zähle in 50er-Schritten vorwärts.'), 'Zähle in Fünfzigerschritten vorwärts.');
  assert.deepEqual(stuecke('Wo liegt die 470? Tippe auf den Zahlenstrahl.'), ['Wo liegt diese Zahl? Tippe auf den Zahlenstrahl.', 'Vierhundertsiebzig.']);
  assert.deepEqual(stuecke('Meine Zahl steht zwei Felder unter 203.'), ['Meine Zahl steht zwei Felder unter dieser Zahl.', 'Zweihundertdrei.']);
  assert.deepEqual(stuecke('? ≈ 300'), []);
});

test('Vorlesen: zu jedem Text gibt es eine Aufnahme', () => {
  const da = (t, wo) => stuecke(t).forEach((s) => assert.ok(index.stuecke[s], `${wo}: „${s}“ fehlt, bitte tools/stimme.py ausführen`));
  for (const [, s] of alleStuecke(60)) assert.ok(index.stuecke[s], `„${s}“ fehlt, bitte tools/stimme.py ausführen`);
  // Dazu ganz andere Zufallszahlen als beim Aufnehmen
  for (const s of subjects) {
    for (const g of s.grund) for (let i = 0; i < 80; i++) for (const a of g.aufgaben(makeRng(`probe${i}`))) da(a.prompt, g.id);
    for (const w of s.worlds) for (const l of w.levels) for (const [f, a] of l.tasks) for (let i = 0; i < 150; i++) {
      const t = f(makeRng(`probe${i}`), a), b = s.beispiel(t, i / 150);
      for (const x of [t.prompt, t.frage, t.view.text, b.prompt, b.view.text, ...b.schritte]) da(x, t.skill);
    }
  }
});

test('Vorlesen: die Pakete sind vollständig', () => {
  const dateien = readdirSync(ordner).filter((f) => f.endsWith('.bin'));
  assert.deepEqual([...index.pakete].sort(), dateien.sort());
  const inhalt = index.pakete.map((p) => readFileSync(new URL(p, ordner)));
  for (const [s, [p, von, lang]] of Object.entries(index.stuecke)) {
    assert.ok(lang > 300 && von + lang <= inhalt[p].length, s);
    assert.equal(inhalt[p].toString('latin1', von, von + 4), 'OggS', s);
  }
});
