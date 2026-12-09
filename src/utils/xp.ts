// XP and levels: every solved puzzle gives XP (more for a harder puzzle), nothing is ever taken away. The total XP
// gives the level. Synced with the account (src/sync/data.ts, kind "xp").
//
// Where XP comes from:
// - a puzzle solved in Puzzle Streak, Survival, Woodpecker or the daily puzzle: by its difficulty (xpForPuzzle);
// - the daily puzzle, the first time it is solved that day: a bonus (DAILY_BONUS_XP);
// - coordinates, blindfold and the other drills: a few XP for each right answer (recordActivity, src/utils/activity.ts).
import { dayKey } from './activity.ts';

export const XP_STORAGE_KEY = 'ctg_xp_v1';
export const XP_DAYS_KEPT = 400;
export const DAILY_BONUS_XP = 25;
/** XP for each right answer of the modes that are not puzzles. */
export const DRILL_XP: Record<string, number> = { coordinates: 1, blindfold: 10, drills: 3 };
/** A progress event: XP, the daily streak or a best changed (BadgeToaster and Home listen). */
export const PROGRESS_EVENT = 'ctg:progress';

export interface XpState {
  /** All XP ever earned. */
  total: number;
  /** XP earned each day ("2026-12-08": 120), the last 400 days, for "this week". */
  days: Record<string, number>;
}

/** XP for a solved puzzle: a tenth of its rating, from 5 (very easy) to 30 (very hard). */
export function xpForPuzzle(rating: number): number {
  if (!Number.isFinite(rating) || rating <= 0) return 10;
  return Math.min(30, Math.max(5, Math.round(rating / 100)));
}

/** XP from one level to the next: 250 for level 1 → 2, then 150 more for every level (about 25 puzzles, then more). */
export function xpToNext(level: number): number {
  return 150 * level + 100;
}

/** The total XP at which a level starts (level 1 at 0). */
export function xpAtLevel(level: number): number {
  // sum of xpToNext(1..level-1) = 150 * n(n+1)/2 + 100 * n, n = level - 1
  const n = level - 1;
  return 75 * n * (n + 1) + 100 * n;
}

/** The chess name of a range of levels. */
export const LEVEL_TITLES: Array<{ from: number; title: string }> = [
  { from: 1, title: 'Pawn' },
  { from: 5, title: 'Knight' },
  { from: 10, title: 'Bishop' },
  { from: 15, title: 'Rook' },
  { from: 25, title: 'Queen' },
  { from: 40, title: 'King' },
  { from: 60, title: 'Grandmaster' },
];

export function levelTitle(level: number): string {
  let title = LEVEL_TITLES[0].title;
  for (const t of LEVEL_TITLES) if (level >= t.from) title = t.title;
  return title;
}

export interface LevelInfo {
  level: number;
  title: string;
  /** XP earned inside this level. */
  into: number;
  /** XP this level takes in all. */
  needed: number;
  /** 0-1. */
  progress: number;
}

export function levelFor(total: number): LevelInfo {
  const xp = Math.max(0, Math.floor(total));
  let level = 1;
  while (xpAtLevel(level + 1) <= xp) level += 1;
  const into = xp - xpAtLevel(level);
  const needed = xpToNext(level);
  return { level, title: levelTitle(level), into, needed, progress: into / needed };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function parseXp(value: unknown): XpState {
  if (!isObject(value)) return { total: 0, days: {} };
  const days: Record<string, number> = {};
  if (isObject(value.days)) {
    for (const [day, xp] of Object.entries(value.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(day) && count(xp) > 0) days[day] = count(xp);
  }
  return { total: count(value.total), days };
}

function keepDays(days: Record<string, number>): Record<string, number> {
  const keys = Object.keys(days).sort().slice(-XP_DAYS_KEPT);
  return Object.fromEntries(keys.map((k) => [k, days[k]]));
}

/**
 * Two copies of the XP. "combine" (the guest's XP going to an account): added up. "reconcile" (two copies of the same
 * account): the larger of each, so putting the same data together twice changes nothing.
 */
export function mergeXp(a: unknown, b: unknown, mode: 'combine' | 'reconcile'): XpState {
  const x = parseXp(a);
  const y = parseXp(b);
  const days: Record<string, number> = {};
  for (const day of new Set([...Object.keys(x.days), ...Object.keys(y.days)])) {
    const l = x.days[day] ?? 0;
    const r = y.days[day] ?? 0;
    days[day] = mode === 'combine' ? l + r : Math.max(l, r);
  }
  return { total: mode === 'combine' ? x.total + y.total : Math.max(x.total, y.total), days: keepDays(days) };
}

/** Adds XP to a state (pure). */
export function withXp(state: XpState, amount: number, now: number = Date.now()): XpState {
  const gained = Math.max(0, Math.floor(amount));
  if (gained === 0) return state;
  const key = dayKey(now);
  return { total: state.total + gained, days: keepDays({ ...state.days, [key]: (state.days[key] ?? 0) + gained }) };
}

/** XP earned in the last `count` days, today included. */
export function xpInLastDays(state: XpState, days: number, now: number = Date.now()): number {
  const today = new Date(now);
  let sum = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i, 12);
    sum += state.days[dayKey(d.getTime())] ?? 0;
  }
  return sum;
}

