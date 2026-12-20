import test from 'node:test';
import assert from 'node:assert/strict';
import {clampPan, defaultTransform, MAX_SCALE, minScale, viewSize, zoomAt} from '../src/dashboard/cns/cnsViewport.js';

test('default brain framing keeps the brain larger than a full-image fit', () => {
  const view = defaultTransform(720, 640, 'brain');
  const fit = Math.min(720 / 1264, 640 / 848);
  assert.ok(view.scale > fit);
  assert.ok(view.scale <= MAX_SCALE);
});

test('pan clamp keeps part of the illustration inside the viewport', () => {
  const size = viewSize('brain');
  const lost = clampPan(-4000, -4000, 1.4, 700, 600, size);
  assert.ok(lost.tx > -size.w * 1.4);
  assert.ok(lost.ty > -size.h * 1.4);
  const other = clampPan(4000, 4000, 1.4, 700, 600, size);
  assert.ok(other.tx < 700);
  assert.ok(other.ty < 600);
});

test('pointer-centered zoom stays within min and max scale', () => {
  const start = defaultTransform(800, 640, 'brain');
  const zoomed = zoomAt(start, 99, 400, 320, 800, 640, 'brain');
  assert.equal(zoomed.scale, MAX_SCALE);
  const shrunk = zoomAt(start, 0.01, 400, 320, 800, 640, 'brain');
  assert.equal(shrunk.scale, minScale(800, 640, viewSize('brain')));
});
