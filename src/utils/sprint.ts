// Pure helpers for Puzzle Sprint (no React): as many puzzles as possible against the clock (3 or 5 minutes). The
// puzzles start easy and get harder one by one; the third mistake ends the run early. The best score of each length is
// saved (and synced to the account, see src/sync/data.ts).

export const SPRINT_DURATIONS = [3, 5] as const;
export type SprintMinutes = (typeof SPRINT_DURATIONS)[number];

/** The run ends with this mistake, even with time left. */
export const SPRINT_STRIKES = 3;

/** Starts easy (about 600) and gets about 30 rating points harder with every puzzle. */
export const SPRINT_LADDER = { start: 600, step: 30, batchSize: 30 } as const;

export const SPRINT_BEST_STORAGE_KEY = 'ctg_sprint_best_v1';

export function isSprintMinutes(value: unknown): value is SprintMinutes {
  return SPRINT_DURATIONS.some((m) => m === value);
}

/** Mistakes left after `wrong` of them (never below 0). */
export function sprintStrikesLeft(wrong: number): number {
  return Math.max(0, SPRINT_STRIKES - Math.max(0, Math.floor(wrong)));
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
