import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { lessonBySlug } from '../theory/endgames.ts';
import { ENDGAME_KINDS, ENDGAME_LIST, HOLD_MOVES, endgameState, materialOf } from './endgameTrainer.ts';

test('every endgame is a legal position with a goal, a lesson and a name of its own', () => {
  assert.equal(new Set(ENDGAME_LIST.map((e) => e.id)).size, ENDGAME_LIST.length);
  for (const endgame of ENDGAME_LIST) {
    const chess = new Chess(endgame.fen);
    assert.equal(endgameState(chess, endgame, 0), 'playing', endgame.id);
    if (endgame.lesson) assert.ok(lessonBySlug(endgame.lesson), endgame.lesson);
  }
  assert.equal(new Set(ENDGAME_LIST.map((e) => e.title)).size, ENDGAME_LIST.length);
  assert.equal(new Set(ENDGAME_LIST.map((e) => e.fen)).size, ENDGAME_LIST.length);
});

test('the list goes kind by kind, no kind is empty, and the piece of the kind is on the board', () => {
  const runs = ENDGAME_LIST.map((e) => e.piece).filter((piece, at, all) => piece !== all[at - 1]);
  assert.deepEqual(runs, ENDGAME_KINDS.map((k) => k.piece));
  const letter = { pawn: 'p', rook: 'r', queen: 'q', knight: 'n', bishop: 'b' };
  for (const e of ENDGAME_LIST) assert.ok(e.fen.split(' ')[0].toLowerCase().includes(letter[e.piece]), e.id);
});

test('the material says who has what, the stronger side first, and endgames with the same material stand together', () => {
  assert.equal(materialOf('4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1'), 'krp-kr');
  assert.equal(materialOf('8/8/8/4k3/4P3/4K3/8/8 b - - 0 1'), 'kp-k');
  assert.equal(materialOf('8/K7/5N2/8/8/2k5/3p4/8 w - - 0 1'), 'kn-kp');
  const runs = ENDGAME_LIST.map((e) => `${e.piece} ${materialOf(e.fen)}`).filter((m, at, all) => m !== all[at - 1]);
  assert.equal(new Set(runs).size, runs.length);
});

test('every name and every tip is translated', () => {
  const dir = new URL('../i18n/lang/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const dict = JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as Record<string, string>;
    for (const text of [...ENDGAME_KINDS.map((k) => k.label), ...ENDGAME_LIST.flatMap((e) => [e.title, e.tip])]) assert.ok(dict[text], `${file}: ${text}`);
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
