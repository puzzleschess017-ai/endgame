import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { comboBonus, formatClock, loadSprintBests, nextComboStep, previousComboStep, saveSprintBest, SPRINT_BEST_STORAGE_KEY, SPRINT_LADDER, sprintTarget } from './sprint.ts';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
});

test('formatClock rounds seconds up', () => {
  assert.equal(formatClock(180_000), '3:00');
  assert.equal(formatClock(179_001), '3:00');
  assert.equal(formatClock(59_000), '0:59');
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatClock(-5), '0:00');
});

test('the best of each length is kept apart', () => {
  assert.deepEqual(saveSprintBest(3, 0), { best: 0, isNewBest: false });
  assert.deepEqual(saveSprintBest(3, 12), { best: 12, isNewBest: true });
  assert.deepEqual(saveSprintBest(3, 9), { best: 12, isNewBest: false });
  assert.deepEqual(saveSprintBest(5, 20), { best: 20, isNewBest: true });
  assert.deepEqual(loadSprintBests(), { 3: 12, 5: 20 });
  assert.deepEqual(JSON.parse(store.get(SPRINT_BEST_STORAGE_KEY)!), { 3: 12, 5: 20 });
});

test('the combo gives time back at its steps', () => {
  assert.deepEqual([1, 2, 3, 4, 6, 10, 15, 16, 20, 25].map(comboBonus), [0, 0, 3000, 0, 5000, 7000, 10000, 0, 10000, 10000]);
  assert.deepEqual(nextComboStep(0), { at: 3, bonusMs: 3000 });
  assert.deepEqual(nextComboStep(3), { at: 6, bonusMs: 5000 });
  assert.deepEqual(nextComboStep(15), { at: 20, bonusMs: 10000 });
  assert.deepEqual(nextComboStep(22), { at: 25, bonusMs: 10000 });
  assert.deepEqual([0, 3, 7, 15, 22].map(previousComboStep), [0, 3, 6, 15, 20]);
});

test('the difficulty of a run follows the curve', () => {
  const wanted = { 1: 800, 40: 1600, 80: 2000, 120: 2200, 200: 2400 };
  for (const [n, rating] of Object.entries(wanted)) assert.equal(sprintTarget(Number(n)), rating, `puzzle ${n}`);
  for (let n = 1; n < SPRINT_LADDER.maxStart; n++) assert.ok(sprintTarget(n + 1) > sprintTarget(n), `puzzle ${n + 1} is harder than ${n}`);
  assert.equal(sprintTarget(60), 1800); // between two points: a straight line
  assert.ok(sprintTarget(SPRINT_LADDER.maxStart) >= 3200, 'the ladder goes to the hardest puzzles of the database');
});
