import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../src/figma.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/figma.css', import.meta.url), 'utf8');

test('app loads the Figma screen layer', () => {
  assert.match(app, /src\/figma\.css/);
  assert.match(app, /src\/figma\.js/);
  assert.match(css, /--fg-sage: #5f7553/);
});

test('every Figma phone frame has a route', () => {
  for (const page of [
    'overview', 'weekly', 'readiness', 'readiness-detail', 'sleep', 'sleep-detail', 'heart', 'body', 'clarity',
    'checkin', 'mind', 'mind-clarity', 'training', 'plan',
    'session-run', 'session-run-live', 'session-strength', 'session-weight',
    'lift-readiness', 'coach', 'you', 'settings', 'account', 'notifications',
    'units', 'support', 'mydata', 'streak', 'devices', 'calendar', 'sheets'
  ]) {
    assert.match(js, new RegExp("['\"]" + page + "['\"]"));
  }
});

test('Figma assets used by the screens are in the repo', () => {
  for (const file of [
    'assets/figma/figure.png',
    'assets/figma/torchbearer.png',
    'assets/figma/weather-band.png',
    'assets/figma/icon-home.svg',
    'assets/figma/icon-calendar.svg',
    'assets/figma/icon-mental.svg',
    'assets/figma/myo-face.png',
    'assets/figma/icon-info.svg',
    'assets/figma/icon-chevron-left.svg',
    'assets/figma/icon-chevron-right.svg',
    'src/figma-rings.js'
  ]) {
    assert.equal(existsSync(new URL('../' + file, import.meta.url)), true, file);
  }
});

test('particle rings use the Figma 396-dot master and overview labels', () => {
  const rings = readFileSync(new URL('../src/figma-rings.js', import.meta.url), 'utf8');
  assert.match(app, /src\/figma-rings\.js/);
  assert.match(rings, /MYO_RING_PARTICLES/);
  assert.equal((rings.match(/\[/g) || []).length > 396, true);
  assert.match(js, /Readiness/);
  assert.match(js, /fg-pager/);
  assert.match(js, /#A6B89A/);
  assert.doesNotMatch(js, /planWord\(r\.recovery\), FG\.ring === 'readiness'/);
  assert.match(css, /--fg-bg: #ffffff/);
});

test('desktop widths keep the sidebar shell and phone widths keep the Figma shell', () => {
  assert.match(js, /max-width: 1099px/);
  assert.match(css, /@media \(max-width: 1099px\)/);
  assert.match(css, /@media \(min-width: 1100px\)/);
  assert.match(app, /min-width: 1100px/);
});

test('waitlist page is unchanged by the app shell', () => {
  const wait = readFileSync(new URL('../waitlist.html', import.meta.url), 'utf8');
  assert.match(wait, /Join the Myo waitlist/);
  assert.doesNotMatch(wait, /src\/figma\.js/);
});
