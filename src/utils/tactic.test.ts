import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { tacticOf } from './tactic.ts';

/** The tactic after `move` was played in `fen`. */
function after(fen: string, move: string, pv: string[]) {
  const chess = new Chess(fen);
  chess.move({ from: move.slice(0, 2), to: move.slice(2, 4) });
  return tacticOf(chess.fen(), pv);
}

// The positions marked "game" are from games of players rated about 1000, with the line of the engine.

test('a fork that wins a piece', () => {
  // Nc7+ attacks the king and the queen, and wins the queen (game).
  assert.equal(after('r1bqkb1r/pp3p1p/5np1/1NnP4/8/1P2BN2/P4PPP/R2Q1RK1 b kq - 0 14', 'd8d5', ['b5c7', 'e8e7', 'c7d5', 'f6d5', 'e3c5', 'e7e8', 'c5d4']), 'fork');
  assert.equal(after('r3k3/7p/8/1N6/8/8/8/4K3 b - - 0 1', 'h7h6', ['b5c7', 'e8d7', 'c7a8', 'd7c6']), 'fork');
});

test('a pin: the pinned piece is taken, or it cannot take back', () => {
  // The bishop pins the knight to the king, and the pawn wins it.
  assert.equal(after('4k3/p7/2n5/8/3P4/8/8/4KB2 b - - 0 1', 'a7a6', ['f1b5', 'e8e7', 'b5c6', 'e7d6']), 'pin');
  // The queen takes a knight that the pinned pawn only seems to guard.
  assert.equal(after('6k1/p4pp1/6n1/8/2B5/6Q1/8/6K1 b - - 0 1', 'a7a6', ['g3g6', 'a6a5']), 'pin');
});

test('a piece that hangs', () => {
  // The rook on d2 (game).
  assert.equal(after('3r2k1/Np5p/n5p1/5pB1/1n6/5P2/P5PP/2R3K1 b - - 0 27', 'd8d2', ['g5d2', 'b4a2', 'c1b1', 'a6b4']), 'piece');
});

test('a piece not taken back is a missed piece too', () => {
  assert.equal(after('4k3/8/2n5/8/3N4/2P5/8/4K3 b - - 0 1', 'c6d4', ['c3d4', 'e8e7']), 'piece');
});

test('a piece won only at the end of a long quiet line was not there to be seen', () => {
  assert.equal(after('4k3/7p/8/8/8/3n4/8/R3K3 b - - 0 1', 'h7h6', ['e1e2', 'h6h5', 'a1a2', 'h5h4', 'e2d3', 'e8e7']), null);
});

test('the exchange: a rook for a knight or a bishop', () => {
  assert.equal(after('4k3/p4r2/8/4N3/8/8/5B2/4K3 b - - 0 1', 'a7a6', ['e5f7', 'e8f7', 'f2e3', 'f7e6']), 'exchange');
});

test('no tactic: a quiet move, a pawn, an even trade, or one that is still going on', () => {
  assert.equal(after('4k3/7p/8/8/8/8/8/R3K3 b - - 0 1', 'h7h6', ['a1b1', 'e8e7']), null);
  assert.equal(after('4k3/7p/8/8/8/8/8/R3K3 b - - 0 1', 'h7h6', ['a1h1', 'e8e7', 'h1h6', 'e7e8']), null);
  // Knight takes knight, and a pawn takes back.
  assert.equal(after('4k3/3p4/2n5/p7/3N4/8/8/4K3 b - - 0 1', 'a5a4', ['d4c6', 'd7c6', 'e1e2', 'e8e7']), null);
  // A knight takes a guarded knight, and the line stops there.
  assert.equal(after('4k3/3p4/2n5/p7/3N4/8/8/4K3 b - - 0 1', 'a5a4', ['d4c6']), null);
  assert.equal(after('4k3/P6p/8/8/8/8/8/4K3 b - - 0 1', 'h7h6', ['a7a8q', 'e8e7']), null, 'a promotion is none of these');
});
