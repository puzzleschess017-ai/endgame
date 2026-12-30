import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Chess } from 'chess.js';

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as Storage;

const e = await import('./chessEval.ts');
const { EVAL_POSITIONS } = await import('./evalPositions.ts');
const DAY = '2026-12-30';
const NEXT = '2026-12-31';

beforeEach(() => store.clear());

describe('the positions of Chess Eval', () => {
  it('are legal, each from another game, and the best line can be played', () => {
    assert.equal(new Set(EVAL_POSITIONS.map((p) => p.id)).size, EVAL_POSITIONS.length);
    assert.equal(new Set(EVAL_POSITIONS.map((p) => p.fen.split(' ').slice(0, 2).join(' '))).size, EVAL_POSITIONS.length);
    for (const p of EVAL_POSITIONS) {
      const chess = new Chess(p.fen);
      assert.ok(!chess.inCheck() && !chess.isGameOver(), p.id);
      assert.ok(p.line.length > 0, p.id);
      for (const uci of p.line) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    }
  });
  it('have an answer that is not near the border of another one', () => {
    for (const p of EVAL_POSITIONS) {
      const size = p.mate !== null ? 10_000 : Math.abs(p.cp!);
      const { equal, better, winning } = e.EVAL_LIMITS;
      assert.ok(size <= equal || (size >= better[0] && size <= better[1]) || size >= winning, `${p.id}: ${p.cp}`);
    }
  });
  it('are as many for every answer, and enough for many rounds', () => {
    const counts = [-2, -1, 0, 1, 2].map((c) => EVAL_POSITIONS.filter((p) => e.classOf(p) === c).length);
    assert.equal(new Set(counts).size, 1, counts.join());
    assert.ok(EVAL_POSITIONS.length >= 400, String(EVAL_POSITIONS.length));
  });
});

describe('a round', () => {
  it('has ten different positions with every answer among them, and new ones before those already seen', () => {
    const seen = new Set(EVAL_POSITIONS.slice(0, EVAL_POSITIONS.length - 60).map((p) => p.id));
    for (let i = 0; i < 50; i++) {
      const round = e.pickRound(EVAL_POSITIONS, seen);
      assert.equal(new Set(round.map((p) => p.id)).size, e.EVAL_ROUND);
      assert.equal(new Set(round.map((p) => e.classOf(p))).size, 5);
      assert.ok(round.every((p) => !seen.has(p.id)));
    }
    assert.equal(e.pickRound(EVAL_POSITIONS, new Set(EVAL_POSITIONS.map((p) => p.id))).length, e.EVAL_ROUND);
  });
  it('gives 10 points for the right answer, 5 one step away and nothing further off', () => {
    assert.deepEqual([e.pointsFor(1, 1), e.pointsFor(2, 1), e.pointsFor(0, 1), e.pointsFor(-1, 1), e.pointsFor(-2, 2)], [10, 5, 5, 0, 0]);
    assert.deepEqual([[0, null], [140, null], [-140, null], [500, null], [null, 7], [null, -7]].map(([cp, mate]) => e.classOf({ cp, mate })), [0, 1, -1, 2, 2, -2]);
  });
});

describe('how many rounds a plan opens', () => {
  const play = (tier: 'guest' | 'free' | 'premium', day: string, from: number) => {
    for (let i = 0; i < e.EVAL_ROUND; i++) e.saveEvalAnswer(`g${from + i}`, i % 2 === 0, tier, day);
  };
  const open = (tier: 'guest' | 'free' | 'premium', day: string) => e.canStartRound(tier, e.loadEvalSeen(), e.loadEvalToday(), day);
  it('a guest one, and the account made after it a round of its own the same day', () => {
    assert.ok(open('guest', DAY));
    play('guest', DAY, 0);
    assert.ok(!open('guest', DAY) && !open('guest', NEXT));
    assert.ok(open('free', DAY));
  });
  it('a free account one a day, Premium as many as they like', () => {
    play('free', DAY, 0);
    assert.ok(!open('free', DAY));
    assert.ok(open('free', NEXT) && open('premium', DAY));
  });
});

it('the best round: only a better one counts', () => {
  assert.deepEqual(e.saveEvalBest(0), { best: 0, isNewBest: false });
  assert.deepEqual(e.saveEvalBest(65), { best: 65, isNewBest: true });
  assert.deepEqual(e.saveEvalBest(40), { best: 65, isNewBest: false });
  assert.equal(e.loadEvalBest(), 65);
});
