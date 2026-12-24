import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { parseLadderParams, pickLadderPuzzles } from './ladder.ts';

function sample(): Database.Database {
  const db = new Database(':memory:');
  db.exec('CREATE TABLE puzzles (puzzle_id TEXT, fen TEXT, moves TEXT, rating INT, rating_deviation INT, popularity INT, themes TEXT, rand_key INT)');
  const add = db.prepare("INSERT INTO puzzles VALUES (?, 'f', 'a1a2 b1b2', ?, 80, 90, '', ?)");
  let key = 7;
  for (let rating = 400; rating <= 3000; rating++) for (let i = 0; i < 6; i++) add.run(`${rating}-${i}`, rating, (key = (key * 48271) % 2147483647));
  return db;
}
const ids = (db: Database.Database, p: { start: number; step: number; count: number; seed?: number }) => pickLadderPuzzles(db, p).map((r) => r.puzzle_id);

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

test('a seed must be a whole number in range', () => {
  assert.deepEqual(parseLadderParams({ start: '600', step: '30', count: '5', seed: '7' }), { start: 600, step: 30, count: 5, seed: 7 });
  assert.deepEqual(parseLadderParams({ start: '600', step: '30', count: '5' }), { start: 600, step: 30, count: 5 });
  for (const seed of ['0', '-1', '1.5', 'x', '', '2147483648']) assert.equal(parseLadderParams({ seed }), null, seed);
});
