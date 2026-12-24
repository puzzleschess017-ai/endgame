import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missedKind } from './missedKind.ts';

test('a knight that attacks the king and a rook is a fork', () => {
  assert.equal(missedKind('r3k3/7p/8/1N6/8/8/8/4K3 b - - 0 1', 'h7h6', 'b5c7'), 'fork');
});

test('taking a piece, giving check and promoting have their own words', () => {
  assert.equal(missedKind('4k3/7p/8/8/8/8/q7/R3K3 b - - 0 1', 'h7h6', 'a1a2'), 'capture');
  assert.equal(missedKind('4k3/7p/8/8/8/8/8/R3K3 b - - 0 1', 'h7h6', 'a1a8'), 'check');
  assert.equal(missedKind('4k3/P6p/8/8/8/8/8/4K3 b - - 0 1', 'h7h6', 'a7a8q'), 'promotion');
});

test('a quiet move, or moves that do not fit the position, are just a winning move', () => {
  assert.equal(missedKind('4k3/7p/8/8/8/8/8/R3K3 b - - 0 1', 'h7h6', 'a1b1'), 'move');
  assert.equal(missedKind('4k3/7p/8/8/8/8/8/R3K3 b - - 0 1', 'h7h6', 'a1h8'), 'move');
  assert.equal(missedKind('not a fen', 'h7h6', 'a1b1'), 'move');
});