/**
 * Somebody who trained before XP existed starts with XP for what they already solved (10 for each puzzle in the
 * activity log), not at level 1. Done once, when no XP is saved yet.
 */
export function startingXp(puzzlesSolved: number): XpState {
  return { total: Math.max(0, Math.floor(puzzlesSolved)) * 10, days: {} };
}

function readActivityPuzzles(): number {
  try {
    const raw = localStorage.getItem('ctg_activity_v1');
    const log = raw ? (JSON.parse(raw) as Record<string, { puzzles?: unknown }>) : {};
    return Object.values(log).reduce((sum, d) => sum + count(d?.puzzles), 0);
  } catch {
    return 0;
  }
}

export function loadXp(): XpState {
  try {
    const raw = localStorage.getItem(XP_STORAGE_KEY);
    if (raw === null) {
      const start = startingXp(readActivityPuzzles());
      localStorage.setItem(XP_STORAGE_KEY, JSON.stringify(start));
      return start;
    }
    return parseXp(JSON.parse(raw));
  } catch {
    return { total: 0, days: {} };
  }
}

export function announceProgress(): void {
  try {
    window.dispatchEvent(new Event(PROGRESS_EVENT));
  } catch {
    // not in a browser
  }
}

export interface XpGain {
  gained: number;
  before: number;
  after: number;
  levelBefore: number;
  levelAfter: number;
}

/** Adds XP and saves it. Null when nothing was added. */
export function addXp(amount: number, now: number = Date.now()): XpGain | null {
  const before = loadXp();
  const after = withXp(before, amount, now);
  if (after === before) return null;
  try {
    localStorage.setItem(XP_STORAGE_KEY, JSON.stringify(after));
  } catch {
    return null;
  }
  announceProgress();
  return {
    gained: after.total - before.total,
    before: before.total,
    after: after.total,
    levelBefore: levelFor(before.total).level,
    levelAfter: levelFor(after.total).level,
  };
}

/** Sent when a puzzle or an answer is solved, with the XP it gave: the board flashes and the XP flies to the level. */
export const SOLVED_EVENT = 'ctg:solved';

function announceSolved(gain: XpGain | null): XpGain | null {
  if (!gain) return gain;
  try {
    window.dispatchEvent(new CustomEvent(SOLVED_EVENT, { detail: { gained: gain.gained } }));
  } catch {
    // not in a browser
  }
  return gain;
}

/** XP for one right answer of blindfold or a drill, saved at once (so the XP of the session grows as you play). */
export function awardAnswer(mode: 'blindfold' | 'drills', now: number = Date.now()): XpGain | null {
  return announceSolved(addXp(DRILL_XP[mode], now));
}

/** XP for a solved puzzle, saved. */
export function awardPuzzle(puzzle: { rating: number }, now: number = Date.now()): XpGain | null {
  return announceSolved(addXp(xpForPuzzle(puzzle.rating), now));
}

export const LEVEL_SEEN_KEY = 'ctg_level_seen_v1';

/** The level last announced on this device (null the first time: nothing to announce yet). */
export function loadSeenLevel(): number | null {
  try {
    const raw = localStorage.getItem(LEVEL_SEEN_KEY);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) && n >= 1 ? Math.floor(n) : null;
  } catch {
    return null;
  }
}

export function saveSeenLevel(level: number): void {
  try {
    localStorage.setItem(LEVEL_SEEN_KEY, String(level));
  } catch {
    // storage blocked
  }
}
