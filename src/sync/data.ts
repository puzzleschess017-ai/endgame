// What is saved on the account, and how two copies of it are put together (pure code, no browser).
// Only results are synced: the daily activity, the finished Woodpecker cycles, the personal bests, the puzzles found in the
// player's own games, the solved "mate in 2" problems.
// Settings (board colours, sound, the last chosen options) stay on the device.
import { ACTIVITY_DAYS_KEPT, ACTIVITY_STORAGE_KEY } from '../utils/activity.ts';
import { WOODPECKER_HISTORY_LIMIT, WOODPECKER_HISTORY_STORAGE_KEY } from '../utils/woodpeckerHistory.ts';
import { DAILY_DAYS_KEPT, DAILY_STORAGE_KEY } from '../utils/daily.ts';
import { mergeRating, parseRating, RATING_STORAGE_KEY } from '../utils/rating.ts';
import { mergeXp, parseXp, XP_STORAGE_KEY } from '../utils/xp.ts';
import { LESSONS_READ_KEY, mergeRead, parseRead } from '../utils/lessonsRead.ts';
import { mergeTraining, parseTraining, TRAINING_KEY } from '../utils/dailyTraining.ts';
import { mergeMotifStats, MOTIF_STATS_KEY, parseMotifStats } from '../utils/motifStats.ts';
import { mergeReview, parseReview, REVIEW_KEY, storedReview } from '../utils/mistakeReview.ts';
import { mergeOpeningProgress, OPENING_PROGRESS_KEY, parseOpeningProgress } from '../utils/openingProgress.ts';
import { mergeOwnGames, OWN_GAMES_KEY, parseOwnGames, storedOwnGames } from '../utils/ownGames.ts';
import { MATE2_STORAGE_KEY, MATE2_TODAY_KEY, mergeMateProgress, mergeToday, parseToday } from '../matein2/progress.ts';
import { BLUNDER_BEST_KEY, BLUNDER_SEEN_KEY, BLUNDER_TODAY_KEY } from '../utils/spotBlunder.ts';
import { EVAL_BEST_KEY, EVAL_SEEN_KEY, EVAL_TODAY_KEY } from '../utils/chessEval.ts';
import { MEMORY_BOARDS } from '../utils/pawnMemory.ts';
import { TOUR_BOARDS } from '../utils/knightsTour.ts';
import { QUEENS_KEY } from '../utils/queens.ts';
import { CARDS_BEST_KEY } from '../utils/memoryCards.ts';
import { ENDGAME_STORAGE_KEY } from '../utils/endgameTrainer.ts';
import { mergeSavedSets, parseSavedSets, SAVED_SETS_KEY } from '../utils/savedSets.ts';

/** How the value of a key is merged. */
export type DataKind = 'activity' | 'history' | 'best-number' | 'best-map' | 'daily' | 'xp' | 'rating' | 'set' | 'motifs' | 'review' | 'openings' | 'games' | 'mate2' | 'mate2-today' | 'saved-sets' | 'training';

