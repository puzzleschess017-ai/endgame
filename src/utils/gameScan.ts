// Goes through a game quickly and finds the chances the player missed. Every position gets a short look (one line, a low
// depth); only the moves that may have been a big mistake are then searched properly (five lines, deeper).
// Pure code: the engine is handed in as a function, so it is tested with a fake one.
import { Chess } from 'chess.js';
import type { EngineLine } from '../engine/uci.ts';
import {
  capped,
  findMissed,
  gamePositions,
  MAX_MATE,
  BLUNDER_DROP,
  TACTIC_DROP,
  scoreOf,
  missedTactic,
  MOVES_SEEN,
  STILL_A_GAME,
  verdictFromLines,
  winChance,
  type Check,
  type OwnGame,
  type OwnPuzzle,
  type Verdict,
} from './ownGames.ts';

/** Asks the engine about a position: `lines` best lines, `depth` half-moves deep, best first. */
export type Evaluate = (fen: string, depth: number, lines: number) => Promise<EngineLine[]>;

export interface ScanOptions {
  /** Every position: a short look. */
  quickDepth: number;
  /** The moves that looked like a mistake: is it one? */
  sureDepth: number;
  /** The mistakes: the best five lines (MOVES_SEEN). Many stop here: any move would have done, or it was not that bad. */
  linesDepth: number;
  /** What is left is a puzzle unless this last look says otherwise. */
  fullDepth: number;
  /** How far from the real limits (STILL_A_GAME, BLUNDER_DROP) the short look may be and still ask for the next one. */
  margin: number;
  sureMargin: number;
}

export const SCAN: ScanOptions = { quickDepth: 9, sureDepth: 12, linesDepth: 11, fullDepth: 14, margin: 0.07, sureMargin: 0.03 };

/** What one game holds: the puzzles made of the missed tactics, and how many blunders the player made in it in all. */
export interface Scanned {
  puzzles: OwnPuzzle[];
  blunders: number;
}

/** A blunder as the chess sites count them, in any position, also one that was lost already. `before` and `after` are for the player. */
export function isBlunder(before: number, after: number, margin = 0): boolean {
  return winChance(before) - winChance(after) >= BLUNDER_DROP - margin;
}

/** The move takes a piece, not a pawn. */
function takesPiece(fen: string, uci: string): boolean {
  try {
    const move = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
    return Boolean(move.captured) && move.captured !== 'p';
  } catch {
    return false;
  }
}

/** True when the short look says this move may have missed something. `before` and `after` are for the player. */
export function worthALook(before: number, after: number, margin: number): boolean {
  // A mate in up to MAX_MATE moves (or one more: the short look may count it a move too long) that is no longer there.
  const mateScore = 10000 - (MAX_MATE + 1) * 10;
  if (before >= mateScore) return after < before;
  return winChance(before) >= STILL_A_GAME - margin && winChance(before) - winChance(after) >= TACTIC_DROP - margin;
}

/**
 * The chances missed in one game (see findMissed) and the number of blunders, or null when `stopped` said so on the way.
 * `onMove` is called for every position, for the progress bar.
 */
export async function scanGame(
  game: OwnGame,
  evaluate: Evaluate,
  onMove: (done: number, of: number) => void = () => {},
  stopped: () => boolean = () => false,
  options: ScanOptions = SCAN,
): Promise<Scanned | null> {
  const positions = gamePositions(game.moves);
  const count = positions.length;
  if (count === 0) return { puzzles: [], blunders: 0 };
  // The position after the last move: a game often ends with the opponent resigning in it. (Mate or a draw: no look needed.)
  const end = new Chess(positions[count - 1].fen);
  end.move(positions[count - 1].san);
  const fens = [...positions.map((p) => p.fen), ...(end.isGameOver() ? [] : [end.fen()])];
  const look = async (at: number, depth: number, lines: number) => verdictFromLines(await evaluate(fens[at], depth, lines));

  // From the last move back to the first: what the engine saw in the later positions helps it in the earlier ones.
  const quick: Verdict[] = new Array(fens.length);
  for (let i = fens.length - 1; i >= 0; i--) {
    if (stopped()) return null;
    onMove(fens.length - i, fens.length);
    quick[i] = await look(i, options.quickDepth, 1);
  }

  const full: Array<Verdict | undefined> = positions.map(() => undefined);
  let after: Verdict | null = null;
  let blunders = 0;
  for (let i = count - 1; i >= 1; i--) {
    if (positions[i].turn !== game.color || quick[i].best === positions[i].uci) continue;
    // A game that ended on this move: with mate there was nothing to find, with a draw the look at the end is "level".
    if (i + 1 === fens.length && end.isCheckmate()) continue;
    const level: Verdict = { cp: 0, mate: null, best: '' };
    const seen = [scoreOf(quick[i]), -scoreOf(quick[i + 1] ?? level)] as const;
    if (!isBlunder(...seen, options.margin) && !worthALook(...seen, options.margin)) continue;
    if (stopped()) return null;
    // Was it really a mistake? One line each, deeper: most of the moves that looked bad for a moment stop here.
    const next = i + 1 < fens.length ? await look(i + 1, options.sureDepth, 1) : level;
    const sure = await look(i, options.sureDepth, 1);
    if (sure.best === positions[i].uci) continue;
    if (isBlunder(scoreOf(sure), -scoreOf(next))) blunders += 1;
    if (!worthALook(scoreOf(sure), -scoreOf(next), options.sureMargin)) continue;
    const lines = await look(i, options.linesDepth, MOVES_SEEN);
    // Taking a piece may be a tactic whose line is still too short to show it.
    if (!(lines.mate !== null && lines.mate > 0) && !takesPiece(positions[i].fen, lines.best) && !missedTactic(lines, -scoreOf(next), positions[i].fen)) continue;
    if (stopped()) return null;
    full[i] = await look(i, options.fullDepth, MOVES_SEEN);
    // What the move played left, as deep as the best move: only then can the two be compared.
    const left = i + 1 < fens.length ? await look(i + 1, options.fullDepth - 1, 1) : level;
    if (i + 1 < count) full[i + 1] ??= left;
    else after = left;
  }
  return stopped() ? null : { puzzles: findMissed(game, positions, full, after), blunders };
}

/**
 * A puzzle found by the rules of before, looked at again by those of today. A mate stays (it was the whole mating line, checked), and
 * so does what the player has solved.
 */
export async function recheckPuzzle(p: OwnPuzzle, evaluate: Evaluate, options: ScanOptions = SCAN): Promise<Check> {
  if (p.kind === 'mate' || p.solved) return { stays: true };
  const chess = new Chess(p.fen);
  try {
    chess.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] || undefined });
    const asked = chess.fen();
    const verdict = verdictFromLines(await evaluate(asked, options.fullDepth, MOVES_SEEN));
    if (verdict.best !== p.moves[1]) return { stays: false };
    chess.move(p.played);
    const left = chess.isGameOver() ? (chess.isCheckmate() ? 10000 : 0) : -scoreOf(verdictFromLines(await evaluate(chess.fen(), options.fullDepth - 1, 1)));
    const missed = missedTactic(verdict, left, asked);
    return missed ? { stays: true, gain: capped(scoreOf(verdict)), left: capped(left), ...missed } : { stays: false };
  } catch {
    return { stays: false };
  }
}
