// "Ladder" of puzzles for Streak and Sprint: one puzzle per step of rating, easy first.
// Uses every puzzle in the database (not only endgames).
import type Database from 'better-sqlite3';

export interface LadderRow {
  puzzle_id: string;
  fen: string;
  moves: string;
  rating: number;
  rating_deviation?: number;
  popularity?: number;
  themes: string;
}

export interface LadderParams {
  start: number;
  step: number;
  count: number;
  /** With a seed the same request always gives the same puzzles (a challenge between friends, src/utils/challenge.ts). */
  seed?: number;
}

export const LADDER_LIMITS = {
  minStart: 0,
  maxStart: 3200,
  minStep: 5,
  maxStep: 100,
  maxCount: 60,
};

/** Longest solution (in plies, opponent's first move included) that Streak and Sprint will use. */
const MAX_MOVES_PER_PUZZLE = 8;
const MAX_RAND_KEY = 2147483647;

/** Target rating of every rung: start, start + step, start + 2 * step ... */
export function ladderTargets({ start, step, count }: LadderParams): number[] {
  return Array.from({ length: count }, (_, i) => start + i * step);
}

/** Returns null when the query string is not a valid ladder request. */
export function parseLadderParams(query: Record<string, unknown>): LadderParams | null {
  const start = Number(query.start ?? 500);
  const step = Number(query.step ?? 30);
  const count = Number(query.count ?? 30);
  const L = LADDER_LIMITS;
  if (!Number.isInteger(start) || start < L.minStart || start > L.maxStart) return null;
  if (!Number.isInteger(step) || step < L.minStep || step > L.maxStep) return null;
  if (!Number.isInteger(count) || count < 1 || count > L.maxCount) return null;
  if (query.seed === undefined) return { start, step, count };
  const seed = Number(query.seed);
  if (!Number.isInteger(seed) || seed < 1 || seed > MAX_RAND_KEY) return null;
  return { start, step, count, seed };
}

/**
 * Random numbers that depend only on the seed and the rung (mulberry32), not on the request: a run that is taken up again
 * asks for other batches, and still gets the same puzzles.
 */
function rungRandom(seed: number, target: number): () => number {
  let state = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(target + 1, 0x85ebca6b)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * One random puzzle close to `target`. The window starts at +/- half a step and doubles until a
 * puzzle is found (the extremes of the rating range have few puzzles).
 */
function pickNear(
  database: Database.Database,
  target: number,
  halfWindow: number,
  usedIds: Set<string>,
  random: () => number,
): LadderRow | null {
  const sql = `
    SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes
    FROM puzzles
    WHERE rating >= ? AND rating <= ?
      AND (length(moves) - length(replace(moves, ' ', '')) + 1) <= ${MAX_MOVES_PER_PUZZLE}
      AND rand_key >= ?
    ORDER BY rand_key ASC
    LIMIT 8
  `;
  const sqlWrap = sql.replace('rand_key >= ?', 'rand_key < ?');
  for (let window = Math.max(5, halfWindow); window <= 400; window *= 2) {
    const pivot = 1 + Math.floor(random() * (MAX_RAND_KEY - 1));
    const lo = target - window;
    const hi = target + window;
    const rows = [
      ...(database.prepare(sql).all(lo, hi, pivot) as LadderRow[]),
      ...(database.prepare(sqlWrap).all(lo, hi, pivot) as LadderRow[]),
    ];
    const fresh = rows.filter((r) => !usedIds.has(r.puzzle_id));
    if (fresh.length > 0) return fresh[Math.floor(random() * fresh.length)];
  }
  return null;
}

export function pickLadderPuzzles(database: Database.Database, params: LadderParams): LadderRow[] {
  const used = new Set<string>();
  const out: LadderRow[] = [];
  for (const target of ladderTargets(params)) {
    const row = pickNear(database, target, Math.ceil(params.step / 2), used, params.seed ? rungRandom(params.seed, target) : Math.random);
    if (!row) continue;
    used.add(row.puzzle_id);
    out.push(row);
  }
  // Each rung is picked inside a window, so neighbours can swap; keep the ladder strictly easy -> hard.
  return out.sort((a, b) => a.rating - b.rating);
}
