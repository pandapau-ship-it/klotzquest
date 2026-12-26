import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from '../tools/build-sw.mjs';
test('sw.js passt zum aktuellen Stand der App (sonst: npm run sw)', () => {
  assert.equal(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), build());
});

test('alle App-Dateien sind gültiges JavaScript', () => {
  const root = fileURLToPath(new URL('../js', import.meta.url));
  for (const f of readdirSync(root, { recursive: true }).filter((x) => x.endsWith('.js'))) execFileSync(process.execPath, ['--check', `${root}/${f}`]);
});
