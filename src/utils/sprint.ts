// Pure helpers for Puzzle Sprint (no React): as many puzzles as possible against the clock (3 or 5 minutes). The
// puzzles start easy and get harder one by one; a wrong move costs 10 seconds (no lives). The
// best score of each length is saved (and synced to the account, see src/sync/data.ts).

import { ratingAt, type Curve } from './curve.ts';

export const SPRINT_DURATIONS = [3, 5] as const;
export type SprintMinutes = (typeof SPRINT_DURATIONS)[number];

/** What a wrong move costs on the clock. */
export const SPRINT_PENALTY_MS = 10_000;

/** How hard a run is: the rating to aim at for these puzzles of it (Streak and Survival have their own curve, streak.ts). */
export const SPRINT_CURVE: Curve = [
  [1, 800],
  [40, 1600],
  [80, 2000],
  [120, 2200],
  [200, 2400],
];

/** A puzzle may be this much easier or harder than the curve says. */
export const SPRINT_SPREAD = 50;

/** The rating to aim at for puzzle number `n` of a run. */
export const sprintTarget = (n: number): number => ratingAt(SPRINT_CURVE, n);

/** The ladder of a run (src/utils/ladderFeed.ts): its rungs are the numbers of the puzzles. At `maxStart` the curve is over the hardest puzzles of the database. */
export const SPRINT_LADDER = { curve: 'sprint', start: 1, step: 1, maxStart: 520, batchSize: 30 } as const;

export const SPRINT_BEST_STORAGE_KEY = 'ctg_sprint_best_v1';

export function isSprintMinutes(value: unknown): value is SprintMinutes {
  return SPRINT_DURATIONS.some((m) => m === value);
}

/**
 * The combo: puzzles solved in a row without a mistake. Reaching a step gives time back (like Lichess's Puzzle Storm):
 * 3 in a row +3 s, 6 +5 s, 10 +7 s, 15 +10 s, then +10 s every 5 more. A wrong move resets it.
 */
const COMBO_STEPS: Array<{ at: number; bonusMs: number }> = [
  { at: 3, bonusMs: 3_000 },
  { at: 6, bonusMs: 5_000 },
  { at: 10, bonusMs: 7_000 },
  { at: 15, bonusMs: 10_000 },
];

/** The step after `combo`: how many in a row it needs and the time it gives. */
export function nextComboStep(combo: number): { at: number; bonusMs: number } {
  const step = COMBO_STEPS.find((s) => s.at > combo);
  if (step) return step;
  const last = COMBO_STEPS[COMBO_STEPS.length - 1].at;
  return { at: last + (Math.floor((combo - last) / 5) + 1) * 5, bonusMs: 10_000 };
}

/** The start of the stretch the combo bar is filling (the step before the next one). */
export function previousComboStep(combo: number): number {
  const next = nextComboStep(combo).at;
  const idx = COMBO_STEPS.findIndex((s) => s.at === next);
  if (idx === 0) return 0;
  if (idx > 0) return COMBO_STEPS[idx - 1].at;
  return next - 5;
}

/** The time given back when the combo reaches `combo` (0 if that is not a step). */
export function comboBonus(combo: number): number {
  const step = nextComboStep(combo - 1);
  return step.at === combo ? step.bonusMs : 0;
}

/** "2:59" for the clock (seconds rounded up, so it shows 0:00 only at the very end). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** The best score of each length: { "3": 18, "5": 25 }. */
export function loadSprintBests(): Partial<Record<SprintMinutes, number>> {
  try {
    const raw = JSON.parse(localStorage.getItem(SPRINT_BEST_STORAGE_KEY) ?? 'null') as Record<string, unknown> | null;
    const out: Partial<Record<SprintMinutes, number>> = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const m of SPRINT_DURATIONS) {
      const v = Number(raw[String(m)]);
      if (Number.isFinite(v) && v > 0) out[m] = Math.floor(v);
    }
    return out;
  } catch {
    return {};
  }
}

/** Saves `solved` if it beats the best of that length. A score of 0 never counts as a record. */
export function saveSprintBest(minutes: SprintMinutes, solved: number): { best: number; isNewBest: boolean } {
  const bests = loadSprintBests();
  const previous = bests[minutes] ?? 0;
  if (solved <= 0 || solved <= previous) return { best: previous, isNewBest: false };
  const next = { ...bests, [minutes]: Math.floor(solved) };
  try {
    localStorage.setItem(SPRINT_BEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: the run still counts for this visit
  }
  return { best: Math.floor(solved), isNewBest: true };
}

/** The share of right answers in a run, in percent (0 with no answers). */
export function runAccuracy(solved: number, wrong: number): number {
  const total = solved + wrong;
  return total === 0 ? 0 : Math.round((solved / total) * 100);
}
