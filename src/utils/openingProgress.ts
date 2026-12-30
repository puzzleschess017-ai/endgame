// The spaced-repetition progress of the opening trainer (src/utils/openingTrainer.ts): for every line, its box and
// the day it comes back. Pure code without chess.js, so the sync (src/sync/data.ts) can merge it.
// Played without a mistake, a line comes back after 1, 3, 7, 14 and 30 days; with a mistake it starts again from tomorrow.

import { dayKey } from './mistakeReview.ts';

export const OPENING_PROGRESS_KEY = 'ctg_opening_trainer_v1';
export const OPENING_PROGRESS_EVENT = 'ctg-opening-trainer';
/** Days until the next review after box 0..4; after box 4 the line is learned (it still comes back after 60 days). */
export const OPENING_STEPS = [1, 3, 7, 14, 30] as const;
export const LEARNED_AFTER_DAYS = 60;
/** A new line learned, and a review on its day without a mistake. */
export const OPENING_LEARN_XP = 20;
export const OPENING_REVIEW_XP = 10;

export interface LineProgress {
  /** 0..5: reviews in a row without a mistake (5 = learned). */
  box: number;
  due: string;
  /** When it last changed (ms): the newer copy wins when two devices merge. */
  at: number;
}

export type OpeningProgress = Record<string, LineProgress>;

function isProgress(v: unknown): v is LineProgress {
  if (!v || typeof v !== 'object') return false;
  const p = v as LineProgress;
  return (
    typeof p.box === 'number' &&
    p.box >= 0 &&
    p.box <= OPENING_STEPS.length &&
    typeof p.due === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.due) &&
    typeof p.at === 'number'
  );
}

export function parseOpeningProgress(value: unknown): OpeningProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: OpeningProgress = {};
  for (const [id, item] of Object.entries(value as Record<string, unknown>)) {
    if (id.includes(':') && isProgress(item)) out[id] = { box: Math.floor(item.box), due: item.due, at: item.at };
  }
  return out;
}

/** Two copies put together: for each line the newer one wins. */
export function mergeOpeningProgress(a: unknown, b: unknown): OpeningProgress {
  const x = parseOpeningProgress(a);
  const y = parseOpeningProgress(b);
  const out: OpeningProgress = { ...x };
  for (const [id, item] of Object.entries(y)) if (!out[id] || item.at > out[id].at) out[id] = item;
  return out;
}

/** The progress after playing a line: without a mistake one box up, with one back to box 0 (due tomorrow). */
export function afterPlaying(progress: OpeningProgress, lineId: string, clean: boolean, now: Date): OpeningProgress {
  const prev = progress[lineId];
  const box = clean ? Math.min(OPENING_STEPS.length, (prev ? prev.box : -1) + 1) : 0;
  const days = box >= OPENING_STEPS.length ? LEARNED_AFTER_DAYS : OPENING_STEPS[box];
  return { ...progress, [lineId]: { box, due: dayKey(now, days), at: now.getTime() } };
}

export type LineState = 'new' | 'due' | 'later' | 'learned';

export function lineState(progress: OpeningProgress, lineId: string, now: Date): LineState {
  const p = progress[lineId];
  if (!p) return 'new';
  if (p.due <= dayKey(now)) return 'due';
  return p.box >= OPENING_STEPS.length ? 'learned' : 'later';
}

export function loadOpeningProgress(): OpeningProgress {
  try {
    return parseOpeningProgress(JSON.parse(localStorage.getItem(OPENING_PROGRESS_KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function saveOpeningProgress(progress: OpeningProgress): void {
  try {
    localStorage.setItem(OPENING_PROGRESS_KEY, JSON.stringify(progress));
    window.dispatchEvent(new Event(OPENING_PROGRESS_EVENT));
  } catch {
    // storage full or blocked
  }
}
