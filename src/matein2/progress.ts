// Which "mate in 2" problems were solved in this browser. "shown": the solution was opened first, so a solve does not count.
export const MATE2_STORAGE_KEY = 'ctg_mate2_v1';

/** The puzzles a visitor may play without an account: the first ones of the list. The rest need a free account. */
export const FREE_PUZZLES = 10;

export function needsAccount(index: number, guest: boolean): boolean {
  return guest && index >= FREE_PUZZLES;
}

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
