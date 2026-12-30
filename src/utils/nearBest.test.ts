import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nearBest } from './nearBest.ts';

test('a run near the best says how much it was short, one far from it says nothing', () => {
  assert.equal(nearBest(12, 14), '2 short of your best');
  assert.equal(nearBest(14, 14), 'You matched your best');
  assert.equal(nearBest(30, 40), '10 short of your best');
  assert.equal(nearBest(29, 40), null);
  assert.equal(nearBest(1, 4), '3 short of your best');
});

test('nothing without a best, for an empty run, or for a new best', () => {
  assert.equal(nearBest(0, 0), null);
  assert.equal(nearBest(0, 2), null);
  assert.equal(nearBest(9, 7), null);
});
