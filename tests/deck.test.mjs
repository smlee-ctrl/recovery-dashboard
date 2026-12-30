import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const app = read('app.html');
const js = read('src/fg-deck.js');
const css = read('src/fg-deck.css');
const fig = read('src/figma.js');

test('app loads the deck after the Figma layer', () => {
  assert.ok(app.indexOf('href="src/fg-deck.css"') > app.indexOf('href="src/figma.css"'));
  assert.ok(app.indexOf('src="src/fg-deck.js"') > app.indexOf('src="src/figma.js"'));
  assert.match(app, /window\.MyoDeck/);
  assert.match(app, /assets\/myo\/deck\//);
});

test('every motivation card has its Myo picture', () => {
  const ids = [...app.matchAll(/\['(?:confidence|discipline|focus|resilience|competition|fear|consistency|belief)', '([a-z]\d)'/g)].map((m) => m[1]);
  const unique = [...new Set(ids)];
  assert.equal(unique.length, 16);
  for (const id of unique) {
    const f = new URL('../assets/myo/deck/' + id + '.webp', import.meta.url);
    assert.ok(existsSync(f), id + ' picture is missing');
    assert.ok(statSync(f).size < 60000, id + ' picture is too heavy for the web');
  }
});

test('the deck is plain JS with no libraries', () => {
  assert.doesNotMatch(js, /\bimport\b|require\(|gsap|React|tailwind/i);
  assert.match(js, /prefers-reduced-motion/);
  assert.match(js, /DeviceMotionEvent/);
  assert.match(js, /requestPermission/);
  assert.match(js, /navigator\.vibrate/);
  assert.match(js, /ArrowRight/);
  assert.match(js, /aria-roledescription/);
});

test('the fan keeps the seven source slots', () => {
  for (const s of ['rot: -21, scale: 0.7756, x: -30, y: 7.3', 'rot: -14, scale: 0.8498, x: -22, y: 4.0', 'rot: -7, scale: 0.9346, x: -11, y: 1.3', 'rot: 0, scale: 1, x: 0, y: 0']) {
    assert.ok(js.includes(s), s);
  }
});

test('deck styles follow the Myo brand rules', () => {
  assert.doesNotMatch(css, /999px|border-radius:\s*50%|font-style:\s*italic|monospace|purple/i);
  assert.match(css, /backface-visibility: hidden/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  for (const r of css.matchAll(/border-radius:\s*(\d+)px/g)) assert.ok(+r[1] <= 16, 'radius ' + r[1]);
});

test('Mindset rows open app views instead of Devices', () => {
  assert.match(fig, /openLegacy\('mind:cards'/);
  assert.match(fig, /A\(\)\.openMind/);
  assert.match(app, /openMind\(tab\)/);
});

test('visible deck copy stays short', () => {
  const m = js.match(/const COPY = (\{[\s\S]*?\});\n/);
  assert.ok(m, 'COPY map present');
  const copy = JSON.parse(m[1]);
  const words = (s) => s.trim().split(/\s+/).length;
  assert.equal(Object.keys(copy).length, 16);
  for (const [id, c] of Object.entries(copy)) {
    assert.ok(words(c.title) >= 2 && words(c.title) <= 4, id + ' title is 2 to 4 words');
    assert.ok(words(c.why) <= 12, id + ' why is 12 words or fewer');
    assert.doesNotMatch(c.title + c.line + c.why, /\u2014|quiet/i);
  }
  assert.doesNotMatch(js, /'Try this'|'Why it matters'|mdeck-cat/);
  assert.match(js, /'Tap to flip\. Hold to shuffle\.'/);
  assert.match(js, /Why it matters: ' \+ cur\.apply/, 'screen readers still get the full reasoning');
});

test('sort sheet and Figma page parts around the deck', () => {
  assert.match(js, /function openSort\(/);
  assert.match(js, /M\.sheet\(\{ title: o\.title \|\| 'Sort cards by'/, 'reuses the glass sheet from fg-motion');
  assert.match(js, /setAttribute\('role', 'radiogroup'\)/);
  assert.match(js, /setAttribute\('role', 'radio'\)/);
  assert.match(js, /'Shuffling' : 'Shuffle'/);
  assert.match(js, /window\.MyoDeck = \{ mount, toolbar, openSort, intro, backButton/);
  assert.match(app, /D\.toolbar\(\{title: 'Sort cards by'/);
  assert.match(app, /onPick: k => \{ MCS\.cat = k; MCS\.i = 0; MCS\.flip = false; mcSave\(\); renderAll\(\); \}/, 'the choice persists through mcSave');
  assert.match(css, /\.mdeck-opt \{[^}]*border-radius: var\(--r-card, 16px\)/);
  assert.match(css, /\.mdeck-chip \{[^}]*backdrop-filter: blur\(20px\)/);
  assert.doesNotMatch(css, /999px|italic/);
});
