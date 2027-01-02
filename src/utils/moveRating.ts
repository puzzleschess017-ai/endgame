// How good every move of a game was, in the words chess players know: brilliant, great, best, ... blunder (Board Analysis). Read from the
// scores of the engine before and after the move, as a chance to win (combination.ts). Pure code, tested without an engine.
import { Chess } from 'chess.js';
import type { EngineLine } from '../engine/uci.ts';
import { exchange, isSimple, lookAt, MATE, scoreOf, winChance } from './combination.ts';

export const MOVE_RATINGS = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder', 'forced'] as const;
export type MoveRating = (typeof MOVE_RATINGS)[number];

/** How much of the chance to win (0..1) a move may give away and still be called so. The last three are the limits of Lichess. */
export const EXCELLENT_DROP = 0.02;
export const INACCURACY_DROP = 0.05;
export const MISTAKE_DROP = 0.1;
export const BLUNDER_DROP = 0.15;
/** Great: the second best move is worse by this much. */
const ONLY_GOOD_MOVE = 0.15;
/** Brilliant: at least this much is offered (pawns), the side stands at least level after it, and no other move wins as easily. */
const OFFER = 2;
const STILL_FINE = 0.5;
const WON_ANYWAY = 0.93;
/** A piece given for nothing: this much is lost by the engine too (centipawns). In a won game that is hardly felt as a chance to win. */
const PIECE_GIVEN = 100;
/** The same for a pawn. */
const PAWN_GIVEN = 50;
/** From this far behind (centipawns) the chance to win hardly changes any more: a rook given there costs a few hundredths of it. There a move is
 * also measured by what it gives away, and called at least what the list says. Less than the first step is the noise of the engine. */
const BEHIND = -300;
const GIVEN_BEHIND: ReadonlyArray<readonly [lost: number, drop: number]> = [
  [300, BLUNDER_DROP],
  [180, MISTAKE_DROP],
  [90, INACCURACY_DROP],
  [50, EXCELLENT_DROP],
];
/** There, a piece or a pawn that the other side takes at once: the engine feels so little of it that any loss at all counts (centipawns), and
 * with a loss like a real one a piece is a mistake. */
const TAKEN_BEHIND = 20;
/** Miss: the chance the other side gave away was worth this much, and the position after it is not lost. */
const HAD_CHANCE = 0.7;
const NOT_LOST = 0.35;

/** What the engine says about one position, for the side to move: its two best lines, best first. None when the game is over there. */
export interface PositionLook {
  lines: EngineLine[];
}

export interface RatedMove {
  rating: MoveRating;
  /** The best move there (UCI), when the one played was an inaccuracy or worse. */
  better?: string;
  /** 0..100, as Lichess counts the accuracy of one move. */
  accuracy: number;
  /** How much of the chance to win the move gave away. */
  drop: number;
}

/** The score of a position for the side to move, also when the game is over there. */
export function scoreAt(fen: string, look: PositionLook): number {
  if (look.lines.length > 0) return scoreOf(look.lines[0]);
  return new Chess(fen).isCheckmate() ? -10000 : 0;
}

/** What the other side can win at once after this move, less what the move itself took, in pawns. Pawns left hanging count only with `pawns`;
 * with `square` only what stands there counts. */
export function offered(before: string, uci: string, pawns = false, square?: string): number {
  const chess = new Chess(before);
  const mine = chess.turn();
  const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const took = move.captured ? { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }[move.captured] : 0;
  let most = 0;
  for (const row of chess.board()) {
    for (const piece of row) {
      if (piece && (!square || piece.square === square) && piece.color === mine && (pawns || piece.type !== 'p') && piece.type !== 'k') most = Math.max(most, exchange(chess, piece.square));
    }
  }
  return most - took;
}

/** The accuracy of one move, 0..100 (the formula Lichess has published). */
export function accuracyOf(drop: number): number {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-4.354 * drop) - 3.1669));
}

export interface MoveToRate {
  /** The position before the move, and what the engine says there. */
  before: string;
  look: PositionLook;
  uci: string;
  /** The position after it, and what the engine says there. */
  after: string;
  lookAfter: PositionLook;
  /** The move is in the lines of the Opening Trainer, and so were all before it. */
  book?: boolean;
  /** The move of the other side just before: where it went, and how much it gave away. */
  last?: { to: string; drop: number };
}