export const SYNCED: Array<{ key: string; kind: DataKind }> = [
  { key: ACTIVITY_STORAGE_KEY, kind: 'activity' },
  { key: WOODPECKER_HISTORY_STORAGE_KEY, kind: 'history' },
  { key: 'ctg_streak_best_v1', kind: 'best-number' },
  { key: 'ctg_survival_best_v1', kind: 'best-number' },
  { key: 'ctg_sprint_best_v1', kind: 'best-map' },
  { key: 'ctg_coordinates_best_v1', kind: 'best-map' },
  { key: 'ctg_coordinates_row_v1', kind: 'best-number' },
  { key: 'ctg_blindfold_best_v1', kind: 'best-map' },
  { key: 'ctg_blindfold_play_best_v1', kind: 'best-number' },
  { key: 'ctg_drills_best_v1', kind: 'best-map' },
  { key: DAILY_STORAGE_KEY, kind: 'daily' },
  { key: XP_STORAGE_KEY, kind: 'xp' },
  { key: RATING_STORAGE_KEY, kind: 'rating' },
  { key: LESSONS_READ_KEY, kind: 'set' },
  { key: MOTIF_STATS_KEY, kind: 'motifs' },
  { key: REVIEW_KEY, kind: 'review' },
  { key: OPENING_PROGRESS_KEY, kind: 'openings' },
  { key: OWN_GAMES_KEY, kind: 'games' },
  { key: MATE2_STORAGE_KEY, kind: 'mate2' },
  { key: MATE2_TODAY_KEY, kind: 'mate2-today' },
  // The Woodpecker sets put away to go on with later.
  { key: SAVED_SETS_KEY, kind: 'saved-sets' },
  // The endgames won or held in the Endgame Trainer: the same kind of list, name -> solved.
  { key: ENDGAME_STORAGE_KEY, kind: 'mate2' },
  // Chess Eval: the positions answered, those of today, and the best round.
  { key: EVAL_SEEN_KEY, kind: 'mate2' },
  { key: EVAL_TODAY_KEY, kind: 'mate2-today' },
  { key: EVAL_BEST_KEY, kind: 'best-number' },
  // Spot the Blunder: the same three.
  { key: BLUNDER_SEEN_KEY, kind: 'mate2' },
  { key: BLUNDER_TODAY_KEY, kind: 'mate2-today' },
  { key: BLUNDER_BEST_KEY, kind: 'best-number' },
  // Pawn Memory: the best level on each of its boards.
  ...MEMORY_BOARDS.map((board) => ({ key: board.bestKey, kind: 'best-number' as const })),
  // Knight's Tour the same; the solutions found in 8 Queens are a list like the solved problems; and the highest level of Memory Cards.
  ...TOUR_BOARDS.map((board) => ({ key: board.bestKey, kind: 'best-number' as const })),
  { key: QUEENS_KEY, kind: 'mate2' },
  { key: CARDS_BEST_KEY, kind: 'best-number' },
  // The training of the day on Home.
  { key: TRAINING_KEY, kind: 'training' },
];

export const SYNCED_KEYS = SYNCED.map((entry) => entry.key);

/**
 * "combine": two different sources (the results made as a guest, and the account's): totals are added up.
 * "reconcile": two copies of the same account's results: the larger number of each day wins, so putting
 * the same data together twice changes nothing.
 */
export type MergeMode = 'combine' | 'reconcile';

type Json = unknown;

function isObject(value: Json): value is Record<string, Json> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function count(value: Json): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

const ACTIVITY_FIELDS = ['sessions', 'ms', 'puzzles', 'correct', 'wrong'] as const;

function mergeActivity(a: Json, b: Json, mode: MergeMode): Json {
  const left = isObject(a) ? a : {};
  const right = isObject(b) ? b : {};
  const out: Record<string, Record<string, number>> = {};
  for (const day of new Set([...Object.keys(left), ...Object.keys(right)])) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const x = isObject(left[day]) ? (left[day] as Record<string, Json>) : {};
    const y = isObject(right[day]) ? (right[day] as Record<string, Json>) : {};
    const merged: Record<string, number> = {};
    for (const field of ACTIVITY_FIELDS) {
      merged[field] = mode === 'combine' ? count(x[field]) + count(y[field]) : Math.max(count(x[field]), count(y[field]));
    }
    out[day] = merged;
  }
  const days = Object.keys(out).sort();
  for (const old of days.slice(0, Math.max(0, days.length - ACTIVITY_DAYS_KEPT))) delete out[old];
  return out;
}

function mergeHistory(a: Json, b: Json): Json {
  const byKey = new Map<string, Record<string, Json>>();
  for (const list of [a, b]) {
    if (!Array.isArray(list)) continue;
    for (const record of list) {
      if (isObject(record) && typeof record.key === 'string' && !byKey.has(record.key)) byKey.set(record.key, record);
    }
  }
  const sorted = [...byKey.values()].sort(
    (x, y) => count(x.completedAt) - count(y.completedAt) || String(x.key).localeCompare(String(y.key)),
  );
  return sorted.slice(-WOODPECKER_HISTORY_LIMIT);
}

