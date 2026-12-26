import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../tools/build-sw.mjs';
test('sw.js passt zum aktuellen Stand der App (sonst: npm run sw)', () => {
  assert.equal(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), build());
});
