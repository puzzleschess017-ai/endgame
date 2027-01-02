// Whole games analyzed move by move in Board Analysis: how many a visitor may (src/utils/access.ts) and which ones it has had. Only
// games brought in (a link or a PGN) count; the board, the engine and moves played by hand are free for everybody. The engine runs in
// the browser, so this is kept and checked there only.
import { playedOn, parseMissed, parseToday, withPlayed, type MateToday } from '../matein2/progress.ts';
import { ACCESS, type Tier } from './access.ts';
import { puzzleDay } from './daily.ts';
import { readGameLink } from './gameLink.ts';

/** The games of today of a free account, on the account, so the number is the same on every device. */
export const REVIEWS_TODAY_KEY = 'ctg_reviews_today_v1';
/** The games a guest has had, in this browser only. */
export const REVIEWS_GUEST_KEY = 'ctg_reviews_guest_v1';

/** A game shorter than this (moves of both sides together) does not count. */
export const REVIEW_FROM = 8;

export interface ReviewGame {
  startFen: string;
  moves: Array<{ uci: string }>;
}

/** A short name for a game, the same whenever the same moves come in, so that opening it again costs nothing. */
export function reviewId({ startFen, moves }: ReviewGame): string {
  let hash = 2166136261;
  for (const char of `${startFen} ${moves.map((m) => m.uci).join(' ')}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return `${moves.length}-${hash.toString(36)}`;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked: the game is analyzed and not counted
  }
}

function loadReviewsToday(): MateToday | null {
  try {
    return parseToday(JSON.parse(read(REVIEWS_TODAY_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

/** The games that count for this visitor: those of today, or a guest's of any day. */
function had(tier: Tier, day: string): ReadonlySet<string> {
  return ACCESS[tier].reviews.per === 'day' ? playedOn(day, loadReviewsToday()) : tier === 'guest' ? new Set(parseMissed(read(REVIEWS_GUEST_KEY))) : new Set();
}

/** How many games are used and how many there are. */
export function reviewsUsed(tier: Tier, day = puzzleDay()): { used: number; most: number } {
  const { most } = ACCESS[tier].reviews;
  return { used: Math.min(most, had(tier, day).size), most };
}

/** Takes one of the visitor's games for this one. False when there is none left: then the game opens without the marks of its moves. */
export function takeReview(tier: Tier, game: ReviewGame, day = puzzleDay()): boolean {
  const { most, per } = ACCESS[tier].reviews;
  if (most === Infinity || game.moves.length < REVIEW_FROM) return true;
  const id = reviewId(game);
  const seen = had(tier, day);
  if (seen.has(id)) return true;
  if (seen.size >= most) return false;
  if (per === 'day') write(REVIEWS_TODAY_KEY, withPlayed(loadReviewsToday(), day, id));
  else write(REVIEWS_GUEST_KEY, [...seen, id]);
  return true;
}

// The link typed on Home, handed to Board Analysis through the tab's own storage and not through the address, so it is not in the
// history or in the statistics of the site (as in utils/gamesStart.ts).
const START_KEY = 'ctg_analysis_start';

export function leaveGameLink(text: string): void {
  try {
    sessionStorage.setItem(START_KEY, text);
  } catch {
    // storage blocked: the page opens with an empty form
  }
}

/** Reads it once: opening the page again later does not open the game again. */
export function takeGameLink(): string {
  try {
    const text = sessionStorage.getItem(START_KEY) ?? '';
    sessionStorage.removeItem(START_KEY);
    return readGameLink(text) ? text : '';
  } catch {
    return '';
  }
}
