import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import type { EngineLine } from '../engine/uci.ts';
import { accuracyOf, bookMoves, offered, positionKey, rateMove, summarize, type MoveToRate, type RatedMove } from './moveRating.ts';
import { openingBook } from './openingBook.ts';
import { OPENING_ROWS } from './openingLines.ts';

const line = (multipv: number, cp: number | null, pv: string, mate: number | null = null): EngineLine => ({ multipv, depth: 14, cp, mate, pv: pv.split(' ') });
/** Scores are for the side to move: before the move for the player, after it for the other side. */
function rate(before: string, uci: string, lines: EngineLine[], afterLines: EngineLine[], more: Partial<MoveToRate> = {}): RatedMove {
  const chess = new Chess(before);
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return rateMove({ before, look: { lines }, uci, after: chess.fen(), lookAfter: { lines: afterLines }, ...more });
}
const START = new Chess().fen();

test('the more of the chance to win a move gives away, the worse its name', () => {
  const best = [line(1, 30, 'e2e4'), line(2, 25, 'd2d4')];
  const after = (cp: number) => [line(1, -cp, 'e7e5')];
  assert.equal(rate(START, 'e2e4', best, after(30)).rating, 'best');
  assert.equal(rate(START, 'd2d4', best, after(-300)).rating, 'excellent', 'the second best line has its own score of the same search');
  assert.equal(rate(START, 'g1f3', best, after(20)).rating, 'excellent');
  assert.equal(rate(START, 'a2a3', best, after(-5)).rating, 'good');
  assert.equal(rate(START, 'g2g4', best, after(-50)).rating, 'inaccuracy');
  assert.equal(rate(START, 'f2f3', best, after(-100)).rating, 'mistake');
  const blunder = rate(START, 'h2h4', best, after(-400));
  assert.equal(blunder.rating, 'blunder');
  assert.equal(blunder.better, 'e2e4', 'the better move is told');
  assert.equal(rate(START, 'a2a3', best, after(-5)).better, undefined, 'not for a move that is good enough');
});

test('a blunder in a position that is won or lost anyway is none', () => {
  assert.equal(rate(START, 'a2a3', [line(1, 1900, 'e2e4'), line(2, 1800, 'd2d4')], [line(1, -1500, 'e7e5')]).rating, 'excellent');
});

test('in a lost game a bad move is still a bad move', () => {
  // A whole exchange and a knight go in this game while the chance to win stays at 3%: every move of White was called excellent.
  const lost = '3r1rk1/pb1p2bp/1p2p1p1/4qp2/2P5/4NR2/PP2N1PP/1R1Q3K w - - 8 25';
  const lines = [line(1, -711, 'd1d2'), line(2, -746, 'd1b3')];
  const played = rate(lost, 'b1c1', lines, [line(1, 807, 'b7f3')]);
  assert.equal(played.rating, 'mistake', 'the rook on f3 is left to the bishop');
  assert.equal(played.better, 'd1d2');
  assert.equal(rate(lost, 'b1c1', lines, [line(1, 745, 'b7f3')]).rating, 'inaccuracy', 'also when the engine hardly feels it');
  const other = (cp: number) => rate(lost, 'a2a3', [line(1, -700, 'd1e1')], [line(1, -cp, 'g8h8')]).rating;
  assert.equal(other(-730), 'excellent', 'the scores of the engine wander by this much');
  assert.equal(other(-760), 'good');
  assert.equal(other(-900), 'mistake');
  assert.equal(other(-1100), 'blunder');
});

test('walking into a mate is a mistake at least, also from a bad position', () => {
  const mated = [line(1, null, 'd8h4', 1)];
  assert.equal(rate(START, 'g2g4', [line(1, 0, 'e2e4')], mated).rating, 'blunder');
  assert.equal(rate(START, 'g2g4', [line(1, -750, 'e2e4')], mated).rating, 'mistake');
  assert.equal(rate(START, 'g2g4', [line(1, -1500, 'e2e4')], mated).rating, 'inaccuracy');
});

