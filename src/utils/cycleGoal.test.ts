import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cycleGoalMs } from './cycleGoal.ts';

test('no goal before the first cycle is done', () => {
  assert.equal(cycleGoalMs([], 10), null);
});

test('half the time of the last cycle', () => {
  assert.equal(cycleGoalMs([{ totalTimeMs: 900_000 }, { totalTimeMs: 600_000 }], 10), 300_000);
});

test('not below 10 seconds a puzzle', () => {
  assert.equal(cycleGoalMs([{ totalTimeMs: 150_000 }], 10), 100_000);
});

test('already faster than that: the goal is last time', () => {
  assert.equal(cycleGoalMs([{ totalTimeMs: 80_000 }], 10), 80_000);
});
