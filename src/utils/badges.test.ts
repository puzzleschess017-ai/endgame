import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityStats, BADGES, evaluateBadges, newlyEarned, woodpeckerStats, type BadgeStats } from './badges.ts';

const ZERO: BadgeStats = {
  puzzles: 0,
  daysTrained: 0,
  trainingDaysInRow: 0,
  woodpeckerCycles: 0,
  woodpeckerSetCycles: 0,
  woodpeckerPerfect: false,
  streakBest: 0,
  survivalBest: 0,
  coordinatesBest: 0,
  blindfoldBest: 0,
  dailyStreakBest: 0,
  dailySolved: 0,
  ratingPeak: 0,
};

test('badge ids are unique and nothing is earned at the start', () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  assert.ok(evaluateBadges(ZERO).every((b) => !b.earned && b.progress === 0));
});

test('badges are earned at their target, with the progress on the way', () => {
  const badges = evaluateBadges({ ...ZERO, puzzles: 150, streakBest: 25, ratingPeak: 1820 });
  const byId = Object.fromEntries(badges.map((b) => [b.id, b]));
  assert.ok(byId['puzzles-1'].earned && byId['puzzles-100'].earned && !byId['puzzles-500'].earned);
  assert.equal(byId['puzzles-500'].progress, 0.3);
  assert.ok(byId['streak-25'].earned && !byId['streak-50'].earned);
  assert.ok(byId['rating-1800'].earned && !byId['rating-2000'].earned);
});

test('the first look remembers what is earned without announcing it; later only the new ones', () => {
  const before = evaluateBadges({ ...ZERO, puzzles: 120 });
  const first = newlyEarned(before, null);
  assert.deepEqual(first.fresh, []);
  assert.ok(first.seen.has('puzzles-100'));
  const after = evaluateBadges({ ...ZERO, puzzles: 120, streakBest: 10 });
  const next = newlyEarned(after, first.seen);
  assert.deepEqual(next.fresh.map((b) => b.id), ['streak-10']);
  assert.deepEqual(newlyEarned(after, next.seen).fresh, []);
});

test('Woodpecker and activity numbers', () => {
  const rec = (key: string, correct: number, incorrect: number) => ({ key, completedAt: 1, correct, incorrect, accuracy: 0, timeMs: 1, puzzleCount: correct + incorrect, difficulty: 'medium' });
  const w = woodpeckerStats([rec('s1:1', 9, 1), rec('s1:2', 10, 0), rec('s1:3', 10, 0), rec('s2:1', 5, 0)]);
  assert.deepEqual(w, { woodpeckerCycles: 4, woodpeckerSetCycles: 3, woodpeckerPerfect: true });
  const day = (sessions: number, puzzles: number) => ({ sessions, ms: 1, puzzles, correct: puzzles, wrong: 0 });
  const a = activityStats({ '2026-12-06': day(1, 5), '2026-12-07': day(2, 10), '2026-12-08': day(1, 1) }, new Date(2026, 11, 8, 12).getTime());
  assert.deepEqual(a, { puzzles: 16, daysTrained: 3, trainingDaysInRow: 3 });
});
