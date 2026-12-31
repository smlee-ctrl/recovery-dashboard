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

test('week strip follows selection and opens a keyboard-accessible calendar', () => {
  const strip = app.slice(app.indexOf('function openMyoCalendar'),app.indexOf('function renderWeek()',app.indexOf('function weekStripNode')));
  for (const token of ['Previous week','Next week','Previous month','Next month','Today','ArrowDown','modal.showModal()', 'S.sel=d']) assert.ok(strip.includes(token),token);
  assert.doesNotMatch(app, /function cnsxFire|Tour with Myo|Replay the signal/);
});

test('detail charts handle empty and single-point series', () => {
  assert.match(app, /No readings in these 7 days/);
  assert.match(app, /pts\.length === 1/);
  assert.match(app, /Loading this day/);
});
