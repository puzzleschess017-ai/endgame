// What makes a moment of a game worth solving: a combination. One move wins and no other one does, the chance has just come up, and it
// is more than taking what hangs. Read from the scores of the engine and from the moves; the search itself is in gameScan.ts.
import type { Chess, Move, PieceSymbol } from 'chess.js';

/** A score as one number for the side to move: centipawns, and a mate in n as 10000 - 10n (getting mated: the same below zero). */
export function scoreOf(v: { cp: number | null; mate: number | null }): number {
  if (v.mate !== null) return v.mate > 0 ? 10000 - v.mate * 10 : -10000 - v.mate * 10;
  return v.cp ?? 0;
}

/**
 * A score as the chance to win, 0..1 (the curve Lichess uses). Two pawns matter a lot in a level position and little
 * when a rook up, so the rules below compare chances, not centipawns.
 */
export function winChance(score: number): number {
  const cp = Math.max(-2000, Math.min(2000, score));
  return 1 / (1 + Math.exp(-0.00368208 * cp));
}

/** From this score on it is a mate. */
export const MATE = 9000;
const MATE_IN_1 = 9990;
/** The right move wins: it leaves the side at least this far ahead (centipawns). */
export const WINNING = 170;
/** Every other move is worse by at least this much of the chance to win. */
export const ONE_RIGHT = 0.2;
/** A move ago the side had this much less: the chance has just come up. */
export const CAME_UP = 0.15;
/** This far ahead the game is won anyway. */
export const WON = 300;

/** The limit for being ahead, for a short look that may be off by `margin` (a part of the chance to win). */
const ahead = (margin: number) => WINNING - margin * 400;

/**
 * Whether one move wins and no other one does. `second`: the next best move, null when there is none. Of the mates the fastest is the right
 * one (the task says in how many moves), and of mates in 1 any.
 */
export function oneRightMove(best: number, second: number | null, margin = 0): boolean {
  if (best >= MATE) return second === null || second < best || best === MATE_IN_1;
  return best >= ahead(margin) && (second === null || winChance(best) - winChance(second) >= ONE_RIGHT - margin);
}

/** Whether the chance was not there a move ago. `before`: the best score the same side had then. */
export function cameUp(best: number, before: number, margin = 0): boolean {
  if (best >= MATE && before < MATE) return true;
  return best >= ahead(margin) && winChance(best) - winChance(before) >= CAME_UP - margin;
}

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/** What the captures on one square bring to the side to move, in pawns, when both sides take with the cheapest piece and stop in time. */
export function exchange(chess: Chess, square: string): number {
  const take = chess
    .moves({ verbose: true })
    .filter((m) => m.to === square && m.captured)
    .sort((a, b) => VALUE[a.piece] - VALUE[b.piece])[0];
  if (!take) return 0;
  chess.move(take.san);
  const won = VALUE[take.captured!] - Math.max(0, exchange(chess, square));
  chess.undo();
  return won;
}

/** What a move wins by itself, in pawns: the piece it takes and what a promotion adds, less what the enemy takes back on that square. */
export function winsAtOnce(chess: Chess, move: Move): number {
  const won = (move.captured ? VALUE[move.captured] : 0) + (move.promotion ? VALUE[move.promotion] - 1 : 0);
  if (won === 0) return 0;
  chess.move(move.san);
  const back = Math.max(0, exchange(chess, move.to));
  chess.undo();
  return won - back;
}

/**
 * Nothing to find: a piece that hangs is taken, the one that has just moved is taken (back) without a sacrifice, a pawn becomes a queen
 * unhindered, or the king steps out of check. `last`: the square the enemy has just moved to.
 */
export function isSimple(chess: Chess, move: Move, last: string): boolean {
  if (move.san.endsWith('#')) return false;
  if (move.piece === 'k' && chess.inCheck()) return true;
  const won = winsAtOnce(chess, move);
  return won >= 2 || (move.captured !== undefined && move.to === last && won >= 0);
}

/** The move takes a piece that the combination has won. */
export function collects(chess: Chess, move: Move): boolean {
  return move.captured !== undefined && move.captured !== 'p' && winsAtOnce(chess, move) >= 2;
}

/** A UCI move as chess.js takes it. */
export const parts = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });

/** Looks at a move (UCI) without making it. It has to be legal there. */
export function lookAt(chess: Chess, uci: string): Move {
  const move = chess.move(parts(uci));
  chess.undo();
  return move;
}
