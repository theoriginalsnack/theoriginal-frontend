import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routePath, stageOf, viewFor, type Pt } from './trackingMap.ts';

test('the view holds every point, also for a short trip', () => {
  for (const pts of [[[300, 375], [305, 380]], [[100, 60], [420, 560]], [[300, 375]]] as Pt[][]) {
    const v = viewFor(pts);
    assert.ok(v.w >= 130);
    for (const [x, y] of pts) assert.ok(x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h);
  }
});

test('no route without two different places', () => {
  assert.equal(routePath([[1, 1]]), '');
  assert.equal(routePath([[1, 1], [1, 1]]), '');
  assert.match(routePath([[1, 1], [9, 9]]), /^M1\.0 1\.0 Q/);
});

test('stages', () => {
  assert.equal(stageOf('PENDING'), 0);
  assert.equal(stageOf('DELIVERED'), 4);
  assert.equal(stageOf('RETURN_REQUESTED'), 4);
  assert.equal(stageOf('CANCELLED'), -1);
});
