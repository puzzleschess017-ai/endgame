// The training of the day on Home: a few puzzles, a mate in 2 and an endgame. Each is counted where it is solved, whatever way the player
// came there (utils/activity.ts, recordSolvedPuzzle), and kept on the account, so another device shows the same.
import { dayKey, shiftDay } from './day.ts';

export const TRAINING_KEY = 'ctg_training_v1';
export const TRAINING_DAYS_KEPT = 60;

export type TrainingStep = 'puzzles' | 'mate' | 'endgame';
export const TRAINING_STEPS: TrainingStep[] = ['puzzles', 'mate', 'endgame'];
/** How many of each make the training of a day. */
export const TRAINING_GOAL: Record<TrainingStep, number> = { puzzles: 5, mate: 1, endgame: 1 };

export type TrainingDay = Partial<Record<TrainingStep, number>>;
/** By the calendar day of the player, "2026-12-31". */
export type TrainingLog = Record<string, TrainingDay>;

export function parseTraining(value: unknown): TrainingLog {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const log: TrainingLog = {};
  for (const [day, saved] of Object.entries(value)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !saved || typeof saved !== 'object') continue;
    const counts: TrainingDay = {};
    for (const step of TRAINING_STEPS) {
      const n = (saved as Record<string, unknown>)[step];
      // No more than the goal is kept: only that it was reached matters.
      if (typeof n === 'number' && n >= 1) counts[step] = Math.min(Math.floor(n), TRAINING_GOAL[step]);
    }
    if (Object.keys(counts).length > 0) log[day] = counts;
  }
  const days = Object.keys(log).sort().slice(-TRAINING_DAYS_KEPT);
  return Object.fromEntries(days.map((day) => [day, log[day]]));
}

/** Two copies put together: of each day the larger number, so the same data twice changes nothing. */
export function mergeTraining(a: unknown, b: unknown): TrainingLog {
  const out = parseTraining(a);
  for (const [day, counts] of Object.entries(parseTraining(b))) {
    const both: TrainingDay = { ...out[day] };
    for (const step of TRAINING_STEPS) if ((counts[step] ?? 0) > (both[step] ?? 0)) both[step] = counts[step];
    out[day] = both;
  }
  return parseTraining(out);
}

export function withStep(log: TrainingLog, step: TrainingStep, count: number, day: string): TrainingLog {
  return parseTraining({ ...log, [day]: { ...log[day], [step]: (log[day]?.[step] ?? 0) + count } });
}

export const stepDone = (counts: TrainingDay | undefined, step: TrainingStep) => (counts?.[step] ?? 0) >= TRAINING_GOAL[step];
export const dayDone = (counts: TrainingDay | undefined) => TRAINING_STEPS.every((step) => stepDone(counts, step));

/** The days in a row the whole training was done, up to today, or to yesterday while today's is still open. */
export function trainingRow(log: TrainingLog, today: string): number {
  let day = dayDone(log[today]) ? today : shiftDay(today, -1);
  let row = 0;
  while (dayDone(log[day])) {
    row += 1;
    day = shiftDay(day, -1);
  }
  return row;
}

export function loadTraining(): TrainingLog {
  try {
    return parseTraining(JSON.parse(localStorage.getItem(TRAINING_KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function recordTraining(step: TrainingStep, count: number, now: number = Date.now()): void {
  try {
    const log = loadTraining();
    const day = dayKey(now);
    if (count < 1 || stepDone(log[day], step)) return;
    localStorage.setItem(TRAINING_KEY, JSON.stringify(withStep(log, step, count, day)));
  } catch {
    // storage blocked: the training goes on without the list
  }
}
