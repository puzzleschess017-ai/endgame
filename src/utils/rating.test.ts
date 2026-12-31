import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyResult, emptyRating, formatRating, glicko, isProvisional, mergeRating, parseRating, RATING_MAX_STEP, RATING_MIN_RD, RATING_START, ratingSeries } from './rating.ts';

const NOW = new Date(2026, 11, 8, 12).getTime();
const puzzle = (id: string, rating: number) => ({ puzzleId: id, rating, ratingDeviation: 75 });

test('solving raises the rating, missing lowers it, more against a stronger puzzle', () => {
  const up = glicko(1500, 100, 1500, 75, true);
  const down = glicko(1500, 100, 1500, 75, false);
  assert.ok(up.rating > 1500 && down.rating < 1500);
  assert.ok(Math.abs(up.rating - 1500 - (1500 - down.rating)) < 0.01, 'symmetric against an equal puzzle');
  const hard = glicko(1500, 100, 1900, 75, true).rating - 1500;
  const easy = glicko(1500, 100, 1100, 75, true).rating - 1500;
  assert.ok(hard > easy * 3);
});

test('a new player moves fast, a settled one slowly; the deviation has a floor', () => {
  const fresh = applyResult(emptyRating(), puzzle('a', 1500), true, NOW)!;
  assert.equal(fresh.rating - RATING_START, RATING_MAX_STEP);
  const missed = applyResult(emptyRating(), puzzle('a', 900), false, NOW)!;
  assert.equal(RATING_START - missed.rating, RATING_MAX_STEP, 'one wrong move does not take hundreds of points');
  let s = emptyRating();
  for (let i = 0; i < 200; i++) s = applyResult(s, puzzle(`p${i}`, 1500), i % 2 === 0, NOW)!;
  assert.equal(s.rd, RATING_MIN_RD);
  const after = applyResult(s, puzzle('x', 1500), true, NOW)!;
  assert.ok(after.rating - s.rating > 2 && after.rating - s.rating < 15, `settled change ${after.rating - s.rating}`);
});

test('a puzzle far from the rating does not count, but is remembered', () => {
  const s = applyResult(emptyRating(), puzzle('easy', 500), false, NOW)!;
  assert.equal(s.rating, RATING_START);
  assert.equal(s.games, 0);
  assert.deepEqual(s.ids, ['easy']);
});

test('a puzzle counts once, and one without a rating not at all', () => {
  const s = applyResult(emptyRating(), puzzle('a', 1500), true, NOW)!;
  assert.equal(applyResult(s, puzzle('a', 1500), false, NOW), null);
  assert.equal(applyResult(s, { puzzleId: 'b', rating: 0 }, true, NOW), null);
  assert.equal(s.games, 1);
});

test('provisional until the deviation settles; the peak only counts after', () => {
  let s = emptyRating();
  assert.equal(formatRating(s), '1200?');
  s = applyResult(s, puzzle('a', 1700), true, NOW)!;
  assert.ok(isProvisional(s));
  assert.equal(s.peak, 0);
  for (let i = 0; i < 40; i++) s = applyResult(s, puzzle(`p${i}`, Math.round(s.rating)), i % 3 !== 0, NOW)!;
  assert.ok(!isProvisional(s));
  assert.ok(s.peak >= Math.round(s.rating) && s.peak > 0);
  assert.equal(formatRating(s), String(Math.round(s.rating)));
});

test('the day series carries the rating over days without puzzles', () => {
  const s = { ...emptyRating(), games: 3, days: { '2026-12-05': 1510, '2026-12-07': 1530 } };
  const series = ratingSeries(s, 5, NOW);
  assert.deepEqual(series.map((p) => p.rating), [null, 1510, 1510, 1530, 1530]);
  assert.equal(series[4].day, '2026-12-08');
});

test('parse and merge: the copy with more puzzles wins, rated puzzles of both sides are kept', () => {
  assert.deepEqual(parseRating('nonsense'), emptyRating());
  assert.equal(parseRating({ rating: 99999 }).rating, RATING_START);
  const a = { ...emptyRating(), rating: 1600, games: 10, ids: ['a', 'b'], peak: 1610 };
  const b = { ...emptyRating(), rating: 1550, games: 4, ids: ['c'], peak: 1700 };
  const m = mergeRating(a, b);
  assert.equal(m.rating, 1600);
  assert.equal(m.games, 10);
  assert.equal(m.peak, 1700);
  assert.deepEqual([...m.ids].sort(), ['a', 'b', 'c']);
  assert.deepEqual(mergeRating(a, b), mergeRating(b, a));
});
