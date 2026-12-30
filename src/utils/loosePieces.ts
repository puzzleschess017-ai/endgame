// Loose Pieces (/loose-pieces): positions from real games, and a minute to find the pieces nobody defends. A loose piece is where most tactics
// start: a fork or a discovered attack needs something that hangs. Rules and the best run saved here (no React).
import { Chess } from 'chess.js';

export const LOOSE_SECONDS = 60;
/** A press on a piece that is defended. */
export const LOOSE_PENALTY = 3;
/** For every piece found. */
export const LOOSE_XP = 1;
export const LOOSE_BEST_KEY = 'ctg_loose_pieces_best_v1';
/** A position is worth looking at with at least two pieces to find, and not with so many that they are everywhere. */
const LEAST = 2;
const MOST = 5;

export interface LoosePosition {
  /** "wN" on a square. */
  pieces: Record<string, string>;
  /** The squares of the loose pieces. */
  loose: string[];
}

/**
 * The pieces no piece of their own side defends. Kings and pawns are left out: a king is never taken, and a pawn alone is no tactic.
 * A pinned piece counts as a defender.
 */
export function loosePosition(fen: string): LoosePosition {
  const chess = new Chess(fen);
  const pieces: Record<string, string> = {};
  const loose: string[] = [];
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece) continue;
      pieces[piece.square] = `${piece.color}${piece.type.toUpperCase()}`;
      if (piece.type !== 'k' && piece.type !== 'p' && chess.attackers(piece.square, piece.color).length === 0) loose.push(piece.square);
    }
  }
  return { pieces, loose };
}

/** The positions of a run: the ones with something to find, those with few pieces on the board first. */
export function looseRun(fens: readonly string[]): LoosePosition[] {
  return fens
    .map(loosePosition)
    .filter(({ loose }) => loose.length >= LEAST && loose.length <= MOST)
    .sort((a, b) => Object.keys(a.pieces).length - Object.keys(b.pieces).length);
}

/** Positions of real games: the puzzles of the database before they start, from easy to hard ones. */
export async function fetchLoose(doFetch: typeof fetch = (...args) => fetch(...args)): Promise<LoosePosition[]> {
  const response = await doFetch('/api/puzzles/ladder?start=600&step=30&count=60');
  if (!response.ok) throw new Error('Could not load the positions. Check your connection.');
  const { puzzles } = (await response.json()) as { puzzles?: Array<{ fen: string }> };
  const run = looseRun((puzzles ?? []).map((p) => p.fen));
  if (run.length === 0) throw new Error('Could not load the positions. Check your connection.');
  return run;
}

export function loadLooseBest(): number {
  try {
    const value = Number(localStorage.getItem(LOOSE_BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

export function saveLooseBest(found: number): { best: number; isNewBest: boolean } {
  const before = loadLooseBest();
  if (found <= before) return { best: before, isNewBest: false };
  try {
    localStorage.setItem(LOOSE_BEST_KEY, String(found));
  } catch {
    // storage unavailable: the run still counts for this visit
  }
  return { best: found, isNewBest: true };
}
