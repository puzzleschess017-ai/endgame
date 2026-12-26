// Which "mate in 2" problems were solved (synced with the account, src/sync/data.ts kind "mate2"). "shown": the solution was opened first, so a solve does not count.
import { ACCESS, type Tier } from '../utils/access.ts';

export const MATE2_STORAGE_KEY = 'ctg_mate2_v1';

/** How many puzzles there are (positions.ts is too big to load for its length; a test compares the two). */
export const MATE2_COUNT = 1167;

/**
 * True when the puzzle at this place of the list is not open to the visitor: the first ones are (src/utils/access.ts),
 * and so is every puzzle of a YouTube Short (`short` in positions.ts).
 */
export function isLocked(index: number, tier: Tier, short?: string): boolean {
  return !short && index >= ACCESS[tier].mate2;
}

/** The XP of a problem solved without opening the solution. */
export const MATE2_XP = 60;

export type MateResult = 'solved' | 'shown';
export type MateProgress = Record<string, MateResult>;

export function parseMateProgress(raw: string | null): MateProgress {
  try {
    const data: unknown = JSON.parse(raw ?? '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).filter((entry): entry is [string, MateResult] => entry[1] === 'solved' || entry[1] === 'shown'),
    );
  } catch {
    return {};
  }
}

/** Two copies of the marks: a problem solved on either side is solved, one shown on either side is shown. */
export function mergeMateProgress(a: unknown, b: unknown): MateProgress {
  const read = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? parseMateProgress(JSON.stringify(v)) : {});
  const left = read(a);
  const right = read(b);
  const out: MateProgress = { ...left };
  for (const [setup, result] of Object.entries(right)) if (out[setup] !== 'solved') out[setup] = result;
  return out;
}

export function loadMateProgress(): MateProgress {
  try {
    return parseMateProgress(localStorage.getItem(MATE2_STORAGE_KEY));
  } catch {
    return {};
  }
}

/** Remembers a result; the first one stays (a problem solved without help stays solved when its solution is opened later). */
export function withMateResult(progress: MateProgress, setup: string, result: MateResult): MateProgress {
  return progress[setup] ? progress : { ...progress, [setup]: result };
}

export function saveMateProgress(progress: MateProgress): void {
  try {
    localStorage.setItem(MATE2_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // storage blocked: the marks last until the page is closed
  }
}

/** The puzzle an address asks for ("?p=12"), as an index in a list of `count`; the first unsolved one without it. */
export function startIndex(search: string, setups: readonly string[], progress: MateProgress): number {
  const asked = Number(new URLSearchParams(search).get('p'));
  if (Number.isInteger(asked) && asked >= 1 && asked <= setups.length) return asked - 1;
  const open = setups.findIndex((setup) => !progress[setup]);
  return open === -1 ? 0 : open;
}