test('a queen offered for a mate is brilliant, taking one that hangs is not', () => {
  // Morphy, the Opera game: 16. Qb8+ Nxb8 17. Rd8#
  const opera = '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16';
  assert.ok(offered(opera, 'b3b8') >= 8);
  assert.equal(rate(opera, 'b3b8', [line(1, null, 'b3b8 d7b8 d1d8', 2), line(2, 20, 'b3e6')], [line(1, null, 'd7b8', -1)]).rating, 'brilliant');
  const hangs = '4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1';
  assert.equal(rate(hangs, 'd1d5', [line(1, 900, 'd1d5'), line(2, -900, 'e1e2')], [line(1, -900, 'e8e7')]).rating, 'best');
});

test('a piece given for nothing is never a good move, also in a won game', () => {
  // A knight goes to g3, where the king takes it. Black is a queen up and wins all the same.
  const won = '2r2r1k/p2q3P/1p2ppp1/2pp1n2/3P1P2/2N1PN2/PP3K2/7R b - - 0 1';
  const lines = [line(1, 952, 'c5d4'), line(2, 934, 'g6g5')];
  const gift = rate(won, 'f5g3', lines, [line(1, -752, 'f2g3')]);
  assert.equal(gift.rating, 'inaccuracy');
  assert.equal(gift.better, 'c5d4');
  assert.equal(rate(won, 'f5d6', lines, [line(1, -752, 'f2e2')]).rating, 'good', 'nothing is given there');
  assert.equal(rate(won, 'f5g3', lines, [line(1, -930, 'f2g3')]).rating, 'excellent', 'the engine sees what the piece is given for');
});

