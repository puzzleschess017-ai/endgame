// Knight's Tour (/knights-tour): the knight goes over the whole board and stands on every square exactly once. Three boards: 5×5, 6×6 and the
// whole chessboard. The knight starts on a square from which the tour can be done. Rules and the best results saved here (no React).
import { FILES, isDarkSquare, RANKS } from './coordinates.ts';

export type TourMode = 'easy' | 'medium' | 'hard';

export interface TourBoard {
  id: TourMode;
  label: 'Easy' | 'Medium' | 'Hard';
  size: 5 | 6 | 8;
  /** For a whole tour. */
  xp: number;
  /** The most squares visited. */
  bestKey: string;
}

export const TOUR_BOARDS: readonly TourBoard[] = [
  { id: 'easy', label: 'Easy', size: 5, xp: 15, bestKey: 'ctg_knights_tour_best_easy_v1' },
  { id: 'medium', label: 'Medium', size: 6, xp: 25, bestKey: 'ctg_knights_tour_best_medium_v1' },
  { id: 'hard', label: 'Hard', size: 8, xp: 40, bestKey: 'ctg_knights_tour_best_hard_v1' },
];
export const TOUR_MODE_KEY = 'ctg_knights_tour_mode_v1';

export function tourBoard(id: unknown): TourBoard {
  return TOUR_BOARDS.find((board) => board.id === id) ?? TOUR_BOARDS[0];
}

export function boardSquares(size: number): string[] {
  return RANKS.slice(0, size).flatMap((rank) => FILES.slice(0, size).map((file) => `${file}${rank}`));
}

const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;

/** Where a knight can jump to on a board of `size` × `size`. */
export function knightJumps(square: string, size: number): string[] {
  const file = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const rank = Number(square[1]) - 1;
  return JUMPS.map(([f, r]) => [file + f, rank + r])
    .filter(([f, r]) => f >= 0 && r >= 0 && f < size && r < size)
    .map(([f, r]) => `${FILES[f]}${r + 1}`);
}

/** The squares the knight can go to now: a jump away and not visited yet. */
export function openJumps(path: readonly string[], size: number): string[] {
  const been = new Set(path);
  return path.length === 0 ? [] : knightJumps(path[path.length - 1], size).filter((square) => !been.has(square));
}

/** How many ways out a square would have, once the knight stands there: the fewer, the sooner it should be visited. */
export function waysOut(square: string, path: readonly string[], size: number): number {
  return openJumps([...path, square], size).length;
}

/**
 * The squares a tour can start from. The knight changes the colour of its square with every jump, so on a board with an odd number of squares
 * it has to start on the colour there is one more of, the colour of the corners.
 */
export function tourStarts(size: number): string[] {
  return size % 2 === 0 ? boardSquares(size) : boardSquares(size).filter((square) => isDarkSquare(square) === isDarkSquare('a1'));
}

export function pickStart(size: number, random: () => number = Math.random): string {
  const starts = tourStarts(size);
  return starts[Math.floor(random() * starts.length)];
}

export function loadTourBest(board: TourBoard): number {
  try {
    const value = Number(localStorage.getItem(board.bestKey));
    return Number.isFinite(value) && value > 0 ? Math.min(board.size ** 2, Math.floor(value)) : 0;
  } catch {
    return 0;
  }
}

export function saveTourBest(board: TourBoard, visited: number): void {
  if (visited <= loadTourBest(board)) return;
  try {
    localStorage.setItem(board.bestKey, String(visited));
  } catch {
    // storage unavailable: the tour still counts for this visit
  }
}

export function loadTourMode(): TourMode {
  try {
    return tourBoard(localStorage.getItem(TOUR_MODE_KEY)).id;
  } catch {
    return TOUR_BOARDS[0].id;
  }
}

export function saveTourMode(mode: TourMode): void {
  try {
    localStorage.setItem(TOUR_MODE_KEY, mode);
  } catch {
    // storage unavailable: the choice holds for this visit
  }
}
