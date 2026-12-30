import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityStats, BADGES, endgameStats, evaluateBadges, newlyEarned, openingStats, woodpeckerStats, type BadgeStats } from './badges.ts';

const ZERO: BadgeStats = {
  puzzles: 0,
  daysTrained: 0,
  trainingDaysInRow: 0,
  woodpeckerCycles: 0,
  woodpeckerSetCycles: 0,
  woodpeckerPerfect: false,
  woodpeckerPerfectBest: 0,
  streakBest: 0,
  survivalBest: 0,
  coordinatesBest: 0,
  coordinatesRowBest: 0,
  blindfoldBest: 0, blindfoldMate2Best: 0, blindfoldMate3Best: 0,
  dailyStreakBest: 0,
  dailySolved: 0,
  endgames: 0, endgameMates: 0,
  openingLines: 0, openings: 0, openingLinesKept: 0,
  level: 1,
};

test('badge ids are unique and nothing is earned at the start', () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  assert.ok(evaluateBadges(ZERO).every((b) => !b.earned));
});

test('badges are earned at their target, with the progress on the way', () => {
  const badges = evaluateBadges({ ...ZERO, puzzles: 150, streakBest: 25, level: 12 });
  const byId = Object.fromEntries(badges.map((b) => [b.id, b]));
  assert.ok(byId['puzzles-1'].earned && byId['puzzles-100'].earned && !byId['puzzles-500'].earned);
  assert.equal(byId['puzzles-500'].progress, 0.3);
  assert.ok(byId['streak-25'].earned && !byId['streak-50'].earned);
  assert.ok(byId['level-10'].earned && !byId['level-25'].earned);
});

test('the first look remembers what is earned without announcing it; later only the new ones', () => {
  const before = evaluateBadges({ ...ZERO, puzzles: 120 });
  const first = newlyEarned(before, null);
  assert.deepEqual(first.fresh, []);
  assert.ok(first.seen.has('puzzles-100'));
  const after = evaluateBadges({ ...ZERO, puzzles: 120, streakBest: 10 });
  const next = newlyEarned(after, first.seen);
  assert.deepEqual(next.fresh.map((b) => b.id), ['streak-5', 'streak-10']);
  assert.deepEqual(newlyEarned(after, next.seen).fresh, []);
});

test('badges added later are not announced when they were earned before they existed', () => {
  const now = evaluateBadges({ ...ZERO, puzzles: 1200 });
  // Seen before December 2026: puzzles-1/100/500 were announced, puzzles-50 and puzzles-1000 did not exist yet.
  const old = new Set(['puzzles-1', 'puzzles-100', 'puzzles-500']);
  const r = newlyEarned(now, old);
  // a later batch (puzzles-250) is caught up the same way
  assert.ok(r.seen.has('puzzles-250'));
  assert.deepEqual(r.fresh, []);
  assert.ok(r.seen.has('puzzles-1000'));
  const later = newlyEarned(evaluateBadges({ ...ZERO, puzzles: 2100 }), r.seen);
  assert.deepEqual(later.fresh.map((b) => b.id), ['puzzles-2000']);
});

test('Woodpecker and activity numbers', () => {
  const rec = (key: string, correct: number, incorrect: number) => ({ key, completedAt: 1, correct, incorrect, accuracy: 0, timeMs: 1, puzzleCount: correct + incorrect, difficulty: 'medium' });
  const w = woodpeckerStats([rec('s1:1', 9, 1), rec('s1:2', 10, 0), rec('s1:3', 10, 0), rec('s2:1', 5, 0)]);
  assert.deepEqual(w, { woodpeckerCycles: 4, woodpeckerSetCycles: 3, woodpeckerPerfect: true, woodpeckerPerfectBest: 10 });
  const day = (sessions: number, puzzles: number) => ({ sessions, ms: 1, puzzles, correct: puzzles, wrong: 0 });
  const a = activityStats({ '2026-12-06': day(1, 5), '2026-12-07': day(2, 10), '2026-12-08': day(1, 1) }, new Date(2026, 11, 8, 12).getTime());
  assert.deepEqual(a, { puzzles: 16, daysTrained: 3, trainingDaysInRow: 3 });
});