test('a pawn given for nothing is not a good move, a gambit is', () => {
  // 1. e3 Qxe3+: White is two pawns down already, so the chance to win falls by 4% only.
  const worse = 'r1b1kb1r/pppp1ppp/2n5/8/2P2q2/8/PP2P1PP/RN1QKBNR w KQkq - 0 1';
  const lines = [line(1, -329, 'b1c3'), line(2, -342, 'd1d2')];
  assert.equal(offered(worse, 'e2e3', true), 1);
  assert.equal(rate(worse, 'e2e3', lines, [line(1, 393, 'f4e3')]).rating, 'inaccuracy');
  assert.equal(rate(worse, 'b2b3', lines, [line(1, 387, 'f4f6')]).rating, 'good', 'nothing can be taken there');
  // 1... d5 2. cxd5 hits the knight as well.
  const better = 'r1b1kb1r/pppp1ppp/2n5/8/2P5/8/PP2K1PP/RN3BNR b kq - 0 1';
  assert.equal(rate(better, 'd7d5', [line(1, 447, 'd7d6'), line(2, 442, 'g7g6')], [line(1, -371, 'c4d5')]).rating, 'inaccuracy');
  // The Queen's Gambit costs nothing by the engine.
  assert.equal(rate('rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', 'c2c4', [line(1, 35, 'g1f3'), line(2, 32, 'e2e3')], [line(1, -28, 'e7e6')]).rating, 'excellent');
  // Also a rook up, where one pawn less changes nothing.
  const rookUp = '4k3/8/8/3p4/8/8/2P5/R3K3 w Q - 0 1';
  assert.equal(rate(rookUp, 'c2c4', [line(1, 1000, 'a1a5'), line(2, 990, 'e1d2')], [line(1, -930, 'd5c4')]).rating, 'inaccuracy');
  assert.equal(rate(rookUp, 'c2c3', [line(1, 1000, 'a1a5'), line(2, 990, 'e1d2')], [line(1, -930, 'e8d7')]).rating, 'excellent', 'nothing is given there');
  // A little worse than the best, and the other side takes the pawn.
  assert.equal(rate('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'f2f4', [line(1, 35, 'g1f3'), line(2, 25, 'b1c3')], [line(1, 0, 'e5f4')]).rating, 'inaccuracy');
});

test('great is the only move that keeps what the position gives', () => {
  const fen = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
  assert.equal(rate('3r2k1/5ppp/8/8/8/5N2/5PPP/6K1 w - - 0 1', 'f3e1', [line(1, -20, 'f3e1'), line(2, -500, 'f3d2')], [line(1, 20, 'd8d1')]).rating, 'great');
  assert.equal(rate(fen, 'd1d8', [line(1, null, 'd1d8', 1), line(2, 500, 'd1a1')], []).rating, 'best', 'a mate is the best move there is');
});

test('a chance of the other side not taken is a miss, unless the move loses', () => {
  const lines = [line(1, 400, 'e2e4'), line(2, 0, 'd2d4')];
  const last = { to: 'e5', drop: 0.3 };
  assert.equal(rate(START, 'a2a3', lines, [line(1, 0, 'e7e5')], { last }).rating, 'miss');
  assert.equal(rate(START, 'a2a3', lines, [line(1, 600, 'e7e5')], { last }).rating, 'blunder');
  assert.equal(rate(START, 'a2a3', lines, [line(1, 0, 'e7e5')]).rating, 'blunder');
});

test('the only legal move and a book move have their own names', () => {
  assert.equal(rate('7k/8/6K1/8/8/8/8/R7 b - - 0 1', 'h8g8', [line(1, null, 'h8g8', -1)], [line(1, null, 'a1a8', 1)]).rating, 'forced');
  const book = openingBook();
  const chess = new Chess();
  for (const san of ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']) {
    chess.move(san);
    assert.ok(book.has(positionKey(chess.fen())), san);
  }
  assert.equal(rate(START, 'e2e4', [line(1, 30, 'd2d4')], [line(1, -25, 'e7e5')], { book: true }).rating, 'book');
  assert.equal(rate(START, 'e2e4', [line(1, 300, 'd2d4')], [line(1, 300, 'e7e5')], { book: true }).rating, 'blunder', 'a trap in a line is not praised');
});

/** How many of the moves are book. */
const inBook = (sans: string): number => {
  const chess = new Chess();
  return bookMoves(sans.split(' ').map((san) => (chess.move(san), positionKey(chess.fen()))), openingBook());
};

test('the known openings are book, by any order of moves, and what follows is not', () => {
  assert.equal(inBook('d4 c6 c4 d5 Nc3 Nf6'), 6, 'the Slav, begun with 1... c6');
  assert.equal(inBook('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'), 10, 'the Najdorf');
  assert.equal(inBook('d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5'), 12, "the King's Indian");
  assert.equal(inBook('Nf3 d5 d4 Nf6 c4 e6 Nc3'), 7, 'the Queen\'s Gambit by another order');
  assert.ok(inBook('e4 e5 a4 a5 h4 h5 Ra3 Ra6') <= 3, 'nobody plays that');
});

test('every line of the Opening Trainer is in the book (else run scripts/build-opening-book.ts)', () => {
  for (const row of OPENING_ROWS.trim().split('\n')) {
    const sans = (row.split('|')[3] ?? '').split(' ').map((move) => move.split(':')[1]).filter(Boolean);
    assert.equal(inBook(sans.join(' ')), sans.length, row.slice(0, 40));
  }
});

test('the accuracy of a side: 100 for best moves, and one blunder is felt', () => {
  assert.equal(Math.round(accuracyOf(0)), 100);
  assert.ok(accuracyOf(0.5) < 10);
  const move = (rating: RatedMove['rating'], drop: number): RatedMove => ({ rating, drop, accuracy: accuracyOf(drop) });
  assert.deepEqual(summarize([]), { accuracy: null, counts: {} });
  const good = summarize([move('best', 0), move('best', 0), move('good', 0.03)]);
  assert.ok(good.accuracy! >= 94 && good.accuracy! <= 99);
  assert.deepEqual(good.counts, { best: 2, good: 1 });
  assert.ok(summarize([move('best', 0), move('best', 0), move('blunder', 0.5)]).accuracy! < 60);
});
