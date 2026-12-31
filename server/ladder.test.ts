import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { parseLadderParams, pickLadderPuzzles, type LadderParams } from './ladder.ts';
import { SPRINT_SPREAD, sprintTarget } from '../src/utils/sprint.ts';
import { STREAK_SPREAD, streakLadderAfter, streakTarget } from '../src/utils/streak.ts';

function sample(): Database.Database {
  const db = new Database(':memory:');
  db.exec('CREATE TABLE puzzles (puzzle_id TEXT, fen TEXT, moves TEXT, rating INT, rating_deviation INT, popularity INT, themes TEXT, rand_key INT)');
  const add = db.prepare("INSERT INTO puzzles VALUES (?, 'f', 'a1a2 b1b2', ?, 80, 90, '', ?)");
  let key = 7;
  for (let rating = 400; rating <= 3000; rating++) for (let i = 0; i < 6; i++) add.run(`${rating}-${i}`, rating, (key = (key * 48271) % 2147483647));
  return db;
}
const ids = (db: Database.Database, p: LadderParams) => pickLadderPuzzles(db, p).map((r) => r.puzzle_id);

test('the same seed gives the same puzzles, another seed gives others', () => {
  const db = sample();
  const run = { start: 600, step: 30, count: 30 };
  assert.deepEqual(ids(db, { ...run, seed: 42 }), ids(db, { ...run, seed: 42 }));
  assert.notDeepEqual(ids(db, { ...run, seed: 42 }), ids(db, { ...run, seed: 43 }));
  assert.notDeepEqual(ids(db, run), ids(db, run), 'without a seed every run is new');
});

test('a run that is taken up in the middle goes on with the same puzzles', () => {
  const db = sample();
  const whole = ids(db, { start: 500, step: 40, count: 30, seed: 99 });
  assert.deepEqual(ids(db, { start: 500 + 40 * 11, step: 40, count: 19, seed: 99 }), whole.slice(11));
});

test('with a curve every puzzle is near it, and they come easy to hard', () => {
  const db = sample();
  for (const [curve, target, spread] of [['streak', streakTarget, STREAK_SPREAD], ['sprint', sprintTarget, SPRINT_SPREAD]] as const) {
    for (let seed = 1; seed <= 20; seed++) {
      for (const start of [1, 31, 61, 91]) {
        const ratings = pickLadderPuzzles(db, { curve, start, step: 1, count: 30, seed }).map((r) => r.rating);
        assert.equal(ratings.length, 30);
        ratings.forEach((rating, i) => assert.ok(Math.abs(rating - target(start + i)) <= spread, `${curve}, puzzle ${start + i}: ${rating}`));
        assert.deepEqual(ratings, [...ratings].sort((a, b) => a - b));
      }
    }
  }
});

test('Streak: a run that is taken up again goes on with the same puzzles', () => {
  const db = sample();
  const batch = (start: number) => ids(db, { curve: 'streak', start, step: 1, count: 30, seed: 7 });
  const whole = [...batch(1), ...batch(31)];
  for (const played of [0, 5, 29, 30, 41]) {
    const { start, skip } = streakLadderAfter(played);
    assert.deepEqual(batch(start).slice(skip), whole.slice(played, start + 29), `after ${played}`);
  }
});

test('no puzzle comes back again and again', () => {
  const db = sample();
  const times = new Map<string, number>();
  for (let i = 0; i < 400; i++) for (const id of ids(db, { start: 1000, step: 30, count: 1 })) times.set(id, (times.get(id) ?? 0) + 1);
  // 186 puzzles are near enough. Once, half of the picks were among the same eight.
  const often = [...times.values()].sort((a, b) => b - a).slice(0, 8).reduce((a, b) => a + b, 0);
  assert.ok(often < 100, `the eight most frequent ones make up ${often} of 400`);
});

test('with a curve the rungs are numbers of puzzles', () => {
  assert.deepEqual(parseLadderParams({ curve: 'streak', start: '31', step: '1', count: '30', seed: '7' }), { curve: 'streak', start: 31, step: 1, count: 30, seed: 7 });
  assert.deepEqual(parseLadderParams({ curve: 'streak' }), { curve: 'streak', start: 1, step: 1, count: 30 });
  for (const bad of [{ start: '0' }, { start: '500' }, { step: '25' }, { start: '1.5' }, { count: '61' }]) assert.equal(parseLadderParams({ curve: 'streak', ...bad }), null, JSON.stringify(bad));
  assert.deepEqual(parseLadderParams({ curve: 'sprint', start: '61' }), { curve: 'sprint', start: 61, step: 1, count: 30 });
  for (const curve of ['other', '', 'toString', ['streak']]) assert.equal(parseLadderParams({ curve }), null, String(curve));
  assert.equal(parseLadderParams({ start: '1', step: '1' }), null, 'without the curve a step of one rating point is refused');
});

test('a seed must be a whole number in range', () => {
  assert.deepEqual(parseLadderParams({ start: '600', step: '30', count: '5', seed: '7' }), { start: 600, step: 30, count: 5, seed: 7 });
  assert.deepEqual(parseLadderParams({ start: '600', step: '30', count: '5' }), { start: 600, step: 30, count: 5 });
  for (const seed of ['0', '-1', '1.5', 'x', '', '2147483648']) assert.equal(parseLadderParams({ seed }), null, seed);
});

test('a ladder of one motif has only puzzles with it, each once, and reaches further where there are few', () => {
  const db = sample();
  db.exec("UPDATE puzzles SET themes = 'endgame fork short' WHERE rating % 10 = 0");
  db.exec("UPDATE puzzles SET themes = 'forkish' WHERE rating % 10 = 1");
  db.exec("UPDATE puzzles SET themes = 'pin' WHERE rating BETWEEN 1300 AND 1301");
  const rows = pickLadderPuzzles(db, { start: 1425, step: 30, count: 6, motif: 'fork' });
  assert.equal(new Set(rows.map((r) => r.puzzle_id)).size, 6);
  for (const r of rows) assert.ok(r.themes === 'endgame fork short' && r.rating >= 1410 && r.rating <= 1590, String(r.rating));
  assert.equal(pickLadderPuzzles(db, { start: 1425, step: 30, count: 6, motif: 'pin' }).length, 6);
  assert.deepEqual(pickLadderPuzzles(db, { start: 2425, step: 30, count: 6, motif: 'pin' }), []);
  assert.deepEqual(parseLadderParams({ start: '600', step: '30', count: '6', motif: 'fork' }), { start: 600, step: 30, count: 6, motif: 'fork' });
  for (const bad of [{ motif: 'x' }, { motif: '' }, { motif: ['fork'] }, { motif: 'fork', curve: 'streak' }, { motif: 'fork', seed: '7' }]) assert.equal(parseLadderParams(bad), null, JSON.stringify(bad));
});