test('every badge can be earned: no more than 9 cycles of one set, and the squares in a row without a mistake', () => {
  // Premium allows at most 9 cycles of one Woodpecker set.
  for (const badge of BADGES.filter((b) => b.description.includes('cycles of one Woodpecker set'))) assert.ok(badge.target <= 9, badge.id);
  // Nobody finds 30 or 40 squares in 30 seconds: those badges count squares in a row without a mistake instead.
  for (const badge of BADGES.filter((b) => b.description.includes('in 30 seconds'))) assert.ok(badge.target <= 25, badge.id);
  const rows = evaluateBadges({ ...ZERO, coordinatesRowBest: 31 }).filter((b) => b.id.startsWith('coordinates-row-'));
  assert.deepEqual(rows.map((b) => [b.id, b.earned]), [['coordinates-row-30', true], ['coordinates-row-20', true], ['coordinates-row-40', false]]);
});

test('the flawless Woodpecker badges count the puzzles of the best cycle without a mistake', () => {
  const cycle = (key: string, correct: number, incorrect: number) => ({ key, completedAt: 1, correct, incorrect, accuracy: 0, timeMs: 1, puzzleCount: correct + incorrect, difficulty: 'medium' });
  assert.equal(woodpeckerStats([cycle('a:1', 50, 1), cycle('b:1', 25, 0), cycle('c:1', 10, 0)]).woodpeckerPerfectBest, 25);
  const earned = evaluateBadges({ ...ZERO, woodpeckerPerfectBest: 25 }).filter((b) => b.earned).map((b) => b.id);
  assert.ok(earned.includes('woodpecker-perfect-20') && !earned.includes('woodpecker-perfect-30'));
});

test('the new badges, earned before they existed, are not announced all at once', () => {
  const badges = evaluateBadges({ ...ZERO, coordinatesRowBest: 45, woodpeckerPerfectBest: 50 });
  const { fresh } = newlyEarned(badges, new Set(['#v2', '#v3']));
  assert.deepEqual(fresh.map((b) => b.id).filter((id) => id.includes('-row-') || id.includes('perfect-')), []);
});

test('the endgames and the opening lines earn badges, and everybody who did them before gets them without a message', () => {
  const solved = Object.fromEntries(['two-rooks', 'queen-mate', 'rook-mate', 'two-bishops', 'bishop-knight', 'lucena'].map((id) => [id, 'solved']));
  const ends = endgameStats(JSON.stringify({ ...solved, philidor: 'shown', 'gone-from-the-list': 'solved' }));
  assert.deepEqual(ends, { endgames: 6, endgameMates: 5 });
  assert.deepEqual(endgameStats(null), { endgames: 0, endgameMates: 0 });
  const line = (box: number) => ({ box, due: '2026-12-31', at: 1 });
  const lines = openingStats({ 'italian-game:a': line(0), 'italian-game:b': line(5), 'ruy-lopez:c': line(1) });
  assert.deepEqual(lines, { openingLines: 3, openings: 2, openingLinesKept: 1 });
  const badges = evaluateBadges({ ...ZERO, ...ends, ...lines });
  const mine = badges.filter((b) => b.earned).map((b) => b.id);
  assert.deepEqual(mine, ['endgames-1', 'endgames-mates', 'openings-1', 'openings-kept']);
  const old = newlyEarned(badges, new Set(['#v2', '#v3', '#v4']));
  assert.deepEqual(old.fresh, []);
  assert.deepEqual(newlyEarned(evaluateBadges({ ...ZERO, ...ends, ...lines, openingLines: 10 }), old.seen).fresh.map((b) => b.id), ['openings-10']);
});

test('the last badges of the endgames and the openings can be earned: they ask for what there is', async () => {
  const { ENDGAME_LIST } = await import('./endgameTrainer.ts');
  const { TRAINER_LINES } = await import('./trainerOpenings.ts');
  const target = (id: string) => BADGES.find((b) => b.id === id)!.target;
  assert.equal(target('endgames-all'), ENDGAME_LIST.length);
  assert.equal(target('endgames-mates'), ENDGAME_LIST.filter((e) => e.group === 'basic' && e.goal === 'win').length);
  assert.equal(target('openings-all'), TRAINER_LINES.length);
});
