import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelFor, levelTitle, mergeXp, parseXp, startingXp, withXp, xpAtLevel, xpForPuzzle, xpInLastDays, xpToNext } from './xp.ts';

const NOW = new Date(2026, 11, 8, 12).getTime();

test('a harder puzzle gives more XP, from 5 to 30', () => {
  assert.equal(xpForPuzzle(500), 5);
  assert.equal(xpForPuzzle(1500), 15);
  assert.equal(xpForPuzzle(2240), 22);
  assert.equal(xpForPuzzle(3200), 30);
  assert.equal(xpForPuzzle(120), 5);
  assert.equal(xpForPuzzle(NaN), 10);
});

test('levels: 250 XP to level 2, then 150 more for each level', () => {
  assert.equal(xpToNext(1), 250);
  assert.equal(xpToNext(2), 400);
  assert.equal(xpAtLevel(1), 0);
  assert.equal(xpAtLevel(2), 250);
  assert.equal(xpAtLevel(3), 650);
  for (let l = 1; l < 80; l++) assert.equal(xpAtLevel(l + 1) - xpAtLevel(l), xpToNext(l));
  assert.deepEqual(levelFor(0), { level: 1, title: 'Pawn', into: 0, needed: 250, progress: 0 });
  assert.equal(levelFor(249).level, 1);
  assert.equal(levelFor(250).level, 2);
  assert.equal(levelFor(260).into, 10);
  assert.equal(levelFor(12650).level, 12);
});

test('level titles follow the pieces', () => {
  assert.deepEqual([1, 4, 5, 10, 15, 25, 40, 60, 99].map(levelTitle), ['Pawn', 'Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King', 'Grandmaster', 'Grandmaster']);
});

test('XP only grows, counted per day too', () => {
  let s = parseXp(null);
  s = withXp(s, 15, NOW);
  s = withXp(s, 25, NOW);
  s = withXp(s, -40, NOW);
  assert.deepEqual(s, { total: 40, days: { '2026-12-08': 40 } });
  s = withXp(s, 10, NOW - 3 * 86400000);
  assert.equal(xpInLastDays(s, 7, NOW), 50);
  assert.equal(xpInLastDays(s, 1, NOW), 40);
});

test('somebody who trained before starts with 10 XP per puzzle solved', () => {
  assert.deepEqual(startingXp(1265), { total: 12650, days: {} });
});

test('merge: combine adds, reconcile keeps the larger', () => {
  const a = { total: 100, days: { '2026-12-08': 100 } };
  assert.equal(mergeXp(a, a, 'reconcile').total, 100);
  assert.equal(mergeXp(a, a, 'combine').total, 200);
  assert.deepEqual(mergeXp('junk', a, 'reconcile'), a);
});
