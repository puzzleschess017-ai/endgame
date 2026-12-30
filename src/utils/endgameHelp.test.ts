import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestReply, hintMove, inTablebase, verdictOf, verdictOfScore } from './endgameHelp.ts';
import type { Outcome, TablebaseResult } from './tablebase.ts';

test('the tablebase tells whether a move keeps the goal', () => {
  // The outcome is the one of the opponent, who is to move.
  assert.equal(verdictOf('win', 'loss'), 'kept');
  assert.equal(verdictOf('win', 'draw'), 'draw');
  assert.equal(verdictOf('win', 'blessed-loss'), 'draw');
  assert.equal(verdictOf('win', 'win'), 'lost');
  assert.equal(verdictOf('draw', 'draw'), 'kept');
  assert.equal(verdictOf('draw', 'cursed-win'), 'kept');
  assert.equal(verdictOf('draw', 'loss'), 'kept');
  assert.equal(verdictOf('draw', 'win'), 'lost');
  assert.equal(verdictOf('win', 'unknown'), null);
});

test('the engine only speaks up when there is no doubt', () => {
  assert.equal(verdictOfScore('win', -235), 'kept');
  assert.equal(verdictOfScore('win', -7), 'draw');
  assert.equal(verdictOfScore('win', 557), 'lost');
  assert.equal(verdictOfScore('win', -9990), 'kept');
  assert.equal(verdictOfScore('draw', 290), 'kept');
  assert.equal(verdictOfScore('draw', 405), 'lost');
  assert.equal(verdictOfScore('draw', null), null);
});

test('up to 7 pieces the tablebase is asked', () => {
  assert.ok(inTablebase('8/8/3k4/8/4K3/3P4/8/8 w - - 0 1'));
  assert.ok(!inTablebase('8/ppp5/8/PPP5/6k1/8/8/6K1 w - - 0 1'));
});

test('the hint is a move that keeps the result', () => {
  const result = (...moves: Array<[string, Outcome]>) => ({ moves: moves.map(([uci, outcome]) => ({ uci, outcome })) }) as unknown as TablebaseResult;
  assert.equal(hintMove(result(['e4d4', 'win'], ['e4e5', 'draw']), 'e4e5'), 'e4d4');
  assert.equal(hintMove(result(['a1a2', 'draw'], ['a1a8', 'draw'], ['a1b1', 'loss']), 'a1a8'), 'a1a8');
  assert.equal(hintMove(result(['a1a2', 'draw'], ['a1b1', 'loss']), 'a1b1'), 'a1a2');
  assert.equal(hintMove(null, 'a1b1'), 'a1b1');
  assert.equal(hintMove(result(), null), null);
});

test('the computer follows the table while the way to mate is known, and the engine in a draw', () => {
  const result = (outcome: Outcome, matein: number | null) => ({ outcome, matein, moves: [{ uci: 'e4e5' }, { uci: 'e4d5' }] }) as TablebaseResult;
  assert.equal(bestReply(result('loss', 12)), 'e4e5');
  assert.equal(bestReply(result('win', 3)), 'e4e5');
  assert.equal(bestReply(result('draw', null)), null);
  assert.equal(bestReply(result('loss', null)), null);
  assert.equal(bestReply(null), null);
});