function mergeBestMap(a: Json, b: Json): Json {
  const left = isObject(a) ? a : {};
  const right = isObject(b) ? b : {};
  const out: Record<string, number> = {};
  for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
    const best = Math.max(count(left[key]), count(right[key]));
    if (best > 0) out[key] = best;
  }
  return out;
}

/** The daily puzzles played: a day solved on either side is solved. */
function mergeDaily(a: Json, b: Json): Json {
  const out: Record<string, string> = {};
  for (const side of [a, b]) {
    if (!isObject(side)) continue;
    for (const [day, result] of Object.entries(side)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || (result !== 'solved' && result !== 'failed')) continue;
      if (out[day] !== 'solved') out[day] = result;
    }
  }
  const days = Object.keys(out).sort().slice(-DAILY_DAYS_KEPT);
  return Object.fromEntries(days.map((d) => [d, out[d]]));
}

/** Merges two parsed values of the same kind. A missing value (null/undefined) is empty. */
export function mergeData(kind: DataKind, a: Json, b: Json, mode: MergeMode): Json {
  switch (kind) {
    case 'activity':
      return mergeActivity(a, b, mode);
    case 'history':
      return mergeHistory(a, b);
    case 'best-number':
      return Math.max(count(a), count(b));
    case 'best-map':
      return mergeBestMap(a, b);
    case 'daily':
      return mergeDaily(a, b);
    case 'xp':
      return mergeXp(a, b, mode);
    case 'rating':
      return mergeRating(a, b) as unknown as Json;
    case 'set':
      return mergeRead(a, b);
    case 'motifs':
      return mergeMotifStats(a, b, mode);
    case 'review':
      return storedReview(mergeReview(a, b));
    case 'openings':
      return mergeOpeningProgress(a, b) as unknown as Json;
    case 'games':
      return storedOwnGames(mergeOwnGames(a, b));
    case 'mate2':
      return mergeMateProgress(a, b);
    case 'mate2-today':
      return mergeToday(a, b) as unknown as Json;
    case 'saved-sets':
      return mergeSavedSets(a, b) as unknown as Json;
    case 'training':
      return mergeTraining(a, b) as unknown as Json;
  }
}

/** True when the value holds nothing (no results). */
export function isEmptyData(kind: DataKind, value: Json): boolean {
  switch (kind) {
    case 'activity':
    case 'best-map':
    case 'daily':
      return !isObject(value) || Object.keys(value).length === 0;
    case 'xp':
      return parseXp(value).total === 0;
    case 'rating':
      return parseRating(value).games === 0;
    case 'set':
      return parseRead(value).length === 0;
    case 'motifs':
      return Object.keys(parseMotifStats(value)).length === 0;
    case 'review':
      return Object.keys(parseReview(value)).length === 0;
    case 'openings':
      return Object.keys(parseOpeningProgress(value)).length === 0;
    case 'games':
      return parseOwnGames(value) === null;
    case 'mate2':
      return Object.keys(mergeMateProgress(value, null)).length === 0;
    case 'mate2-today':
      return (parseToday(value)?.played.length ?? 0) === 0;
    case 'saved-sets':
      return Object.keys(parseSavedSets(value)).length === 0;
    case 'training':
      return Object.keys(parseTraining(value)).length === 0;
    case 'history':
      return !Array.isArray(value) || value.length === 0;
    case 'best-number':
      return count(value) === 0;
  }
}

/**
 * What goes into localStorage for a value ("streak best" is a plain number, the rest is JSON). Keys are
 * sorted, so the same data always gives the same text, whatever order the server or the page had it in.
 */
export function serialize(value: Json): string {
  return JSON.stringify(value, (_key, v: Json) =>
    isObject(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v,
  );
}

/** Reads what localStorage holds for a key: null for nothing or for text that is not JSON. */
export function parse(raw: string | null): Json {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** A short fingerprint of a stored text, to tell whether it changed since the last sync. */
export function fingerprint(raw: string | null): string {
  if (raw === null) return '';
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) hash = ((hash << 5) + hash + raw.charCodeAt(i)) | 0;
  return `${raw.length}:${(hash >>> 0).toString(36)}`;
}
