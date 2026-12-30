// 8 Queens (/eight-queens): as many queens as the board has rows, so that none of them attacks another. From 4×4 up to the chessboard, and
// on every board there are several solutions to find: 92 on the big one. Rules and the solutions found (no React).
import { FILES } from './coordinates.ts';

export type QueensSize = 4 | 5 | 6 | 7 | 8;
export const QUEENS_SIZES: readonly QueensSize[] = [4, 5, 6, 7, 8];
/** All the solutions there are, turned and mirrored ones counted too (a test counts them). */
export const QUEENS_SOLUTIONS: Record<QueensSize, number> = { 4: 2, 5: 10, 6: 4, 7: 40, 8: 92 };
/** For a solution not found before. */
export const QUEENS_XP = 10;
/** The solutions found: "8:15863724" (the rank of the queen on every file) -> solved. */
export const QUEENS_KEY = 'ctg_queens_found_v1';

const at = (square: string): [number, number] => [FILES.indexOf(square[0] as (typeof FILES)[number]), Number(square[1]) - 1];

export function attacks(a: string, b: string): boolean {
  const [[f, r], [g, s]] = [at(a), at(b)];
  return a !== b && (f === g || r === s || Math.abs(f - g) === Math.abs(r - s));
}

/** The queens that attack another one. */
export function inConflict(queens: readonly string[]): Set<string> {
  return new Set(queens.filter((queen) => queens.some((other) => attacks(queen, other))));
}

export function isSolved(queens: readonly string[], size: number): boolean {
  return queens.length === size && inConflict(queens).size === 0;
}

export function solutionId(queens: readonly string[], size: number): string {
  return `${size}:${[...queens].sort().map((queen) => queen[1]).join('')}`;
}

export type QueensFound = Record<string, 'solved'>;

export function loadQueens(): QueensFound {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(QUEENS_KEY) ?? '{}');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter(([id, value]) => value === 'solved' && /^[4-8]:[1-8]{4,8}$/.test(id))) as QueensFound;
  } catch {
    return {};
  }
}

export function foundOn(size: number, found: QueensFound = loadQueens()): number {
  return Object.keys(found).filter((id) => id.startsWith(`${size}:`)).length;
}

/** Writes a solution down. False when it was there already. */
export function saveSolution(queens: readonly string[], size: number): boolean {
  const found = loadQueens();
  const id = solutionId(queens, size);
  if (found[id]) return false;
  try {
    localStorage.setItem(QUEENS_KEY, JSON.stringify({ ...found, [id]: 'solved' }));
  } catch {
    // storage unavailable: it counts for this visit
  }
  return true;
}
