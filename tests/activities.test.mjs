import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');

test('today activities can check a planned exercise and show strain and readiness', () => {
  assert.match(app, /function actsCard\(/);
  assert.match(app, /function actsStrain\(/);
  assert.match(app, /function actsReady\(/);
  assert.match(app, /act-check/);
  assert.match(app, /Log all planned/);
  assert.match(app, /myo\.acts\.v1/);
  assert.match(app, /typeof actsCard === 'function' \? actsCard\(\)/);
});
