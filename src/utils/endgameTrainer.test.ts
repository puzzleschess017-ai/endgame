import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { lessonBySlug } from '../theory/endgames.ts';
import { ENDGAME_LIST, HOLD_MOVES, endgameState } from './endgameTrainer.ts';

test('every endgame is a legal position with a goal, a lesson and a name of its own', () => {
  assert.equal(new Set(ENDGAME_LIST.map((e) => e.id)).size, ENDGAME_LIST.length);
  for (const endgame of ENDGAME_LIST) {
    const chess = new Chess(endgame.fen);
    assert.equal(endgameState(chess, endgame, 0), 'playing', endgame.id);
    assert.ok(lessonBySlug(endgame.lesson), endgame.lesson);
  }
});

test('a mate for the player wins, a mate against the player or a draw does not', () => {
  const mate = new Chess('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(endgameState(mate, { player: 'white', goal: 'win' }, 5), 'done');
  assert.equal(endgameState(mate, { player: 'black', goal: 'draw' }, 5), 'failed');
  const stalemate = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(endgameState(stalemate, { player: 'white', goal: 'win' }, 5), 'failed');
  assert.equal(endgameState(stalemate, { player: 'black', goal: 'draw' }, 5), 'done');
});

test('a draw is held after enough moves; a win still has to be played out', () => {
  const chess = new Chess('4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1');
  assert.equal(endgameState(chess, { player: 'black', goal: 'draw' }, HOLD_MOVES - 1), 'playing');
  assert.equal(endgameState(chess, { player: 'black', goal: 'draw' }, HOLD_MOVES), 'done');
  assert.equal(endgameState(chess, { player: 'white', goal: 'win' }, HOLD_MOVES), 'playing');
});
