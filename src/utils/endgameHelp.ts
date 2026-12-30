// The help of the Endgame Trainer: does a move throw the goal away, and which move keeps it? Up to 7 pieces the tablebase
// answers, which is exact; with more pieces the score of Stockfish does, and only when it leaves no doubt.
import type { Endgame } from './endgameTrainer.ts';
import { countPieces, fetchTablebase, TABLEBASE_MAX_PIECES, type Outcome, type TablebaseResult } from './tablebase.ts';

/** What a move of the player leaves: the goal can still be reached, or the position is only a draw, or lost. */
export type Verdict = 'kept' | 'draw' | 'lost';
type Goal = Endgame['goal'];

/** A win with less than this for the player is gone; in a won endgame of the list the right moves score above 230. */
const WIN_GONE = 60;
/** A draw with less than this for the player is lost; holding moves can look like -290 to the engine, losing ones start at -400. */
const DRAW_GONE = -350;

/** `outcome`: the result for the opponent, who is to move. null: not known. */
export function verdictOf(goal: Goal, outcome: Outcome): Verdict | null {
  if (outcome === 'unknown') return null;
  if (outcome === 'win') return 'lost';
  return outcome === 'loss' || goal === 'draw' ? 'kept' : 'draw';
}

/** `score`: centipawns for the opponent, who is to move. */
export function verdictOfScore(goal: Goal, score: number | null): Verdict | null {
  if (score === null) return null;
  if (-score <= DRAW_GONE) return 'lost';
  return goal === 'win' && -score <= WIN_GONE ? 'draw' : 'kept';
}

export const inTablebase = (fen: string): boolean => countPieces(fen) <= TABLEBASE_MAX_PIECES;

/** The tablebase on a position of the list, or null when it does not answer in time. */
export async function askTablebase(fen: string): Promise<TablebaseResult | null> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 4000);
  try {
    // Without the move counters: the same position is asked for once.
    const answer = await fetchTablebase([...fen.split(' ').slice(0, 4), '0 1'].join(' '), stop.signal);
    return answer.ok ? answer.result : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The best answer of the computer when the table knows the way to mate: the one that holds out longest, or mates soonest. null: the
 * engine answers. In a drawn position every holding move is the same to the table, and the engine sets the better traps.
 */
export function bestReply(result: TablebaseResult | null): string | null {
  if (!result || result.matein === null || (result.outcome !== 'win' && result.outcome !== 'loss')) return null;
  return result.moves[0]?.uci ?? null;
}

/** The move the hint shows: one that keeps the best result there is. Holding a draw, the engine's move if it is one of those. */
export function hintMove(result: TablebaseResult | null, engineMove: string | null): string | null {
  if (!result || result.moves.length === 0) return engineMove;
  const [best] = result.moves;
  if (best.outcome === 'win') return best.uci;
  const same = result.moves.some((move) => move.uci === engineMove && move.outcome === best.outcome);
  return same ? engineMove : best.uci;
}
