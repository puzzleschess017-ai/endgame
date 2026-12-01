import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { finalPosition, parseDailyStore, sideToPlay, untilNextPuzzle } from './daily.ts';

test('parseDailyStore keeps only well-formed days and results', () => {
  assert.deepEqual(parseDailyStore(null), {});
  assert.deepEqual(parseDailyStore('not json'), {});
  assert.deepEqual(parseDailyStore('[1,2]'), {});
  assert.deepEqual(
    parseDailyStore(JSON.stringify({ '2026-12-01': 'solved', '2026-12-02': 'failed', x: 'solved', '2026-12-03': 'maybe' })),
    { '2026-12-01': 'solved', '2026-12-02': 'failed' },
  );
});

test('the player moves for the side that does not make the setup move', () => {
  assert.equal(sideToPlay('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), 'Black');
  assert.equal(sideToPlay('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'), 'White');
});

test('finalPosition plays the whole solution and shows the mate', () => {
  // the 2026-12-01 daily puzzle: a mate in 2 for Black
  const end = finalPosition('4r3/pp3pk1/5Rb1/3P1nP1/P1P5/5P1K/6P1/2R5 w - - 3 42', ['c4c5', 'e8h8', 'h3g4', 'h8h4']);
  assert.equal(end.orientation, 'black');
  assert.deepEqual(end.lastMove, ['h8', 'h4']);
  assert.equal(end.check, 'white');
  assert.ok(new Chess(end.fen).isCheckmate());
});

test('untilNextPuzzle counts down to the next UTC midnight', () => {
  assert.equal(untilNextPuzzle(new Date('2026-12-01T18:48:00Z')), '5h 12m');
  assert.equal(untilNextPuzzle(new Date('2026-12-01T23:50:00Z')), '10m');
  assert.equal(untilNextPuzzle(new Date('2026-12-01T23:59:59Z')), '1m');
});
