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

const b = await import('./spotBlunder.ts');
const { BLUNDER_POSITIONS } = await import('./blunderPositions.ts');
const DAY = '2026-12-31';
const NEXT = '2027-01-01';

beforeEach(() => store.clear());

describe('the positions of Spot the Blunder', () => {
  it('are legal, each from another puzzle, and both moves and the punishment can be played', () => {
    assert.ok(BLUNDER_POSITIONS.length >= 250, String(BLUNDER_POSITIONS.length));
    assert.equal(new Set(BLUNDER_POSITIONS.map((p) => p.id)).size, BLUNDER_POSITIONS.length);
    for (const p of BLUNDER_POSITIONS) {
      const play = (chess: Chess, uci: string) => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
      play(new Chess(p.fen), p.good);
      const chess = new Chess(p.fen);
      assert.ok(!chess.inCheck(), p.id);
      play(chess, p.bad);
      assert.ok(p.line.length % 2 === 1, `${p.id}: the opponent has the last word`);
      for (const uci of p.line) play(chess, uci);
      assert.ok(p.rating >= 600 && p.rating < 2300);
    }
  });
  it('give nothing away: both moves take something or neither does, and both give check or neither does', () => {
    for (const p of BLUNDER_POSITIONS) {
      const [bad, good] = [p.bad, p.good].map((uci) => new Chess(p.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4) }));
      assert.notEqual(p.bad, p.good);
      assert.equal(bad.isCapture() || bad.isEnPassant(), good.isCapture() || good.isEnPassant(), p.id);
      assert.equal(/[+#]/.test(bad.san), /[+#]/.test(good.san), p.id);
    }
  });
});

describe('a round', () => {
  it('has ten different positions from easy to hard, new ones first, and both moves in either order', () => {
    const seen = new Set(BLUNDER_POSITIONS.filter((_, i) => i % 3 !== 0).map((p) => p.id));
    let badFirst = 0;
    for (let i = 0; i < 60; i++) {
      const round = b.pickRound(BLUNDER_POSITIONS, seen);
      assert.equal(new Set(round.map((p) => p.id)).size, b.BLUNDER_ROUND);
      assert.deepEqual(round.map((p) => p.rating), round.map((p) => p.rating).sort((x, y) => x - y));
      assert.ok(round.every((p) => !seen.has(p.id)));
      for (const p of round) {
        assert.deepEqual([...p.moves].sort(), [p.bad, p.good].sort());
        if (p.moves[0] === p.bad) badFirst += 1;
      }
    }
    assert.ok(badFirst > 220 && badFirst < 380, String(badFirst));
    assert.equal(b.pickRound(BLUNDER_POSITIONS, new Set(BLUNDER_POSITIONS.map((p) => p.id))).length, b.BLUNDER_ROUND);
  });
});

it('a guest has one round, a free account one a day of its own, Premium as many as they like', () => {
  const play = (tier: 'guest' | 'free', day: string) => {
    for (let i = 0; i < b.BLUNDER_ROUND; i++) b.saveBlunderAnswer(`g${i}`, i % 2 === 0, tier, day);
  };
  const open = (tier: 'guest' | 'free' | 'premium', day: string) => b.canStartRound(tier, b.loadBlunderSeen(), b.loadBlunderToday(), day);
  assert.ok(open('guest', DAY));
  play('guest', DAY);
  assert.ok(!open('guest', DAY) && !open('guest', NEXT) && open('free', DAY));
  play('free', DAY);
  assert.ok(!open('free', DAY) && open('free', NEXT) && open('premium', DAY));
});

it('the best round: only a better one counts', () => {
  assert.deepEqual(b.saveBlunderBest(0), { best: 0, isNewBest: false });
  assert.deepEqual(b.saveBlunderBest(7), { best: 7, isNewBest: true });
  assert.deepEqual(b.saveBlunderBest(6), { best: 7, isNewBest: false });
  assert.equal(b.loadBlunderBest(), 7);
});
