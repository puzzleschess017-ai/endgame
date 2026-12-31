import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayDone, mergeTraining, parseTraining, TRAINING_DAYS_KEPT, trainingRow, withStep, type TrainingLog } from './dailyTraining.ts';
import { shiftDay } from './day.ts';
import { isEmptyData, mergeData, SYNCED_KEYS } from '../sync/data.ts';

const FULL = { puzzles: 5, mate: 1, endgame: 1 };

test('the training of a day is done with five puzzles, a mate in 2 and an endgame', () => {
  const day = '2026-12-31';
  let log: TrainingLog = {};
  for (let i = 0; i < 4; i++) log = withStep(log, 'puzzles', 1, day);
  log = withStep(withStep(log, 'mate', 1, day), 'endgame', 1, day);
  assert.equal(dayDone(log[day]), false, 'one puzzle is missing');
  log = withStep(log, 'puzzles', 40, day);
  assert.equal(dayDone(log[day]), true);
  assert.deepEqual(log[day], FULL, 'more than the goal is not kept');
  assert.equal(dayDone(undefined), false);
});

test('the days in a row go on while today is still open, and a missed day ends them', () => {
  const log = { '2026-12-29': FULL, '2026-12-30': FULL, '2026-12-31': { puzzles: 2 } };
  assert.equal(trainingRow(log, '2026-12-31'), 2);
  assert.equal(trainingRow({ ...log, '2026-12-31': FULL }, '2026-12-31'), 3);
  assert.equal(trainingRow(log, '2027-01-01'), 0);
  assert.equal(trainingRow({}, '2026-12-31'), 0);
  assert.equal(shiftDay('2027-01-01', -1), '2026-12-31');
});

test('two devices: the larger number of each day, kept on the account', () => {
  assert.ok(SYNCED_KEYS.includes('ctg_training_v1'));
  const a = { '2026-12-31': { puzzles: 3 }, '2026-12-30': FULL };
  const b = { '2026-12-31': { puzzles: 2, mate: 1 } };
  const both = { '2026-12-31': { puzzles: 3, mate: 1 }, '2026-12-30': FULL };
  assert.deepEqual(mergeTraining(a, b), both);
  assert.deepEqual(mergeData('training', both, both, 'reconcile'), both, 'the same twice changes nothing');
  assert.equal(isEmptyData('training', null), true);
  assert.equal(isEmptyData('training', a), false);
});

test('a broken save is an empty one, and only the last days stay', () => {
  assert.deepEqual([parseTraining(null), parseTraining([1]), parseTraining({ x: FULL, '2026-12-31': 5, '2026-12-30': { puzzles: 'a', mate: -1 } })], [{}, {}, {}]);
  const long = Object.fromEntries(Array.from({ length: 90 }, (_, i) => [shiftDay('2026-12-31', -i), FULL]));
  assert.equal(Object.keys(parseTraining(long)).length, TRAINING_DAYS_KEPT);
});
