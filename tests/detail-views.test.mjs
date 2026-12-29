import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');

test('sleep, readiness and clarity details restore from the query string', () => {
  assert.match(app, /DETAIL_NAME\[v\]/);
  assert.match(app, /set\('view', view\)/);
  assert.match(app, /function renderDetail\(/);
  assert.match(app, /Time asleep/);
  assert.match(app, /What’s driving it/);
  assert.match(app, /Training readiness/);
  assert.match(app, /Stress through the day/);
});

test('week strip is visual only and uses the current week', () => {
  assert.match(app, /function weekStripNode\(/);
  assert.match(app, /Visual only/);
  const strip = app.slice(app.indexOf('function weekStripNode'), app.indexOf('function renderWeek'));
  assert.doesNotMatch(strip, /onclick|S\.sel\s*=/);
  assert.match(app, /wk-daytog/);
  assert.match(app, /aria-current', 'date'/);
});

test('detail charts handle empty and single-point series', () => {
  assert.match(app, /No readings in these 7 days/);
  assert.match(app, /pts\.length === 1/);
  assert.match(app, /Loading this day/);
});
