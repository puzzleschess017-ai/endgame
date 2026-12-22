import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tappedMove } from './veil.ts';

const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('a tapped move reads as notation', () => {
  assert.deepEqual(tappedMove(start, 'g1', 'f3'), { san: 'Nf3' });
  assert.equal(tappedMove(start, 'g1', 'g3'), null);
  assert.equal(tappedMove(start, 'e4', 'e5'), null);
});

test('a pawn reaching the last rank asks for the piece', () => {
  const fen = '8/P6k/8/8/8/8/7K/8 w - - 0 1';
  assert.equal(tappedMove(fen, 'a7', 'a8'), 'promotion');
  assert.deepEqual(tappedMove(fen, 'a7', 'a8', 'n'), { san: 'a8=N' });
});
