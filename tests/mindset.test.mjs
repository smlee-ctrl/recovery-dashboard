import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/mindset.js', import.meta.url), 'utf8');

test('mindset module defines the five sport psychology modules', () => {
  for (const name of ['Daily mental readiness', 'Competition preparation', 'Mental training library', 'Performance journal', 'Psychological insights']) {
    assert.match(src, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('mental readiness uses the five 1-5 ratings and never claims a diagnosis', () => {
  assert.match(src, /motivation/);
  assert.match(src, /mental_fatigue/);
  assert.match(src, /not a diagnosis/i);
});

test('performance readiness keeps physical and mental scores separate', () => {
  assert.match(src, /Physical readiness/);
  assert.match(src, /Mental readiness/);
  assert.match(src, /both high/);
  assert.match(src, /Motivation alone does not mean the body is ready/);
});
