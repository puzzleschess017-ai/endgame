// Unfinished runs (the Woodpecker set in progress, the Puzzle Streak run in progress) are kept on the device so a page
// reload or a closed tab does not lose them. They belong to whoever was using the device, not to the device: when an account
// signs out they are put aside with it, so the next person is not offered them, and they come back when it signs in here again.
// What a guest had in progress goes on in a new account; one that has results already does not get it (sync/engine.ts does all this).

/** The Woodpecker session in progress (STORAGE_KEY of utils/chessHelpers.ts) and the Streak run (utils/streak.ts). */
export const IN_PROGRESS_KEYS = ['endgame_woodpecker_session_v1', 'ctg_streak_run_v1'];

/** Whether two saved copies are of the same run: a Woodpecker set has an id, a Streak run the seed of its puzzles. */
export function sameRun(a: string, b: string): boolean {
  try {
    const [x, y] = [a, b].map((raw) => JSON.parse(raw) as { id?: unknown; seed?: unknown } | null);
    const name = (run: typeof x) => run?.id ?? run?.seed;
    return name(x) !== undefined && name(x) === name(y);
  } catch {
    return false;
  }
}

let closed = false;

/**
 * Signing out: the page of the run is still open behind the cover, and writes the run once more when it goes away. By then the run
 * is put aside with its account, and the copy left behind would be the next person's.
 */
export function closeRuns(): void {
  closed = true;
}

export function runsClosed(): boolean {
  return closed;
}
