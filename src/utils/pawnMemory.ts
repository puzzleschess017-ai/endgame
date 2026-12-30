// Pawn Memory (/pawn-memory): pawns stand on the board for a moment, then they are gone, and the player taps every square they stood
// on. Level 1 has one pawn, every level has one more, and level 64 is the whole board. A wrong square costs a life and the level is
// played again with other squares; the third one ends the run. Rules, the time to look and the best level saved here (no React).
import { FILES, RANKS } from './coordinates.ts';

export const MEMORY_LEVELS = 64;
export const MEMORY_LIVES = 3;
/** XP for every level cleared: the first ones are easy, and a run from level 60 must not be worth more than puzzles. */
export const MEMORY_XP = 3;
export const MEMORY_BEST_KEY = 'ctg_pawn_memory_best_v1';

const SQUARES: readonly string[] = RANKS.flatMap((rank) => FILES.map((file) => `${file}${rank}`));

/** How long the pawns can be seen: a bit more than a second for one pawn, 0.3 s more for every next one, never over ten. */
export function lookMs(level: number): number {
  return Math.min(10_000, 1000 + 300 * level);
}

/** `level` different squares anywhere on the board. */
export function pickPawns(level: number, random: () => number = Math.random): Set<string> {
  const rest = [...SQUARES];
  const picked = new Set<string>();
  while (picked.size < Math.min(level, rest.length + picked.size)) picked.add(rest.splice(Math.floor(random() * rest.length), 1)[0]);
  return picked;
}

/** Where a run may start: level 1, and every tenth level that has been cleared before. */
export function startLevels(best: number): number[] {
  const levels = [1];
  for (let level = 10; level <= Math.min(best, MEMORY_LEVELS - 1); level += 10) levels.push(level);
  return levels;
}

export function loadMemoryBest(): number {
  try {
    const value = Number(localStorage.getItem(MEMORY_BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.min(MEMORY_LEVELS, Math.floor(value)) : 0;
  } catch {
    return 0;
  }
}

/** Saves the highest level cleared, if it is higher than before. */
export function saveMemoryBest(level: number): { best: number; isNewBest: boolean } {
  const before = loadMemoryBest();
  if (level <= before) return { best: before, isNewBest: false };
  try {
    localStorage.setItem(MEMORY_BEST_KEY, String(level));
  } catch {
    // storage unavailable: the run still counts for this visit
  }
  return { best: level, isNewBest: true };
}
