// The daily puzzle: the same puzzle for everybody on the same day (UTC), a new one every day.
// A mate in 2 of medium rating, liked by Lichess players, so it is a nice one to share (the Instagram link opens it).
import type Database from 'better-sqlite3';

export interface DailyRow {
  puzzle_id: string;
  fen: string;
  moves: string;
  rating: number;
  rating_deviation?: number;
  popularity?: number;
  themes: string;
}

export const DAILY_RULES = { minRating: 1200, maxRating: 1800, minPopularity: 90, theme: 'mateIn2' } as const;

/** "2026-12-01" for a date, in UTC: everybody gets the same puzzle at the same moment. */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** A whole number from a day, spread so neighbouring days land far apart in the list (FNV-1a). */
export function dayHash(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const ids = new WeakMap<Database.Database, string[]>();

/** The ids of every puzzle that may be a daily puzzle, in a fixed order (built once per database). */
export function dailyPool(db: Database.Database): string[] {
  let list = ids.get(db);
  if (!list) {
    list = (
      db
        .prepare(
          `SELECT puzzle_id FROM puzzles
           WHERE rating >= ? AND rating <= ? AND popularity >= ? AND (' ' || themes || ' ') LIKE ?
           ORDER BY puzzle_id`,
        )
        .all(DAILY_RULES.minRating, DAILY_RULES.maxRating, DAILY_RULES.minPopularity, `% ${DAILY_RULES.theme} %`) as { puzzle_id: string }[]
    ).map((row) => row.puzzle_id);
    ids.set(db, list);
  }
  return list;
}

/** The puzzle of the given day, or undefined when the database has none that fit. */
export function pickDailyPuzzle(db: Database.Database, key: string): DailyRow | undefined {
  const pool = dailyPool(db);
  if (pool.length === 0) return undefined;
  const id = pool[dayHash(key) % pool.length];
  return db
    .prepare('SELECT puzzle_id, fen, moves, rating, rating_deviation, popularity, themes FROM puzzles WHERE puzzle_id = ?')
    .get(id) as DailyRow | undefined;
}

/** Seconds until the next UTC midnight: how long the answer may be cached. */
export function secondsUntilNextDay(now: Date): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(60, Math.floor((next - now.getTime()) / 1000));
}
