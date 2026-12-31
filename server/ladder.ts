// "Ladder" of puzzles for Streak, Survival and Sprint: one puzzle per rung, easy first.
// Uses every puzzle in the database (not only endgames).
import type Database from 'better-sqlite3';
import type { LadderCurve } from '../src/utils/ladderFeed.ts';
import { SPRINT_LADDER, SPRINT_SPREAD, sprintTarget } from '../src/utils/sprint.ts';
import { isMotif, motifPattern, type Motif } from '../src/utils/motifs.ts';
import { STREAK_LADDER, STREAK_SPREAD, streakTarget } from '../src/utils/streak.ts';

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
  /** With a curve the rungs are the numbers of the puzzles in a run, and the curve gives the ratings. Without one they are the ratings. */
  curve?: LadderCurve;
  start: number;
  step: number;
  count: number;
  /** With a seed the same request always gives the same puzzles (a challenge between friends, src/utils/challenge.ts). */
  seed?: number;
  /** Only puzzles with this tactical motif (Rated Puzzles). Not together with a curve or a seed. */
  motif?: Motif;
}

const LADDER_LIMITS = { minStart: 0, maxStart: 3200, minStep: 5, maxStep: 100 };
/** `streak` is the curve of Streak and Survival. */
const CURVES: Record<LadderCurve, { target: (n: number) => number; spread: number; maxStart: number }> = {
  streak: { target: streakTarget, spread: STREAK_SPREAD, maxStart: STREAK_LADDER.maxStart },
  sprint: { target: sprintTarget, spread: SPRINT_SPREAD, maxStart: SPRINT_LADDER.maxStart },
};
const isCurve = (value: unknown): value is LadderCurve => typeof value === 'string' && Object.hasOwn(CURVES, value);
const MAX_COUNT = 60;

/** Longest solution (in plies, opponent's first move included) that a ladder will use. */
const MAX_MOVES_PER_PUZZLE = 8;
const MAX_RAND_KEY = 2147483647;
/** How many puzzles are taken from a random place, to choose one of them. */
const NEAR = 8;
/** From this many puzzles on, a window of ratings counts as full (`puzzlesFrom`). */
const MANY = 500;

/** Target rating of every rung: start, start + step, start + 2 * step ... */
export function ladderTargets({ curve, start, step, count }: LadderParams): number[] {
  const rungs = Array.from({ length: count }, (_, i) => start + i * step);
  return curve ? rungs.map(CURVES[curve].target) : rungs;
}

/** Returns null when the query string is not a valid ladder request. */
export function parseLadderParams(query: Record<string, unknown>): LadderParams | null {
  const { curve } = query;
  if (curve !== undefined && !isCurve(curve)) return null;
  const L = curve ? { minStart: 1, maxStart: CURVES[curve].maxStart, minStep: 1, maxStep: 1 } : LADDER_LIMITS;
  const start = Number(query.start ?? (curve ? L.minStart : 500));
  const step = Number(query.step ?? (curve ? L.minStep : 30));
  const count = Number(query.count ?? 30);
  if (!Number.isInteger(start) || start < L.minStart || start > L.maxStart) return null;
  if (!Number.isInteger(step) || step < L.minStep || step > L.maxStep) return null;
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) return null;
  const params: LadderParams = { ...(curve ? { curve } : {}), start, step, count };
  if (query.motif !== undefined) {
    if (!isMotif(query.motif) || curve || query.seed !== undefined) return null;
    return { ...params, motif: query.motif };
  }
  if (query.seed === undefined) return params;
  const seed = Number(query.seed);
  if (!Number.isInteger(seed) || seed < 1 || seed > MAX_RAND_KEY) return null;
  return { ...params, seed };
}

/** Random numbers that depend only on the seed and the rung (mulberry32), so every batch of a run always has the same puzzles. */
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

