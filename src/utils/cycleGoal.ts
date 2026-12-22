// The time to aim for in the next Woodpecker cycle. The method asks for about half the time of the cycle before;
// once that would mean less than 10 seconds a puzzle, the goal is to do no worse than that, or than last time if
// last time was already faster.
export const GOAL_FLOOR_MS = 10_000;

export function cycleGoalMs(results: { totalTimeMs: number }[], puzzles: number): number | null {
  const last = results[results.length - 1];
  if (!last || last.totalTimeMs <= 0 || puzzles <= 0) return null;
  return Math.max(Math.round(last.totalTimeMs / 2), Math.min(last.totalTimeMs, puzzles * GOAL_FLOOR_MS));
}
