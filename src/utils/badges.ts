// Badges: goals reached across the site (puzzles solved, Woodpecker cycles, streaks, the daily puzzle, the rating…).
// They are worked out from the results that are already saved (and synced), so they need no storage of their own;
// only which badges were already announced is remembered on this device, for the "new badge" message.
import { dayStreaks, loadActivity, totalActivity, type ActivityLog } from './activity.ts';
import { dailyStreak, loadDailyStore, puzzleDay } from './daily.ts';
import { groupSets } from './progress.ts';
import { loadRating } from './rating.ts';
import { loadWoodpeckerHistory, type WoodpeckerCycleRecord } from './woodpeckerHistory.ts';

export type BadgeGroup = 'puzzles' | 'woodpecker' | 'streak' | 'daily' | 'rating' | 'training' | 'blindfold';

export interface BadgeStats {
  puzzles: number;
  /** Days with any training. */
  daysTrained: number;
  /** Most days in a row with any training. */
  trainingDaysInRow: number;
  woodpeckerCycles: number;
  /** Most cycles finished of one Woodpecker set. */
  woodpeckerSetCycles: number;
  /** A Woodpecker cycle of at least 10 puzzles without a mistake. */
  woodpeckerPerfect: boolean;
  streakBest: number;
  survivalBest: number;
  coordinatesBest: number;
  blindfoldBest: number;
  dailyStreakBest: number;
  dailySolved: number;
  /** Highest rating once it is no longer provisional (0 before). */
  ratingPeak: number;
}

export interface BadgeDef {
  id: string;
  group: BadgeGroup;
  name: string;
  description: string;
  target: number;
  value: (s: BadgeStats) => number;
}

export interface Badge extends BadgeDef {
  earned: boolean;
  /** How far: 0-1. */
  progress: number;
  current: number;
}

export const BADGES: BadgeDef[] = [
  { id: 'puzzles-1', group: 'puzzles', name: 'First Puzzle', description: 'Solve your first puzzle', target: 1, value: (s) => s.puzzles },
  { id: 'puzzles-100', group: 'puzzles', name: 'Century', description: 'Solve 100 puzzles', target: 100, value: (s) => s.puzzles },
  { id: 'puzzles-500', group: 'puzzles', name: 'Puzzle Hunter', description: 'Solve 500 puzzles', target: 500, value: (s) => s.puzzles },
  { id: 'puzzles-2000', group: 'puzzles', name: 'Tactics Machine', description: 'Solve 2000 puzzles', target: 2000, value: (s) => s.puzzles },

  { id: 'woodpecker-1', group: 'woodpecker', name: 'Woodpecker', description: 'Finish your first Woodpecker cycle', target: 1, value: (s) => s.woodpeckerCycles },
  { id: 'woodpecker-set-3', group: 'woodpecker', name: 'Getting Faster', description: 'Finish 3 cycles of one Woodpecker set', target: 3, value: (s) => s.woodpeckerSetCycles },
  { id: 'woodpecker-set-5', group: 'woodpecker', name: 'Pattern Master', description: 'Finish 5 cycles of one Woodpecker set', target: 5, value: (s) => s.woodpeckerSetCycles },
  { id: 'woodpecker-perfect', group: 'woodpecker', name: 'Flawless', description: 'A Woodpecker cycle of 10+ puzzles without a mistake', target: 1, value: (s) => (s.woodpeckerPerfect ? 1 : 0) },

  { id: 'streak-10', group: 'streak', name: 'On a Roll', description: 'Solve 10 puzzles in a row in Puzzle Streak', target: 10, value: (s) => s.streakBest },
  { id: 'streak-25', group: 'streak', name: 'Unstoppable', description: 'Solve 25 puzzles in a row in Puzzle Streak', target: 25, value: (s) => s.streakBest },
  { id: 'streak-50', group: 'streak', name: 'Streak Legend', description: 'Solve 50 puzzles in a row in Puzzle Streak', target: 50, value: (s) => s.streakBest },
  { id: 'survival-20', group: 'streak', name: 'Survivor', description: 'Solve 20 puzzles in one Survival run', target: 20, value: (s) => s.survivalBest },

  { id: 'daily-3', group: 'daily', name: 'Good Habit', description: 'Play the daily puzzle 3 days in a row', target: 3, value: (s) => s.dailyStreakBest },
  { id: 'daily-7', group: 'daily', name: 'One Week', description: 'Play the daily puzzle 7 days in a row', target: 7, value: (s) => s.dailyStreakBest },
  { id: 'daily-30', group: 'daily', name: 'One Month', description: 'Play the daily puzzle 30 days in a row', target: 30, value: (s) => s.dailyStreakBest },

  { id: 'rating-1500', group: 'rating', name: 'Rated', description: 'Reach a puzzle rating of 1500', target: 1500, value: (s) => s.ratingPeak },
  { id: 'rating-1800', group: 'rating', name: '1800 Club', description: 'Reach a puzzle rating of 1800', target: 1800, value: (s) => s.ratingPeak },
  { id: 'rating-2000', group: 'rating', name: '2000 Club', description: 'Reach a puzzle rating of 2000', target: 2000, value: (s) => s.ratingPeak },
  { id: 'rating-2200', group: 'rating', name: 'Tactics Master', description: 'Reach a puzzle rating of 2200', target: 2200, value: (s) => s.ratingPeak },

  { id: 'days-7', group: 'training', name: 'Seven Days', description: 'Train 7 days in a row', target: 7, value: (s) => s.trainingDaysInRow },
  { id: 'days-30', group: 'training', name: 'Dedicated', description: 'Train on 30 different days', target: 30, value: (s) => s.daysTrained },
  { id: 'coordinates-20', group: 'training', name: 'Board Vision', description: 'Find 20 squares in 30 seconds', target: 20, value: (s) => s.coordinatesBest },

  { id: 'blindfold-1', group: 'blindfold', name: 'Blindfolded', description: 'Solve your first blindfold puzzle', target: 1, value: (s) => s.blindfoldBest },
  { id: 'blindfold-10', group: 'blindfold', name: 'In Your Head', description: 'Solve all 10 puzzles of a blindfold round', target: 10, value: (s) => s.blindfoldBest },
];

