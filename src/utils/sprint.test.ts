import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { formatClock, loadSprintBests, saveSprintBest, sprintStrikesLeft, SPRINT_BEST_STORAGE_KEY } from './sprint.ts';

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

test('strikes left never go below zero', () => {
  assert.equal(sprintStrikesLeft(0), 3);
  assert.equal(sprintStrikesLeft(2), 1);
  assert.equal(sprintStrikesLeft(5), 0);
});

test('the best of each length is kept apart', () => {
  assert.deepEqual(saveSprintBest(3, 0), { best: 0, isNewBest: false });
  assert.deepEqual(saveSprintBest(3, 12), { best: 12, isNewBest: true });
  assert.deepEqual(saveSprintBest(3, 9), { best: 12, isNewBest: false });
  assert.deepEqual(saveSprintBest(5, 20), { best: 20, isNewBest: true });
  assert.deepEqual(loadSprintBests(), { 3: 12, 5: 20 });
  assert.deepEqual(JSON.parse(store.get(SPRINT_BEST_STORAGE_KEY)!), { 3: 12, 5: 20 });
});
