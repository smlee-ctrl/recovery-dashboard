import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('../src/fg-guide.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/fg-guide.css', import.meta.url), 'utf8');
const ctx = { window: {} };
vm.runInNewContext(js, ctx);
const G = ctx.window.MyoGuide;

test('app loads the guide after the Figma layer', () => {
  assert.match(app, /src\/fg-guide\.css/);
  const a = app.indexOf('<script src="src/figma.js">'), b = app.indexOf('<script src="src/fg-guide.js">');
  assert.ok(a > 0 && b > a, 'fg-guide.js loads after figma.js');
});

test('the shared Myo hero ships as a small webp', () => {
  const p = new URL('../assets/myo/guide-hero.webp', import.meta.url);
  assert.ok(existsSync(p));
  assert.ok(statSync(p).size < 60000);
  assert.match(js, /assets\/myo\/guide-hero\.webp/);
});

test('session length is 3, 5 or 10 minutes and defaults to 5', () => {
  assert.deepEqual([...G.LENGTHS], [3, 5, 10]);
  assert.equal(G.courseState({}, 'box').len, 5);
  assert.equal(G.courseState({ box: { len: 10 } }, 'box').len, 10);
  assert.equal(G.courseState({ box: { len: 7 } }, 'box').len, 5);
});

test('session grid: done, current and upcoming', () => {
  const done = [1, 2];
  assert.equal(G.nextSession(done), 3);
  assert.equal(G.tileState(1, done), 'done');
  assert.equal(G.tileState(3, done), 'current');
  assert.equal(G.tileState(4, done), 'upcoming');
  assert.equal(G.nextSession([]), 1);
  assert.deepEqual([...G.courseState({ box: { done: [2, 2, 1, 99, 'x'] } }, 'box').done], [1, 2]);
  assert.deepEqual({ ...G.readStore('not json') }, {});
});

test('the countdown plan fills the chosen length and keeps step order', () => {
  const steps = [['a', 60], ['b', 60], ['c', 60], ['d', 30]];
  const rows = G.plan(steps, 3);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].from, 0);
  assert.equal(rows[rows.length - 1].to, 180);
  assert.equal(G.stepAt(rows, 0), 0);
  assert.equal(G.stepAt(rows, 179), 3);
  assert.equal(G.fmt(299.2), '5:00');
  assert.equal(G.fmt(61), '1:01');
  assert.equal(G.fmt(-3), '0:00');
});

test('guide follows Myo rules', () => {
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(css + js, /monospace|italic|purple|violet/i);
  assert.doesNotMatch(css, /border-radius:\s*(999|9999|100)px/);
  assert.doesNotMatch(js, /\u2014/, 'no em dashes');
  assert.doesNotMatch(js, /[\u{1F300}-\u{1FAFF}\u2728]/u, 'no emoji or sparkles');
  assert.doesNotMatch(js, /\bquiet\b/i);
});

test('every mental drill has a Myo card image for the library carousels', () => {
  const ids = [...app.matchAll(/\{id: '([a-z]+)', cat: '(imagery|selftalk|focus|arousal|goals|confidence|pressure)'/g)].map((m) => m[1]);
  assert.ok(ids.length >= 14);
  for (const id of ids) {
    const p = new URL('../assets/myo/guide-cards/' + id + '.webp', import.meta.url);
    assert.ok(existsSync(p), id);
    assert.ok(statSync(p).size < 30000, id + ' card image is small');
  }
  assert.match(js, /loading = 'lazy'/);
  assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(css, /grid-auto-columns:min\(330px,85vw\)/);
});
