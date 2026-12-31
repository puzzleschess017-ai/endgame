// The visitor's puzzle rating (Glicko-1, the system Lichess's puzzle ratings come from), beside the XP: XP only grows, the
// rating says how strong somebody is now. Only Rated Puzzles and the daily puzzle count, every
// puzzle once, on the first try: the ids of rated puzzles are kept, so a puzzle seen again does not change it a second time. The other modes do not
// count: Streak and Survival start far below a strong player, Sprint is a race with the clock, and in Woodpecker the player
// chooses how hard the puzzles are.
// Synced with the account (src/sync/data.ts, kind "rating").
import { dayKey } from './activity.ts';
import { announceProgress } from './xp.ts';

export const RATING_STORAGE_KEY = 'ctg_puzzle_rating_v1';
/**
 * Lower and surer than Glicko's own 1500 and 350, so that one wrong move does not take hundreds of points from somebody new. In
 * Rated Puzzles the rating is within about 100 points of the player after 20 to 30 puzzles, a very strong player needs 50.
 */
export const RATING_START = 1200;
export const RATING_START_RD = 250;
/** One puzzle never moves the rating more than this. */
export const RATING_MAX_STEP = 100;
/** The deviation never gets smaller than this, so the rating keeps following the player's form. */
export const RATING_MIN_RD = 60;
/** Above this deviation the rating is provisional (shown with a "?"), as on Lichess. */
export const RATING_PROVISIONAL_RD = 110;
export const RATING_IDS_KEPT = 3000;
/**
 * A puzzle more than this far from the player's rating does not count (as on Lichess, where puzzles are picked near
 * the player's rating): a daily puzzle far too easy or too hard says little about the player.
 */
export const RATING_WINDOW = 600;
export const RATING_DAYS_KEPT = 400;

export interface RatingState {
  rating: number;
  rd: number;
  /** Puzzles rated. */
  games: number;
  /** Highest rating reached while not provisional. */
  peak: number;
  /** The rating at the end of each day ("2026-12-08": 1534), for the chart. */
  days: Record<string, number>;
  /** Puzzles already rated, newest last. */
  ids: string[];
}

export interface RatedPuzzle {
  puzzleId: string;
  rating: number;
  ratingDeviation?: number;
}

export interface RatingChange {
  before: number;
  after: number;
  delta: number;
  provisional: boolean;
}

export function emptyRating(): RatingState {
  return { rating: RATING_START, rd: RATING_START_RD, games: 0, peak: 0, days: {}, ids: [] };
}

const Q = Math.LN10 / 400;
const g = (rd: number) => 1 / Math.sqrt(1 + (3 * Q * Q * rd * rd) / (Math.PI * Math.PI));

export function isProvisional(state: Pick<RatingState, 'rd'>): boolean {
  return state.rd > RATING_PROVISIONAL_RD;
}

/** The rating as shown: "1534", or "1500?" while it is still provisional. */
export function formatRating(state: Pick<RatingState, 'rating' | 'rd'>): string {
  return `${Math.round(state.rating)}${isProvisional(state) ? '?' : ''}`;
}

/** One Glicko-1 update against a puzzle (the puzzle is the opponent; solving it is a win). */
export function glicko(rating: number, rd: number, opponent: number, opponentRd: number, solved: boolean): { rating: number; rd: number } {
  const gj = g(opponentRd);
  const expected = 1 / (1 + Math.pow(10, (-gj * (rating - opponent)) / 400));
  const d2 = 1 / (Q * Q * gj * gj * expected * (1 - expected));
  const denominator = 1 / (rd * rd) + 1 / d2;
  const next = rating + (Q / denominator) * gj * ((solved ? 1 : 0) - expected);
  const nextRd = Math.max(RATING_MIN_RD, Math.sqrt(1 / denominator));
  return { rating: next, rd: nextRd };
}

