// Missed puzzles come back (spaced repetition): a puzzle missed in any mode joins the review queue and is due
// tomorrow; solved in review it comes back after 3 days, then after 7; solved then, it is learned and leaves the queue.
// Missed in review, it starts again from tomorrow. Saved in the browser and on the account (src/sync/data.ts).

import type { Puzzle } from '../types';

export const REVIEW_KEY = 'ctg_review_v1';
export const REVIEW_EVENT = 'ctg-review';
/** Days until the next review after box 0, 1, 2 (box 3 solved = learned). */
export const REVIEW_STEPS = [1, 3, 7] as const;
/** The queue keeps at most this many puzzles (the oldest additions go first). */
export const REVIEW_LIMIT = 300;

export interface ReviewItem {
  puzzle: Pick<Puzzle, 'puzzleId' | 'fen' | 'moves' | 'rating' | 'themes'>;
  /** 0, 1 or 2: how many reviews in a row it was solved. */
  box: number;
  /** The day it is due, YYYY-MM-DD (local). */
  due: string;
  /** When it last changed (ms), so the newer copy wins when two devices merge. */
  at: number;
}

export type ReviewQueue = Record<string, ReviewItem>;

/** A local day as YYYY-MM-DD, `plus` days after `now`. */
export function dayKey(now: Date, plus = 0): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + plus);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isItem(v: unknown): v is ReviewItem {
  if (!v || typeof v !== 'object') return false;
  const i = v as ReviewItem;
  const p = i.puzzle as ReviewItem['puzzle'] | undefined;
  return (
    !!p &&
    typeof p.puzzleId === 'string' &&
    typeof p.fen === 'string' &&
    Array.isArray(p.moves) &&
    p.moves.every((m) => typeof m === 'string') &&
    p.moves.length >= 2 &&
    typeof i.box === 'number' &&
    i.box >= 0 &&
    i.box <= REVIEW_STEPS.length &&
    typeof i.due === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(i.due) &&
    typeof i.at === 'number'
  );
}

export function parseReview(value: unknown): ReviewQueue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: ReviewQueue = {};
  for (const [id, item] of Object.entries(value as Record<string, unknown>)) {
    if (isItem(item) && item.puzzle.puzzleId === id) {
      out[id] = {
        puzzle: {
          puzzleId: item.puzzle.puzzleId,
          fen: item.puzzle.fen,
          moves: item.puzzle.moves,
          rating: typeof item.puzzle.rating === 'number' ? item.puzzle.rating : 0,
          themes: Array.isArray(item.puzzle.themes) ? item.puzzle.themes.filter((t) => typeof t === 'string') : [],
        },
        box: Math.floor(item.box),
        due: item.due,
        at: item.at,
      };
    }
  }
  return out;
}

function capped(queue: ReviewQueue): ReviewQueue {
  const ids = Object.keys(queue);
  if (ids.length <= REVIEW_LIMIT) return queue;
  const keep = ids.sort((a, b) => queue[b].at - queue[a].at).slice(0, REVIEW_LIMIT);
  return Object.fromEntries(keep.map((id) => [id, queue[id]]));
}

/** A puzzle was missed (anywhere): it is due tomorrow, from the first step. */
export function addMistake(queue: ReviewQueue, puzzle: ReviewItem['puzzle'], now: Date): ReviewQueue {
  const item: ReviewItem = {
    puzzle: { puzzleId: puzzle.puzzleId, fen: puzzle.fen, moves: [...puzzle.moves], rating: puzzle.rating, themes: [...puzzle.themes] },
    box: 0,
    due: dayKey(now, REVIEW_STEPS[0]),
    at: now.getTime(),
  };
  return capped({ ...queue, [puzzle.puzzleId]: item });
}

/** The due day of a learned puzzle: never. */
export const LEARNED_DUE = '9999-12-31';

export function isLearned(item: ReviewItem): boolean {
  return item.box >= REVIEW_STEPS.length;
}

/** The puzzles still to learn (learned ones stay only as markers for syncing). */
export function activeCount(queue: ReviewQueue): number {
  return Object.values(queue).filter((i) => !isLearned(i)).length;
}

/** The result of one review: solved moves it a step on (or out, when learned); missed starts it again. */
export function reviewResult(queue: ReviewQueue, puzzleId: string, solved: boolean, now: Date): ReviewQueue {
  const item = queue[puzzleId];
  if (!item) return queue;
  const out = { ...queue };
  if (!solved) {
    out[puzzleId] = { ...item, box: 0, due: dayKey(now, REVIEW_STEPS[0]), at: now.getTime() };
    return out;
  }
  const box = item.box + 1;
  if (box >= REVIEW_STEPS.length) {
    // Learned. Kept as a marker rather than deleted: a synced copy from the account (or another device) still has the
    // puzzle as due, and putting the two together would bring it back (the count went down, then up again).
    out[puzzleId] = { ...item, box: REVIEW_STEPS.length, due: LEARNED_DUE, at: now.getTime() };
    return out;
  }
  out[puzzleId] = { ...item, box, due: dayKey(now, REVIEW_STEPS[box]), at: now.getTime() };
  return out;
}

/** The puzzles due today or earlier, the longest-waiting first. */
export function dueItems(queue: ReviewQueue, now: Date): ReviewItem[] {
  const today = dayKey(now);
  return Object.values(queue)
    .filter((i) => !isLearned(i) && i.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due) || a.at - b.at);
}

/** The first day after today with something due, or null. */
export function nextDue(queue: ReviewQueue, now: Date): string | null {
  const today = dayKey(now);
  const later = Object.values(queue).filter((i) => !isLearned(i)).map((i) => i.due).filter((d) => d > today).sort();
  return later[0] ?? null;
}

/**
 * Two copies put together: every puzzle of either, and for one in both the copy changed last (a review done on
 * another device). The same whether combining or reconciling, and merging twice changes nothing.
 */
export function mergeReview(a: unknown, b: unknown): ReviewQueue {
  const x = parseReview(a);
  const y = parseReview(b);
  const out: ReviewQueue = { ...x };
  for (const [id, item] of Object.entries(y)) {
    if (!out[id] || item.at > out[id].at) out[id] = item;
  }
  return capped(out);
}

export function loadReview(): ReviewQueue {
  try {
    return parseReview(JSON.parse(localStorage.getItem(REVIEW_KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function saveReview(queue: ReviewQueue): void {
  try {
    localStorage.setItem(REVIEW_KEY, JSON.stringify(queue));
    window.dispatchEvent(new Event(REVIEW_EVENT));
  } catch {
    // Storage full or blocked: the review queue is a nice-to-have.
  }
}

/** A puzzle missed in a training mode joins the review queue. */
export function recordMistake(puzzle: ReviewItem['puzzle'] | null | undefined): void {
  if (!puzzle || !puzzle.puzzleId || !puzzle.fen || !Array.isArray(puzzle.moves) || puzzle.moves.length < 2) return;
  saveReview(addMistake(loadReview(), puzzle, new Date()));
}
