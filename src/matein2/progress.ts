// Which "mate in 2" problems were solved (synced with the account, src/sync/data.ts kind "mate2"). "shown": the solution was opened first, so a solve does not count.
import { ACCESS, type Tier } from '../utils/access.ts';
import { puzzleDay } from '../utils/daily.ts';

export const MATE2_STORAGE_KEY = 'ctg_mate2_v1';

/** How many puzzles there are (positions.ts is too big to load for its length; a test compares the two). */
export const MATE2_COUNT = 2142;

/** What a visitor has played. A puzzle counts from its first move, right or wrong, or once its solution is shown. */
export interface Played {
  /** On any day (of an account without the missed ones: only what is solved or shown is marked). */
  ever: ReadonlySet<string>;
  /** The new ones of today (see MateToday). */
  today: ReadonlySet<string>;
}

/**
 * True when the puzzle is not open to the visitor. A guest may play one puzzle, whichever it is; then every one is closed, that one
 * too, and asks for an account. An account may play a few new ones a day, whichever they are (src/utils/access.ts): what it has
 * played stays open, and so does every puzzle of a YouTube Short (`short` in positions.ts).
 */
export function isLocked(tier: Tier, { setup, short }: { setup: string; short?: string }, { ever, today }: Played): boolean {
  const { most, per } = ACCESS[tier].mate2;
  if (per === 'ever') return ever.size >= most;
  return !short && today.size >= most && !today.has(setup) && !ever.has(setup);
}

/** The new puzzles a free account has played today, kept on the account, so the number is the same on every device. */
export const MATE2_TODAY_KEY = 'ctg_mate2_today_v1';

export interface MateToday {
  /** "2026-12-29": the day of the daily puzzle, so both start again at the same moment (midnight UTC). */
  day: string;
  /** The puzzles, in order of the text, so that the same ones always make the same save. */
  played: string[];
}

export function parseToday(value: unknown): MateToday | null {
  if (!value || typeof value !== 'object') return null;
  const { day, played } = value as Partial<MateToday>;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(played)) return null;
  return { day, played: [...new Set(played.filter((setup): setup is string => typeof setup === 'string'))].sort() };
}

/**
 * Two copies put together: what either has of the same day, or the later day. A day that has not come yet, from a device whose clock is
 * wrong, would never be over: it does not count.
 */
export function mergeToday(a: unknown, b: unknown, now: Date = new Date()): MateToday | null {
  const tomorrow = puzzleDay(new Date(now.getTime() + 86_400_000));
  const [x, y] = [a, b].map(parseToday).map((copy) => (copy && copy.day <= tomorrow ? copy : null));
  if (!x || !y) return x ?? y;
  if (x.day !== y.day) return x.day > y.day ? x : y;
  return parseToday({ day: x.day, played: [...x.played, ...y.played] });
}

/** The puzzles played on this day: none when the save is of another one. */
export function playedOn(day: string, today: MateToday | null): ReadonlySet<string> {
  return new Set(today?.day === day ? today.played : []);
}

/** The save with one more puzzle played on this day. */
export function withPlayed(today: MateToday | null, day: string, setup: string): MateToday {
  return { day, played: [...new Set([...playedOn(day, today), setup])].sort() };
}

export function loadToday(): MateToday | null {
  try {
    return parseToday(JSON.parse(localStorage.getItem(MATE2_TODAY_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

export function saveToday(today: MateToday): void {
  try {
    localStorage.setItem(MATE2_TODAY_KEY, JSON.stringify(today));
  } catch {
    // storage blocked: the day counts until the page is closed
  }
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

/** The next puzzle after `index` that has no mark yet, from the first one again after the last. When all have one, simply the next. */
export function nextIndex(index: number, setups: readonly string[], progress: MateProgress): number {
  for (let step = 1; step < setups.length; step++) {
    const at = (index + step) % setups.length;
    if (!progress[setups[at]]) return at;
  }
  return (index + 1) % setups.length;
}

/** The puzzle an address asks for ("?p=12"), as an index in a list of `count`; the first unsolved one without it. */
export function startIndex(search: string, setups: readonly string[], progress: MateProgress): number {
  const asked = Number(new URLSearchParams(search).get('p'));
  if (Number.isInteger(asked) && asked >= 1 && asked <= setups.length) return asked - 1;
  const open = setups.findIndex((setup) => !progress[setup]);
  return open === -1 ? 0 : open;
}
