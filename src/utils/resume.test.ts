import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgeHref, nextBadge, openBadges, streakResume, woodpeckerResume } from './resume.ts';
import type { Badge } from './badges.ts';

const session = (extra: object) =>
  JSON.stringify({ status: 'training', currentCycle: 2, currentPuzzleIndex: 11, puzzles: new Array(50).fill({}), config: { totalCycles: 4 }, ...extra });

test('a Woodpecker set in the middle', () => {
  assert.deepEqual(woodpeckerResume(session({})), {
    mode: 'woodpecker',
    title: 'Woodpecker Method',
    detail: 'Cycle 2 of 4 · puzzle 12 / 50',
    progress: 61 / 200,
    href: '/woodpecker',
  });
  assert.equal(woodpeckerResume(session({ status: 'cycle_complete' }))?.detail, 'Cycle 2 of 4 done · next: cycle 3');
  assert.equal(woodpeckerResume(session({ status: 'all_complete' })), null);
  assert.equal(woodpeckerResume(session({ status: 'setup' })), null);
  assert.equal(woodpeckerResume('nonsense'), null);
  assert.equal(woodpeckerResume(null), null);
  const review = JSON.stringify({ status: 'training', review: true, resume: JSON.parse(session({ currentCycle: 3 })) });
  assert.equal(woodpeckerResume(review)?.detail, 'Cycle 3 of 4 · puzzle 12 / 50');
});

test('a streak left running', () => {
  assert.equal(streakResume(JSON.stringify({ streak: 7 }))?.detail, 'Your streak of 7 is still going');
  assert.equal(streakResume(null), null);
});

test('the next badge is the one most of the way there', () => {
  const b = (id: string, progress: number, target: number, earned = false) => ({ id, group: 'puzzles', progress, target, earned }) as Badge;
  assert.equal(nextBadge([b('a', 1, 1, true), b('b', 0.5, 100), b('c', 0.8, 500), b('d', 0.8, 25)])?.id, 'd');
  assert.equal(nextBadge([b('a', 1, 1, true)]), null);
  const daily = { ...b('daily-7', 5 / 7, 7), group: 'daily' } as Badge;
  const puzzles = b('puzzles-500', 0.6, 500);
  assert.equal(nextBadge([daily, puzzles])?.id, 'daily-7');
  assert.equal(nextBadge([daily, puzzles], { daily: true, trained: false })?.id, 'puzzles-500', 'today\'s daily puzzle is done');
  assert.equal(nextBadge([b('days-7', 0.9, 7), puzzles], { daily: false, trained: true })?.id, 'puzzles-500');
  assert.equal(badgeHref({ ...b('survival-20', 0, 20), group: 'streak' }), '/survival');
  assert.equal(badgeHref({ ...b('daily-7', 0, 7), group: 'daily' }), '/daily');
});

test('openBadges: every badge still to earn, closest first, the ones done for today at the end', () => {
  const b = (id: string, progress: number, target: number, earned = false) => ({ id, group: 'puzzles', progress, target, earned }) as Badge;
  const daily = { ...b('daily-7', 0.9, 7), group: 'daily' } as Badge;
  const list = openBadges([b('a', 1, 1, true), b('b', 0.5, 100), daily, b('c', 0.8, 500), b('d', 0.8, 25)], { daily: true, trained: false });
  assert.deepEqual(list.map((x) => x.id), ['d', 'c', 'b', 'daily-7']);
});