/** Some puzzles between two ratings, from a random place on (`pivot`) in the order of the random keys. */
function puzzlesFrom(database: Database.Database, lo: number, hi: number, pivot: number): LadderRow[] {
  const { found } = database
    .prepare('SELECT count(*) AS found FROM (SELECT 1 FROM puzzles WHERE rating >= ? AND rating <= ? LIMIT ?)')
    .get(lo, hi, MANY) as { found: number };
  // Among many, SQLite is quickest along the random keys: it stops at the first ones that fit. `+rating` keeps it from reading
  // and sorting everything between the two ratings, which is right only where there is little.
  const rating = found < MANY ? 'rating' : '+rating';
  const query = (side: '>=' | '<') =>
    database.prepare(`
      SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes
      FROM puzzles
      WHERE ${rating} >= ? AND ${rating} <= ?
        AND (length(moves) - length(replace(moves, ' ', '')) + 1) <= ${MAX_MOVES_PER_PUZZLE}
        AND rand_key ${side} ?
      ORDER BY rand_key ASC
      LIMIT ${NEAR}
    `).all(lo, hi, pivot) as LadderRow[];
  const rows = query('>=');
  // From the beginning only where the end was reached: these are the same few puzzles every time.
  return rows.length < NEAR ? [...rows, ...query('<')] : rows;
}

/**
 * One random puzzle close to `target`. The window starts at +/- `halfWindow` and doubles until a
 * puzzle is found (the extremes of the rating range have few puzzles).
 */
function pickNear(
  database: Database.Database,
  target: number,
  halfWindow: number,
  usedIds: Set<string>,
  random: () => number,
): LadderRow | null {
  for (let window = Math.max(5, halfWindow); window <= 400; window *= 2) {
    const pivot = 1 + Math.floor(random() * (MAX_RAND_KEY - 1));
    const fresh = puzzlesFrom(database, target - window, target + window, pivot).filter((r) => !usedIds.has(r.puzzle_id));
    if (fresh.length > 0) return fresh[Math.floor(random() * fresh.length)];
  }
  return null;
}

/** How far from its rung a puzzle with a motif may be, where there are few of them. */
const MOTIF_REACH = 400;

/**
 * The ladder of one motif. A motif has too few puzzles for the way of `pickNear` (it would read the whole table for each rung), so
 * all of them between the ratings are listed once, and every rung takes a random one of those near it.
 */
function pickOfMotif(database: Database.Database, params: LadderParams, motif: Motif): LadderRow[] {
  const targets = ladderTargets(params);
  const list = database.prepare(`
    SELECT puzzle_id, rating FROM puzzles
    WHERE rating >= ? AND rating <= ? AND (' ' || themes || ' ') LIKE ?
      AND (length(moves) - length(replace(moves, ' ', '')) + 1) <= ${MAX_MOVES_PER_PUZZLE}
  `);
  const between = (reach: number) =>
    list.all(targets[0] - reach, targets[targets.length - 1] + reach, motifPattern(motif)) as Array<Pick<LadderRow, 'puzzle_id' | 'rating'>>;
  let left = between(params.step);
  if (left.length < params.count) left = between(MOTIF_REACH);
  const full = database.prepare('SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes FROM puzzles WHERE puzzle_id = ?');
  const out: LadderRow[] = [];
  for (const target of targets) {
    for (let window = Math.max(5, Math.ceil(params.step / 2)); window <= MOTIF_REACH * 2; window *= 2) {
      const near = left.filter((r) => Math.abs(r.rating - target) <= window);
      if (near.length === 0) continue;
      const { puzzle_id } = near[Math.floor(Math.random() * near.length)];
      left = left.filter((r) => r.puzzle_id !== puzzle_id);
      out.push(full.get(puzzle_id) as LadderRow);
      break;
    }
  }
  return out.sort((a, b) => a.rating - b.rating);
}

export function pickLadderPuzzles(database: Database.Database, params: LadderParams): LadderRow[] {
  if (params.motif) return pickOfMotif(database, params, params.motif);
  const used = new Set<string>();
  const out: LadderRow[] = [];
  const halfWindow = params.curve ? CURVES[params.curve].spread : Math.ceil(params.step / 2);
  for (const target of ladderTargets(params)) {
    const row = pickNear(database, target, halfWindow, used, params.seed ? rungRandom(params.seed, target) : Math.random);
    if (!row) continue;
    used.add(row.puzzle_id);
    out.push(row);
  }
  // Each rung is picked inside a window, so neighbours can swap; keep the ladder strictly easy -> hard.
  return out.sort((a, b) => a.rating - b.rating);
}
