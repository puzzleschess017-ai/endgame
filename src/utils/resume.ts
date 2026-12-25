// What Home offers to continue: a Woodpecker set or a Puzzle Streak that was left in the middle, and otherwise the
// badge that is closest to being earned. Read from what this browser saved.
import type { Badge } from './badges.ts';

export interface ResumeItem {
  mode: 'woodpecker' | 'streak';
  title: string;
  detail: string;
  /** 0-1. */
  progress: number;
  href: string;
}

interface SavedSession {
  status?: unknown;
  currentCycle?: unknown;
  currentPuzzleIndex?: unknown;
  puzzles?: unknown;
  config?: { totalCycles?: unknown };
  review?: unknown;
  resume?: SavedSession;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** A Woodpecker set in the middle (training, or between two cycles). Pure: takes the saved JSON. */
export function woodpeckerResume(raw: string | null): ResumeItem | null {
  if (!raw) return null;
  let session: SavedSession;
  try {
    session = JSON.parse(raw) as SavedSession;
  } catch {
    return null;
  }
  // A review run stands in for the set it came from.
  if (session.review && session.resume) session = session.resume;
  const status = session.status;
  if (status !== 'training' && status !== 'cycle_complete') return null;
  const total = Math.max(1, num(session.config?.totalCycles));
  const cycle = Math.max(1, num(session.currentCycle));
  const count = Array.isArray(session.puzzles) ? session.puzzles.length : 0;
  if (count === 0) return null;
  const index = Math.min(count, Math.max(0, num(session.currentPuzzleIndex)));
  const done = status === 'cycle_complete' ? cycle * count : (cycle - 1) * count + index;
  return {
    mode: 'woodpecker',
    title: 'Woodpecker Method',
    detail: status === 'cycle_complete' ? `Cycle ${cycle} of ${total} done · next: cycle ${cycle + 1}` : `Cycle ${cycle} of ${total} · puzzle ${index + 1} / ${count}`,
    progress: Math.min(1, done / (total * count)),
    href: '/woodpecker',
  };
}

/** A Puzzle Streak left running. */
export function streakResume(raw: string | null): ResumeItem | null {
  if (!raw) return null;
  try {
    const run = JSON.parse(raw) as { streak?: unknown; savedAt?: unknown };
    const streak = num(run.streak);
    return {
      mode: 'streak',
      title: 'Puzzle Streak',
      detail: streak === 1 ? 'Your streak of 1 is still going' : `Your streak of ${streak} is still going`,
      progress: 0,
      href: '/streak',
    };
  } catch {
    return null;
  }
}

export function findResume(): ResumeItem | null {
  try {
    return woodpeckerResume(localStorage.getItem('endgame_woodpecker_session_v1')) ?? streakResume(localStorage.getItem('ctg_streak_run_v1'));
  } catch {
    return null;
  }
}

/** Badges of days in a row that can't move any more today (the day is already counted). */
export interface DoneToday {
  /** Today's daily puzzle is played: the daily streak badges wait for tomorrow. */
  daily: boolean;
  /** Trained today: "Train 7 days in a row" waits for tomorrow. */
  trained: boolean;
}

function waitsForTomorrow(badge: Badge, today: DoneToday): boolean {
  return (today.daily && badge.group === 'daily') || (today.trained && badge.id === 'days-7');
}

/**
 * The badge to go for next: the one most of the way there (the smaller goal when two are as close), leaving out a
 * badge of days in a row whose day is already done: nothing more can be done for it today.
 */
export function nextBadge(badges: Badge[], today: DoneToday = { daily: false, trained: false }): Badge | null {
  const open = badges.filter((b) => !b.earned && !waitsForTomorrow(b, today));
  if (open.length === 0) return null;
  return open.reduce((best, b) => (b.progress > best.progress || (b.progress === best.progress && b.target < best.target) ? b : best));
}

/**
 * Every badge still to earn, for browsing on Home: the closest first (as nextBadge chooses), badges of days in a row
 * whose day is already done at the end.
 */
export function openBadges(badges: Badge[], today: DoneToday = { daily: false, trained: false }): Badge[] {
  const order = (a: Badge, b: Badge) => b.progress - a.progress || a.target - b.target;
  const open = badges.filter((b) => !b.earned);
  const now = open.filter((b) => !waitsForTomorrow(b, today)).sort(order);
  const later = open.filter((b) => waitsForTomorrow(b, today)).sort(order);
  return [...now, ...later];
}

/** Where a badge is earned. */
export function badgeHref(badge: Badge): string {
  if (badge.id.startsWith('coordinates')) return '/coordinates';
  if (badge.id.startsWith('survival')) return '/survival';
  switch (badge.group) {
    case 'woodpecker':
      return '/woodpecker';
    case 'daily':
      return '/daily';
    case 'blindfold':
      return '/blindfold/tactics';
    case 'streak':
      return '/streak';
    default:
      return '/woodpecker';
  }
}
