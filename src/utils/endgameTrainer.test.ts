import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { lessonBySlug } from '../theory/endgames.ts';
import { FREE_ENDGAMES } from './access.ts';
import { ENDGAME_GROUPS, ENDGAME_LIST, HOLD_MOVES, endgameState } from './endgameTrainer.ts';

test('every endgame is a legal position with a goal, a lesson and a name of its own', () => {
  assert.equal(new Set(ENDGAME_LIST.map((e) => e.id)).size, ENDGAME_LIST.length);
  for (const endgame of ENDGAME_LIST) {
    const chess = new Chess(endgame.fen);
    assert.equal(endgameState(chess, endgame, 0), 'playing', endgame.id);
    if (endgame.lesson) assert.ok(lessonBySlug(endgame.lesson), endgame.lesson);
  }
  // Positions of the same name stand together, with the numbers 2, 3 … from the second one on.
  ENDGAME_LIST.forEach((e, at) => {
    const before = ENDGAME_LIST[at - 1];
    assert.equal(e.option, before?.title === e.title ? (before.option ?? 1) + 1 : undefined, e.id);
  });
  assert.equal(new Set(ENDGAME_LIST.map((e) => `${e.title} ${e.option ?? 1}`)).size, ENDGAME_LIST.length);
  assert.equal(new Set(ENDGAME_LIST.map((e) => e.fen)).size, ENDGAME_LIST.length);
});

test('the list goes chapter by chapter, and no chapter is empty', () => {
  const runs = (key: (e: (typeof ENDGAME_LIST)[number]) => string) => ENDGAME_LIST.map(key).filter((k, at, all) => k !== all[at - 1]);
  assert.deepEqual(runs((e) => e.group), ENDGAME_GROUPS.map((g) => g.id));
});

test('every name and every tip is translated', () => {
  const dir = new URL('../i18n/lang/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const dict = JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as Record<string, string>;
    for (const text of [...ENDGAME_GROUPS.map((g) => g.label), ...ENDGAME_LIST.flatMap((e) => [e.title, e.tip, ...(e.why ? [e.why] : [])])]) assert.ok(dict[text], `${file}: ${text}`);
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
  // Not mated yet, but lost: that is not a draw.
  assert.equal(endgameState(chess, { player: 'black', goal: 'draw' }, HOLD_MOVES, true), 'failed');
  assert.equal(endgameState(chess, { player: 'white', goal: 'win' }, HOLD_MOVES), 'playing');
});

test('two pawns against a rook: the new queen is the win, unless the rook takes it or the win is gone', () => {
  const pawns = ENDGAME_LIST.find((e) => e.until === 'queen')!;
  assert.equal(endgameState(new Chess('1Q6/8/2P3r1/8/5k2/8/8/2K5 w - - 0 1'), pawns, 0), 'done');
  // Black to move: it could still be taken.
  assert.equal(endgameState(new Chess('1Q6/8/2P3r1/8/5k2/8/8/2K5 b - - 0 1'), pawns, 5), 'playing');
  assert.equal(endgameState(new Chess('1Q6/8/2P3r1/8/5k2/8/8/2K5 w - - 0 1'), pawns, 0, true), 'playing');
  // Everywhere else the win is a checkmate.
  assert.equal(endgameState(new Chess('1Q6/8/2P3r1/8/5k2/8/8/2K5 w - - 0 1'), { player: 'white', goal: 'win' }, 5), 'playing');
});

test('the basic checkmates and one endgame of every other chapter are free', () => {
  const free = (group: string) => ENDGAME_LIST.filter((e) => e.group === group && FREE_ENDGAMES.includes(e.id)).length;
  assert.deepEqual(ENDGAME_GROUPS.map((g) => free(g.id)), [6, 1, 1, 1, 1]);
  assert.equal(FREE_ENDGAMES.length, 10);
});