export function rateMove({ before, look, uci, after, lookAfter, book = false, last }: MoveToRate): RatedMove {
  const chess = new Chess(before);
  const best = look.lines[0];
  const bestScore = scoreAt(before, look);
  const second = look.lines[1] ? scoreOf(look.lines[1]) : null;
  const isBest = best?.pv[0] === uci;
  // The move the engine has as its second best has a score of the same search: surer than the one of the next position.
  const score = isBest ? bestScore : look.lines[1]?.pv[0] === uci ? scoreOf(look.lines[1]) : -scoreAt(after, lookAfter);
  const mates = new Chess(after).isCheckmate();
  const chances = isBest || mates ? 0 : Math.max(0, winChance(bestScore) - winChance(score));
  // Walking into a mate is never a small thing, also when the position was bad already (the limits of Lichess).
  const walkedIn = chances > 0 && score <= -MATE && bestScore > -MATE ? (bestScore < -999 ? INACCURACY_DROP : bestScore < -700 ? MISTAKE_DROP : BLUNDER_DROP) : 0;
  // A piece or a pawn given for nothing is never a good move, also where it changes little: with a queen more, a knight given takes
  // the chance to win from 97% to 94% only. A gambit or a sacrifice that the engine finds worth it costs next to nothing and stays.
  const lost = isBest || mates || score >= MATE ? 0 : bestScore - score;
  const reply = lost > 0 ? lookAfter.lines[0]?.pv[0] : undefined;
  const taken = reply ? offered(before, uci, true, reply.slice(2, 4)) : 0;
  const gave =
    (taken >= 1 && (chances >= EXCELLENT_DROP || lost >= (taken >= OFFER ? PIECE_GIVEN : PAWN_GIVEN))) ||
    (lost >= PIECE_GIVEN && offered(before, uci) >= OFFER) ||
    (lost >= PAWN_GIVEN && chances >= EXCELLENT_DROP && offered(before, uci, true) >= 1)
      ? INACCURACY_DROP
      : 0;
  // A mate on the board of one of the two scores is no number of pawns: `walkedIn` is the one that measures it.
  const counted = bestScore <= BEHIND && bestScore > -MATE && score > -MATE;
  const hangs = taken >= 1 && lost >= TAKEN_BEHIND ? (taken >= OFFER && lost >= GIVEN_BEHIND[2][0] ? MISTAKE_DROP : INACCURACY_DROP) : 0;
  const behind = counted ? Math.max(hangs, GIVEN_BEHIND.find(([least]) => lost >= least)?.[1] ?? 0) : 0;
  const drop = Math.max(chances, walkedIn, gave, behind);
  const accuracy = accuracyOf(drop);
  const better = isBest || mates || drop < INACCURACY_DROP ? undefined : best?.pv[0];
  const as = (rating: MoveRating): RatedMove => ({ rating, accuracy, drop, ...(better ? { better } : {}) });

  if (chess.moves().length === 1) return as('forced');
  if (book && drop < MISTAKE_DROP) return as('book');
  if (drop < EXCELLENT_DROP) {
    const chance = winChance(score);
    const easy = second !== null && winChance(second) >= WON_ANYWAY;
    if (!mates && chance >= STILL_FINE && !easy && offered(before, uci) >= OFFER) return as('brilliant');
    if (isBest && second !== null && winChance(bestScore) - winChance(second) >= ONLY_GOOD_MOVE && !isSimple(chess, lookAt(chess, uci), last?.to ?? '')) return as(mates ? 'best' : 'great');
    return as(isBest || mates ? 'best' : 'excellent');
  }
  if (drop < INACCURACY_DROP) return as('good');
  if (drop < MISTAKE_DROP) return as('inaccuracy');
  const gift = last !== undefined && last.drop >= MISTAKE_DROP && (bestScore >= MATE || winChance(bestScore) >= HAD_CHANCE);
  if (gift && winChance(score) >= NOT_LOST) return as('miss');
  return as(drop < BLUNDER_DROP ? 'mistake' : 'blunder');
}

/** The position without the two move counters: the same one by another order of moves is the same. */
export const positionKey = (fen: string): string => fen.split(' ').slice(0, 4).join(' ');

/**
 * How many of the first moves of a game are book: all up to the last position that is one of a known opening. So an opening reached by
 * another order of moves is book from its start. `keys`: the positions after each move.
 */
export function bookMoves(keys: string[], known: { has(key: string): boolean }): number {
  let last = 0;
  keys.forEach((key, i) => {
    if (known.has(key)) last = i + 1;
  });
  return last;
}

export interface SideSummary {
  /** 0..100, null when the side has not moved. */
  accuracy: number | null;
  counts: Partial<Record<MoveRating, number>>;
}

/** The moves of a side together: how many of each kind, and its accuracy (half the plain mean, half the harmonic one, so one blunder counts). */
export function summarize(moves: RatedMove[]): SideSummary {
  const counts: SideSummary['counts'] = {};
  for (const { rating } of moves) counts[rating] = (counts[rating] ?? 0) + 1;
  if (moves.length === 0) return { accuracy: null, counts };
  const mean = moves.reduce((sum, m) => sum + m.accuracy, 0) / moves.length;
  const harmonic = moves.length / moves.reduce((sum, m) => sum + 1 / Math.max(1, m.accuracy), 0);
  return { accuracy: Math.round((mean + harmonic) / 2), counts };
}
