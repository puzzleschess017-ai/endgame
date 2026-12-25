import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isChristmasTime } from './season.ts';

test('the tree stands from 1 December to 14 January', () => {
  assert.equal(isChristmasTime(new Date(2026, 10, 30)), false);
  assert.equal(isChristmasTime(new Date(2026, 11, 1)), true);
  assert.equal(isChristmasTime(new Date(2027, 0, 14)), true);
  assert.equal(isChristmasTime(new Date(2027, 0, 15)), false);
});
