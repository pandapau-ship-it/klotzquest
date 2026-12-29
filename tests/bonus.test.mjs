// Regeln der Bonusspiele. Die 3D-Teile laufen nur im Browser, deshalb werden hier nur die Zahlen gelesen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const lies = (f) => readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8');
const zahlen = (text, muster) => [...text.matchAll(muster)].map((m) => Number(m[1]));

test('Bonusspiele zahlen ähnlich viele Münzen: höchstens 210 bis 235', () => {
  const bogen = lies('bogen'), arm = lies('armdruecken'), sprint = lies('sprint');
  const pfeile = zahlen(bogen, /PFEILE = (\d+)/g)[0], ringe = zahlen(bogen, /muenzen: (\d+) \}/g);
  assert.deepEqual(ringe, [...ringe].sort((a, b) => b - a));
  const siege = zahlen(arm, /muenzen: (\d+), gross/g), lohn = JSON.parse(sprint.match(/LOHN = (\[.*?\])/)[1]);
  assert.equal(siege.length, 3);
  assert.equal(lohn.length, 9);
  for (const hoechst of [(pfeile + 1) * ringe[0], siege.reduce((a, b) => a + b) + 30, lohn[0]]) assert.ok(hoechst >= 210 && hoechst <= 235, String(hoechst));
});

test('Armdrücken: jeder Gegner ist schwerer als der vorige', () => {
  const arm = lies('armdruecken'), kraft = zahlen(arm, /kraft: ([\d.]+)/g), takt = zahlen(arm, /takt: ([\d.]+)/g), feld = zahlen(arm, /feld: ([\d.]+)/g);
  for (const i of [1, 2]) assert.ok(kraft[i] > kraft[i - 1] && takt[i] < takt[i - 1] && feld[i] < feld[i - 1]);
});

test('Jedes Bonusspiel hat ein Bild', () => {
  for (const [, bild] of lies('screens/bonus').matchAll(/bild: '([^']+)'/g)) assert.ok(existsSync(new URL(`../assets/${bild}.webp`, import.meta.url)), bild);
});
