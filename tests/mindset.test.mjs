import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/mindset.js', import.meta.url), 'utf8');

test('mindset module keeps the five check-in ratings', () => {
  for (const name of ['motivation', 'confidence', 'focus', 'stress', 'fatigue']) {
    assert.match(src, new RegExp(name));
  }
});

test('mental tools stay framed as training support', () => {
  assert.match(src, /mental_fatigue|fatigue/);
  assert.match(src, /check-in/i);
});
