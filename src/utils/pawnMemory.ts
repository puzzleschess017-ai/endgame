// Pawn Memory (/pawn-memory): pawns stand on the board for a moment, then they are gone, and the player taps every square they stood
// on. Level 1 has one pawn, every level has one more, until the board is full. Three boards: Easy 4×4, Medium 6×6 and Hard, the whole
// chessboard. The player chooses how long the pawns are seen. One wrong square ends the run.
// Rules, the last choices and the best levels saved here (no React).
import { FILES, RANKS } from './coordinates.ts';

export type MemoryMode = 'easy' | 'medium' | 'hard';

export interface MemoryBoard {
  id: MemoryMode;
  label: 'Easy' | 'Medium' | 'Hard';
  /** Squares on one side. */
  size: 4 | 6 | 8;
  /** As many as the board has squares. */
  levels: number;
  /** XP for every level cleared: a run from a high level must not be worth more than puzzles. */
  xp: number;
  bestKey: string;
}

export const MEMORY_BOARDS: readonly MemoryBoard[] = [
  { id: 'easy', label: 'Easy', size: 4, levels: 16, xp: 1, bestKey: 'ctg_pawn_memory_best_easy_v1' },
  { id: 'medium', label: 'Medium', size: 6, levels: 36, xp: 2, bestKey: 'ctg_pawn_memory_best_medium_v1' },
  // The first board of the game: it keeps the key it had when it was the only one.
  { id: 'hard', label: 'Hard', size: 8, levels: 64, xp: 3, bestKey: 'ctg_pawn_memory_best_v1' },
];

/** How long the pawns can be seen, in seconds. */
export const MEMORY_SECONDS = [5, 10] as const;
export type MemorySeconds = (typeof MEMORY_SECONDS)[number];
export const MEMORY_SECONDS_KEY = 'ctg_pawn_memory_seconds_v1';
/** The board chosen last, on this device. */
export const MEMORY_MODE_KEY = 'ctg_pawn_memory_mode_v1';

export function memoryBoard(id: unknown): MemoryBoard {
  return MEMORY_BOARDS.find((board) => board.id === id) ?? MEMORY_BOARDS[0];
}

/** `level` different squares anywhere on a board of `size` × `size`, from a1. */
export function pickPawns(level: number, size: number, random: () => number = Math.random): Set<string> {
  const rest = RANKS.slice(0, size).flatMap((rank) => FILES.slice(0, size).map((file) => `${file}${rank}`));
  const count = Math.min(level, rest.length);
  const picked = new Set<string>();
  while (picked.size < count) picked.add(rest.splice(Math.floor(random() * rest.length), 1)[0]);
  return picked;
}

/** Where a run may start: level 1, and every tenth level that has been cleared before. */
export function startLevels(best: number, levels: number): number[] {
  const starts = [1];
  for (let level = 10; level <= Math.min(best, levels - 1); level += 10) starts.push(level);
  return starts;
}

export function loadMemoryBest(board: MemoryBoard): number {
  try {
    const value = Number(localStorage.getItem(board.bestKey));
    return Number.isFinite(value) && value > 0 ? Math.min(board.levels, Math.floor(value)) : 0;
  } catch {
    return 0;
  }
}

/** Saves the highest level cleared, if it is higher than before. */
export function saveMemoryBest(board: MemoryBoard, level: number): { best: number; isNewBest: boolean } {
  const before = loadMemoryBest(board);
  if (level <= before) return { best: before, isNewBest: false };
  try {
    localStorage.setItem(board.bestKey, String(level));
  } catch {
    // storage unavailable: the run still counts for this visit
  }
  return { best: level, isNewBest: true };
}

export function loadMemoryMode(): MemoryMode {
  try {
    return memoryBoard(localStorage.getItem(MEMORY_MODE_KEY)).id;
  } catch {
    return MEMORY_BOARDS[0].id;
  }
}

export function saveMemoryMode(mode: MemoryMode): void {
  try {
    localStorage.setItem(MEMORY_MODE_KEY, mode);
  } catch {
    // storage unavailable: the choice holds for this visit
  }
}

export function loadMemorySeconds(): MemorySeconds {
  try {
    const saved = Number(localStorage.getItem(MEMORY_SECONDS_KEY));
    return MEMORY_SECONDS.find((seconds) => seconds === saved) ?? MEMORY_SECONDS[0];
  } catch {
    return MEMORY_SECONDS[0];
  }
}

export function saveMemorySeconds(seconds: MemorySeconds): void {
  try {
    localStorage.setItem(MEMORY_SECONDS_KEY, String(seconds));
  } catch {
    // storage unavailable: the choice holds for this visit
  }
}
