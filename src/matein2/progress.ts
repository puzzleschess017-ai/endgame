// Which "mate in 2" problems were solved (synced with the account, src/sync/data.ts kind "mate2"). "shown": the solution was opened first, so a solve does not count.
import { ACCESS, type Tier } from '../utils/access.ts';

export const MATE2_STORAGE_KEY = 'ctg_mate2_v1';

/** How many puzzles there are (positions.ts is too big to load for its length; a test compares the two). */
export const MATE2_COUNT = 1167;

/**
 * True when the puzzle at this place of the list is not open to the visitor. A guest may open any puzzle; once as many are
 * `played` (solved, missed or shown) as a guest may play, every one is closed, those too, and asks for an account. An account
 * has the first ones of the list (src/utils/access.ts) and every puzzle of a YouTube Short (`short` in positions.ts).
 */
export function isLocked(tier: Tier, index: number, { short }: { short?: string }, played: number): boolean {
  const most = ACCESS[tier].mate2;
  return tier === 'guest' ? played >= most : !short && index >= most;
}

/** The puzzles a guest has missed. They count as played; in the list they have no mark, and an account does not get them. */
export const MATE2_MISSED_KEY = 'ctg_mate2_missed_v1';

export function parseMissed(raw: string | null): string[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(data) ? data.filter((setup): setup is string => typeof setup === 'string') : [];
  } catch {
    return [];
  }
}

export function loadMissed(): string[] {
  try {
    return parseMissed(localStorage.getItem(MATE2_MISSED_KEY));
  } catch {
    return [];
  }
}

export function saveMissed(missed: string[]): void {
  try {
    localStorage.setItem(MATE2_MISSED_KEY, JSON.stringify(missed));
  } catch {
    // storage blocked: the misses count until the page is closed
  }
}

/** The XP of a problem solved without opening the solution, and of one solved after the hint (the piece to move was marked). */
export const MATE2_XP = 60;
export const MATE2_HINT_XP = 30;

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