export function evaluateBadges(stats: BadgeStats): Badge[] {
  return BADGES.map((def) => {
    const current = Math.max(0, def.value(stats));
    return { ...def, current, earned: current >= def.target, progress: Math.min(1, current / def.target) };
  });
}

function readNumber(key: string): number {
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function readMapMax(key: string, filter: (k: string) => boolean = () => true): number {
  try {
    const raw = localStorage.getItem(key);
    const data = raw ? (JSON.parse(raw) as unknown) : null;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return 0;
    let best = 0;
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (filter(k) && typeof v === 'number' && Number.isFinite(v)) best = Math.max(best, v);
    }
    return best;
  } catch {
    return 0;
  }
}

export function woodpeckerStats(history: WoodpeckerCycleRecord[]): Pick<BadgeStats, 'woodpeckerCycles' | 'woodpeckerSetCycles' | 'woodpeckerPerfect'> {
  const sets = groupSets(history);
  return {
    woodpeckerCycles: history.length,
    woodpeckerSetCycles: sets.reduce((m, s) => Math.max(m, s.cycles.length), 0),
    woodpeckerPerfect: history.some((r) => r.incorrect === 0 && r.correct >= 10),
  };
}

export function activityStats(log: ActivityLog, now: number = Date.now()): Pick<BadgeStats, 'puzzles' | 'daysTrained' | 'trainingDaysInRow'> {
  return {
    puzzles: totalActivity(log).puzzles,
    daysTrained: Object.values(log).filter((d) => d.sessions > 0).length,
    trainingDaysInRow: dayStreaks(log, now).best,
  };
}

/** Everything the badges look at, read from this browser's saved results. */
export function collectBadgeStats(now: number = Date.now()): BadgeStats {
  const rating = loadRating();
  return {
    ...activityStats(loadActivity(), now),
    ...woodpeckerStats(loadWoodpeckerHistory()),
    streakBest: readNumber('ctg_streak_best_v1'),
    survivalBest: readNumber('ctg_survival_best_v1'),
    // Only the 30-second runs: the badge says "in 30 seconds".
    coordinatesBest: readMapMax('ctg_coordinates_best_v1', (k) => k.endsWith('_30')),
    blindfoldBest: readMapMax('ctg_blindfold_best_v1'),
    dailyStreakBest: dailyStreak(loadDailyStore(), puzzleDay(new Date(now))).best,
    dailySolved: dailyStreak(loadDailyStore(), puzzleDay(new Date(now))).solved,
    ratingPeak: rating.peak,
  };
}

export const BADGES_SEEN_KEY = 'ctg_badges_seen_v1';

/** The badges announced on this device already, or null the first time (nothing to announce yet). */
export function loadSeenBadges(): Set<string> | null {
  try {
    const raw = localStorage.getItem(BADGES_SEEN_KEY);
    if (raw === null) return null;
    const list = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function saveSeenBadges(ids: Iterable<string>): void {
  try {
    localStorage.setItem(BADGES_SEEN_KEY, JSON.stringify([...new Set(ids)].sort()));
  } catch {
    // storage blocked: a badge may be announced again
  }
}

/**
 * The badges earned since the last look. The first time (nothing remembered), every badge already earned is taken
 * as seen, so somebody who trained before badges existed does not get a pile of messages at once.
 */
export function newlyEarned(badges: Badge[], seen: Set<string> | null): { fresh: Badge[]; seen: Set<string> } {
  const earned = badges.filter((b) => b.earned).map((b) => b.id);
  if (seen === null) return { fresh: [], seen: new Set(earned) };
  const fresh = badges.filter((b) => b.earned && !seen.has(b.id));
  return { fresh, seen: new Set([...seen, ...earned]) };
}