/** The state after one puzzle, or null when the puzzle was rated before (or has no rating). */
export function applyResult(state: RatingState, puzzle: RatedPuzzle, solved: boolean, now: number = Date.now()): RatingState | null {
  if (!puzzle.puzzleId || !Number.isFinite(puzzle.rating) || puzzle.rating <= 0) return null;
  if (state.ids.includes(puzzle.puzzleId)) return null;
  const ids = [...state.ids, puzzle.puzzleId].slice(-RATING_IDS_KEPT);
  // Too easy or too hard to tell anything: remembered as seen.
  if (Math.abs(puzzle.rating - state.rating) > RATING_WINDOW) return { ...state, ids };
  const opponentRd = Math.min(350, Math.max(50, puzzle.ratingDeviation ?? 80));
  const next = glicko(state.rating, state.rd, puzzle.rating, opponentRd, solved);
  const moved = Math.max(-RATING_MAX_STEP, Math.min(RATING_MAX_STEP, next.rating - state.rating));
  const rating = Math.round((state.rating + moved) * 10) / 10;
  const rd = Math.round(next.rd * 10) / 10;
  const provisional = rd > RATING_PROVISIONAL_RD;
  const days = { ...state.days, [dayKey(now)]: Math.round(rating) };
  const keptDays = Object.keys(days).sort().slice(-RATING_DAYS_KEPT);
  return {
    rating,
    rd,
    games: state.games + 1,
    peak: provisional ? state.peak : Math.max(state.peak, Math.round(rating)),
    days: Object.fromEntries(keptDays.map((d) => [d, days[d]])),
    ids,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** A stored value, checked: anything malformed becomes the starting rating. */
export function parseRating(value: unknown): RatingState {
  if (!isObject(value)) return emptyRating();
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const rating = num(value.rating, RATING_START);
  const rd = num(value.rd, RATING_START_RD);
  const days: Record<string, number> = {};
  if (isObject(value.days)) {
    for (const [day, r] of Object.entries(value.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && typeof r === 'number' && Number.isFinite(r)) days[day] = Math.round(r);
    }
  }
  const ids = Array.isArray(value.ids) ? value.ids.filter((id): id is string => typeof id === 'string').slice(-RATING_IDS_KEPT) : [];
  return {
    rating: rating > 0 && rating < 4000 ? rating : RATING_START,
    rd: Math.min(RATING_START_RD, Math.max(RATING_MIN_RD, rd)),
    games: Math.max(0, Math.floor(num(value.games, 0))),
    peak: Math.max(0, Math.round(num(value.peak, 0))),
    days,
    ids,
  };
}

/**
 * Two copies of the rating (two devices, or the guest's and the account's): the one with more rated puzzles is the
 * current one; the puzzles rated on either side are kept, so none of them is rated again.
 */
export function mergeRating(a: unknown, b: unknown): RatingState {
  const x = parseRating(a);
  const y = parseRating(b);
  // The last comparison only decides between two copies that are otherwise equal, so either order gives the same result.
  const later = y.games - x.games || y.rating - x.rating || (JSON.stringify(y) > JSON.stringify(x) ? 1 : -1);
  const main = later > 0 ? y : x;
  const other = main === x ? y : x;
  const ids = [...new Set([...other.ids, ...main.ids])].slice(-RATING_IDS_KEPT);
  return { ...main, peak: Math.max(main.peak, other.peak), days: { ...other.days, ...main.days }, ids };
}

export function loadRating(): RatingState {
  try {
    const raw = localStorage.getItem(RATING_STORAGE_KEY);
    return parseRating(raw ? JSON.parse(raw) : null);
  } catch {
    return emptyRating();
  }
}

/** Rates one puzzle and saves the result. Null when it does not count (rated before). */
export function ratePuzzle(puzzle: RatedPuzzle, solved: boolean, now: number = Date.now()): RatingChange | null {
  const before = loadRating();
  const after = applyResult(before, puzzle, solved, now);
  if (!after) return null;
  try {
    localStorage.setItem(RATING_STORAGE_KEY, JSON.stringify(after));
  } catch {
    return null;
  }
  if (after.games === before.games) return null; // seen, but outside the window: the rating did not change
  announceProgress();
  return {
    before: Math.round(before.rating),
    after: Math.round(after.rating),
    delta: Math.round(after.rating) - Math.round(before.rating),
    provisional: isProvisional(after),
  };
}

/** The rating at the end of each of the last `count` days (carried over the days without puzzles), for the chart. */
export function ratingSeries(state: RatingState, count: number, now: number = Date.now()): Array<{ day: string; rating: number | null }> {
  const keys = Object.keys(state.days).sort();
  const out: Array<{ day: string; rating: number | null }> = [];
  const today = new Date(now);
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = dayKey(d.getTime());
    let last: number | null = null;
    for (const k of keys) {
      if (k <= key) last = state.days[k];
      else break;
    }
    out.push({ day: key, rating: last });
  }
  return out;
}
