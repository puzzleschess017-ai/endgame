import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { lessonBySlug } from '../theory/endgames.ts';
import { FREE_ENDGAMES } from './access.ts';
import { MORE_POSITIONS } from './endgamePositions.ts';
import { ENDGAME_GROUPS, ENDGAME_LIST, HOLD_MOVES, isDue, loadReview, POSITIONS, positionKey, positionsOf, positionToPlay, ROW_HOLD_MOVES, saveReview, saveTime, solvedPositions, endgameState } from './endgameTrainer.ts';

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

test('the list goes chapter by chapter, and no chapter is empty', () => {
  const runs = (key: (e: (typeof ENDGAME_LIST)[number]) => string) => ENDGAME_LIST.map(key).filter((k, at, all) => k !== all[at - 1]);
  assert.deepEqual(runs((e) => e.group), ENDGAME_GROUPS.map((g) => g.id));
});

test('every name and every tip is translated', () => {
  const dir = new URL('../i18n/lang/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const dict = JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as Record<string, string>;
    for (const text of [...ENDGAME_GROUPS.map((g) => g.label), ...ENDGAME_LIST.flatMap((e) => [e.title, e.tip])]) assert.ok(dict[text], `${file}: ${text}`);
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

test('the basic checkmates and one endgame of every other chapter are free', () => {
  const free = (group: string) => ENDGAME_LIST.filter((e) => e.group === group && FREE_ENDGAMES.includes(e.id)).length;
  assert.deepEqual(ENDGAME_GROUPS.map((g) => free(g.id)), [5, 1, 1, 1, 1]);
  assert.equal(FREE_ENDGAMES.length, 9);
});

test('every endgame has five positions: other ones, with the same pieces, the same side to move and bishops of the same colours', () => {
  assert.deepEqual(Object.keys(MORE_POSITIONS), ENDGAME_LIST.map((e) => e.id));
  const pieces = (fen: string) => [...fen.split(' ')[0]].filter((c) => /[a-z]/i.test(c)).sort().join('');
  const bishops = (chess: Chess) => {
    const on = chess.board().flat().filter((square) => square?.type === 'b').map((square) => (square!.square.charCodeAt(0) + Number(square!.square[1])) % 2);
    return on.length === 2 ? on[0] === on[1] : null;
  };
  const seen = new Set<string>();
  for (const endgame of ENDGAME_LIST) {
    const all = positionsOf(endgame);
    assert.equal(all.length, POSITIONS, endgame.id);
    for (const fen of all) {
      const chess = new Chess(fen);
      assert.equal(chess.fen(), fen, endgame.id);
      assert.equal(endgameState(chess, endgame, 0), 'playing', fen);
      assert.equal(pieces(fen), pieces(endgame.fen), fen);
      assert.equal(chess.turn(), new Chess(endgame.fen).turn(), fen);
      assert.equal(bishops(chess), bishops(new Chess(endgame.fen)), fen);
      assert.ok(!seen.has(`${fen} ${endgame.goal}`), fen);
      seen.add(`${fen} ${endgame.goal}`);
    }
  }
});

test('the first position keeps the name of the endgame, so what was solved before stays solved', () => {
  assert.equal(positionKey('lucena', 0), 'lucena');
  assert.deepEqual(solvedPositions({ lucena: 'solved', 'lucena#3': 'solved' }, 'lucena'), [true, false, true, false, false]);
  assert.equal(positionToPlay({ lucena: 'solved' }, {}, 'lucena'), 1);
  const all = Object.fromEntries(Array.from({ length: POSITIONS }, (_, at) => [positionKey('lucena', at), 'solved' as const]));
  assert.equal(positionToPlay(all, { 'endgame:lucena': { box: 2, due: '2026-12-30', at: 1 } }, 'lucena'), 2);
});

test('a shorter hold is enough where every move is checked', () => {
  const chess = new Chess('4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1');
  assert.equal(endgameState(chess, { player: 'black', goal: 'draw' }, ROW_HOLD_MOVES, false, ROW_HOLD_MOVES), 'done');
});

test('the best time is the shortest one, and a solved endgame comes back later the better it goes', () => {
  const store = new Map<string, string>();
  const before = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } });
  try {
    assert.ok(saveTime('lucena', 50_000) && !saveTime('lucena', 60_000) && saveTime('lucena', 40_000));
    const day = (n: number) => new Date(Date.UTC(2027, 0, n, 12));
    saveReview('lucena', true, day(1));
    assert.ok(!isDue(loadReview(), 'lucena', day(1)) && isDue(loadReview(), 'lucena', day(2)));
    // Again on the same day: nothing changes. On its day without a mistake: three days until the next time.
    saveReview('lucena', false, day(1));
    saveReview('lucena', true, day(2));
    assert.ok(!isDue(loadReview(), 'lucena', day(4)) && isDue(loadReview(), 'lucena', day(5)));
    saveReview('lucena', false, day(5));
    assert.ok(isDue(loadReview(), 'lucena', day(6)));
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: before });
  }
});
