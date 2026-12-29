// Missed puzzles come back (spaced repetition): a puzzle missed in any mode joins the review queue and is due
// tomorrow; solved in review it comes back after 3 days, then after 7; solved then, it is learned and leaves the queue.
// Missed in review, it starts again from tomorrow. Saved in the browser and on the account (src/sync/data.ts).

import type { Puzzle } from '../types';
import { MOTIFS } from './motifs.ts';

export const REVIEW_KEY = 'ctg_review_v1';
export const REVIEW_EVENT = 'ctg-review';
/** Days until the next review after box 0, 1, 2 (box 3 solved = learned). */
export const REVIEW_STEPS = [1, 3, 7] as const;
/**
 * How much is kept (the least recently touched go first), so that it fits into the 200 kB an account has for each kind of
 * result (supabase/schema.sql). How many of the mistakes can be reviewed depends on the plan (ACCESS[tier].review).
 */
export const REVIEW_KEPT = 1200;
/** Characters: whatever the puzzles are like, never more than this is written down. */
const REVIEW_ROOM = 185_000;
/** Learned puzzles stay as markers (see reviewResult), but not for ever. */
const LEARNED_KEPT = 300;

export interface ReviewItem {
  puzzle: Pick<Puzzle, 'puzzleId' | 'fen' | 'moves' | 'rating' | 'themes' | 'alternatives'>;
  /** 0, 1 or 2: how many reviews in a row it was solved. */
  box: number;
  /** The day it is due, YYYY-MM-DD (UTC). */
  due: string;
  /** When it last changed (ms), so the newer copy wins when two devices merge. */
  at: number;
}

export type ReviewQueue = Record<string, ReviewItem>;

/** The day as YYYY-MM-DD, `plus` days after `now`: in UTC, so that the reviews come at the same moment as the new daily puzzle (puzzleDay). */
export function dayKey(now: Date, plus = 0): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + plus)).toISOString().slice(0, 10);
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

/** The only themes a review needs: those the statistics count (utils/motifStats.ts). */
const COUNTED = new Set<string>(MOTIFS.map((m) => m.value));

/** Other right last moves stand among the themes: a page that was open before they were kept hands them on. */
const OTHERS = 'or:';

/** One puzzle as a line of text: a third of the room it takes as an object. Of a learned one only the marker is kept. */
function toLine(item: ReviewItem): string {
  const p = item.puzzle;
  const themes = [...p.themes, ...(p.alternatives?.length ? [OTHERS + p.alternatives.join(',')] : [])];
  const parts = isLearned(item) ? [p.puzzleId, '', '', 0, ''] : [p.puzzleId, p.fen, p.moves.join(' '), p.rating, themes.join(' ')];
  return [...parts, item.box, item.due, item.at].join('|');
}

function fromLine(line: unknown): ReviewItem | null {
  if (typeof line !== 'string') return null;
  const parts = line.split('|');
  if (parts.length !== 8) return null;
  const [puzzleId, fen, moves, rating, words, box, due, at] = parts;
  const themes = words ? words.split(' ') : [];
  const others = themes.find((t) => t.startsWith(OTHERS));
  const item: ReviewItem = {
    puzzle: {
      puzzleId,
      fen,
      moves: moves ? moves.split(' ') : [],
      rating: Number(rating),
      themes: themes.filter((t) => t !== others),
      ...(others ? { alternatives: others.slice(OTHERS.length).split(',') } : {}),
    },
    box: Number(box),
    due,
    at: Number(at),
  };
  if (!puzzleId || !Number.isFinite(item.box) || !Number.isFinite(item.at)) return null;
  return isLearned(item) || isItem(item) ? item : null;
}

/** The queue as it is written down, in the browser and on the account: the mistakes, newest first, then the learned ones. */
export function storedReview(queue: ReviewQueue): string[] {
  const lines: string[] = [];
  let room = REVIEW_ROOM;
  for (const id of [...newestIds(queue, false), ...newestIds(queue, true)]) {
    const line = toLine(queue[id]);
    room -= line.length + 8; // the quotes and what the database adds to each line
    if (room < 0) break;
    lines.push(line);
  }
  return lines;
}

/** Reads the queue: the lines of storedReview, or the objects it was made of before 24 December 2026. */
export function parseReview(value: unknown): ReviewQueue {
  if (Array.isArray(value)) {
    const lines = value.map(fromLine).filter((item): item is ReviewItem => item !== null);
    return Object.fromEntries(lines.map((item) => [item.puzzle.puzzleId, item]));
  }
  if (!value || typeof value !== 'object') return {};
  const out: ReviewQueue = {};
  for (const [id, item] of Object.entries(value as Record<string, unknown>)) {
    if (isItem(item) && item.puzzle.puzzleId === id) {
      out[id] = {
        puzzle: {
          puzzleId: item.puzzle.puzzleId,
          fen: item.puzzle.fen,
          moves: item.puzzle.moves,
          rating: typeof item.puzzle.rating === 'number' ? item.puzzle.rating : 0,
          themes: Array.isArray(item.puzzle.themes) ? item.puzzle.themes.filter((t) => COUNTED.has(t)) : [],
          ...(Array.isArray(item.puzzle.alternatives) && item.puzzle.alternatives.length > 0 ? { alternatives: item.puzzle.alternatives } : {}),
        },
        box: Math.floor(item.box),
        due: item.due,
        at: item.at,
      };
    }
  }
  return out;
}

/** The last changed first; of two changed at the same moment always the same one. */
function newestIds(queue: ReviewQueue, learned: boolean): string[] {
  return Object.keys(queue)
    .filter((id) => isLearned(queue[id]) === learned)
    .sort((a, b) => queue[b].at - queue[a].at || (a < b ? -1 : 1));
}

function capped(queue: ReviewQueue): ReviewQueue {
  const open = newestIds(queue, false);
  const learned = newestIds(queue, true);
  if (open.length <= REVIEW_KEPT && learned.length <= LEARNED_KEPT) return queue;
  return Object.fromEntries([...open.slice(0, REVIEW_KEPT), ...learned.slice(0, LEARNED_KEPT)].map((id) => [id, queue[id]]));
}

/**
 * The mistakes a plan opens: the `limit` newest ones (Infinity: all). Nothing is deleted: when one is learned, the next
 * one takes its place, and with Premium all of them are there.
 */
export function openReview(queue: ReviewQueue, limit: number): ReviewQueue {
  const open = newestIds(queue, false);
  if (open.length <= limit) return queue;
  return Object.fromEntries(open.slice(0, limit).map((id) => [id, queue[id]]));
}

/** A puzzle was missed (anywhere): it is due tomorrow, from the first step. */
export function addMistake(queue: ReviewQueue, puzzle: ReviewItem['puzzle'], now: Date): ReviewQueue {
  const item: ReviewItem = {
    puzzle: {
      puzzleId: puzzle.puzzleId,
      fen: puzzle.fen,
      moves: [...puzzle.moves],
      rating: puzzle.rating,
      themes: puzzle.themes.filter((t) => COUNTED.has(t)),
      ...(puzzle.alternatives?.length ? { alternatives: [...puzzle.alternatives] } : {}),
    },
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
    localStorage.setItem(REVIEW_KEY, JSON.stringify(storedReview(queue)));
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
