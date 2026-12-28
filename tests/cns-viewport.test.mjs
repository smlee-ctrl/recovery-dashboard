import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('live snapshot serves the app shell and nervous-system model', () => {
  assert.equal(existsSync(new URL('../app.html', import.meta.url)), true);
  assert.equal(existsSync(new URL('../src/cnsx.js', import.meta.url)), true);
  assert.equal(existsSync(new URL('../models/ns-body.glb', import.meta.url)), true);
  const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
  assert.match(app, /Today’s activities/);
  assert.match(app, /Nervous system/);
});
