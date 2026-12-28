// The chances missed in the player's own games as a Woodpecker set: the same puzzles again and again, faster every cycle.
// It is an ordinary set of the Woodpecker page (its clock, its cycles, its results), only the puzzles come from here.
import type { CycleCountOption, Puzzle, TrainingConfig, TrainingSession } from '../types';
import type { OwnPuzzle } from './ownGames.ts';

/** A set needs a few puzzles to be worth repeating, and stays short enough to be repeated. */
export const OWN_SET_MIN = 4;
export const OWN_SET_MAX = 100;
export const OWN_CYCLES: CycleCountOption[] = [3, 5, 7];

function plain(p: OwnPuzzle): Puzzle {
  return { puzzleId: p.puzzleId, fen: p.fen, moves: p.moves, rating: p.rating, ratingDeviation: p.ratingDeviation, popularity: p.popularity, themes: p.themes, numMoves: p.numMoves, ...(p.alternatives?.length ? { alternatives: p.alternatives } : {}) };
}

/** The newest puzzles (at most OWN_SET_MAX) as a new Woodpecker set. */
export function ownSession(puzzles: OwnPuzzle[], cycles: CycleCountOption, id: string): TrainingSession {
  const set = puzzles.slice(0, OWN_SET_MAX).map(plain);
  const config: TrainingConfig = { puzzleCount: set.length as TrainingConfig['puzzleCount'], totalCycles: cycles, puzzleMode: 'classic', difficulty: 'mixed' };
  return {
    id,
    config,
    puzzles: set,
    currentCycle: 1,
    currentPuzzleIndex: 0,
    cycleCorrect: 0,
    cycleIncorrect: 0,
    cycleElapsedMs: 0,
    puzzleElapsedMs: 0,
    currentPuzzleFailed: false,
    status: 'training',
    cycleResults: [],
    cycleAttempts: [],
    own: true,
  };
}
