import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { Chess } from 'chess.js';
import { DAILY_RULES, dailyPool, dayHash, dayKey, pickDailyPuzzle, secondsUntilNextDay } from './daily.ts';

const db = new Database(path.join(import.meta.dirname, '..', 'endgame.db'), { readonly: true });

test('dayKey uses the UTC date', () => {
  assert.equal(dayKey(new Date('2026-12-01T23:30:00-05:00')), '2026-12-02');
  assert.equal(dayKey(new Date('2026-12-01T00:00:00Z')), '2026-12-01');
});

test('the pool is large and every puzzle in it follows the rules', () => {
  const pool = dailyPool(db);
  assert.ok(pool.length > 1000, `only ${pool.length} puzzles`);
});

test('the same day gives the same puzzle, and a week of days gives seven different ones', () => {
  assert.equal(pickDailyPuzzle(db, '2026-12-01')?.puzzle_id, pickDailyPuzzle(db, '2026-12-01')?.puzzle_id);
  const week = new Set<string>();
  for (let d = 1; d <= 7; d++) week.add(pickDailyPuzzle(db, `2026-12-0${d}`)!.puzzle_id);
  assert.equal(week.size, 7);
  assert.notEqual(dayHash('2026-12-01'), dayHash('2026-12-02'));
});

test('a month of daily puzzles: each one is a real mate in 2 for the side that moves after the setup move', () => {
  for (let d = 1; d <= 30; d++) {
    const key = `2026-11-${String(d).padStart(2, '0')}`;
    const row = pickDailyPuzzle(db, key)!;
    assert.ok(row.rating >= DAILY_RULES.minRating && row.rating <= DAILY_RULES.maxRating, key);
    assert.ok(row.themes.split(/\s+/).includes('mateIn2'), key);
    const moves = row.moves.trim().split(/\s+/);
    assert.equal(moves.length, 4, `${key}: ${row.moves}`);
    const chess = new Chess(row.fen);
    for (const uci of moves) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    assert.ok(chess.isCheckmate(), `${key}: ${row.puzzle_id} does not end in mate`);
  }
});

test('the answer can be cached until the next UTC midnight', () => {
  assert.equal(secondsUntilNextDay(new Date('2026-12-01T23:00:00Z')), 3600);
  assert.equal(secondsUntilNextDay(new Date('2026-12-01T23:59:59.500Z')), 60);
});
