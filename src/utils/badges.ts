// Badges: goals reached across the site (puzzles solved, Woodpecker cycles, streaks, the daily puzzle, the level…).
// They are worked out from the results that are already saved (and synced), so they need no storage of their own;
// only which badges were already announced is remembered on this device, for the "new badge" message.
import { dayStreaks, loadActivity, totalActivity, type ActivityLog } from './activity.ts';
import { dailyStreak, loadDailyStore, puzzleDay } from './daily.ts';
import { groupSets } from './progress.ts';
import { levelFor, loadXp } from './xp.ts';
import { parseMateProgress } from '../matein2/progress.ts';
import { ENDGAME_LIST, ENDGAME_STORAGE_KEY } from './endgameTrainer.ts';
import { OPENING_LINES_COUNT } from './pricing.ts';
import { loadOpeningProgress, OPENING_STEPS, type OpeningProgress } from './openingProgress.ts';
import { COORDINATES_ROW_KEY } from './coordinates.ts';
import { loadWoodpeckerHistory, type WoodpeckerCycleRecord } from './woodpeckerHistory.ts';

export type BadgeGroup = 'puzzles' | 'woodpecker' | 'streak' | 'daily' | 'level' | 'training' | 'blindfold' | 'endgames' | 'openings';

/** The order and the titles of the groups on the badges page. */
export const BADGE_GROUPS: Array<{ group: BadgeGroup; title: string }> = [
  { group: 'puzzles', title: 'Puzzles' },
  { group: 'woodpecker', title: 'Woodpecker Method' },
  { group: 'endgames', title: 'Endgames' },
  { group: 'openings', title: 'Openings' },
  { group: 'streak', title: 'Streak and Survival' },
  { group: 'daily', title: 'Daily puzzle' },
  { group: 'training', title: 'Training' },
  { group: 'blindfold', title: 'Blindfold' },
  { group: 'level', title: 'Levels' },
];

/** Earned first, then the rest; each part from the easiest to the hardest. */
export function sortBadges(badges: Badge[]): Badge[] {
  return [...badges].sort((a, b) => Number(b.earned) - Number(a.earned) || a.target - b.target);
}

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
  /** The most puzzles of one Woodpecker cycle solved without a mistake (0 when no cycle was flawless). */
  woodpeckerPerfectBest: number;
  streakBest: number;
  survivalBest: number;
  coordinatesBest: number;
  /** The most squares found in a row without a miss in Coordinate Training (with or without the clock). */
  coordinatesRowBest: number;
  blindfoldBest: number;
  /** Best blindfold round with mate in 2 / mate in 3 puzzles. */
  blindfoldMate2Best: number;
  blindfoldMate3Best: number;
  dailyStreakBest: number;
  dailySolved: number;
  /** Endgames of the Endgame Trainer solved, and how many of them are basic checkmates. */
  endgames: number;
  endgameMates: number;
  /** Lines of the Opening Trainer learned, the openings they are from, and the lines that went through every review. */
  openingLines: number;
  openings: number;
  openingLinesKept: number;
  /** The level reached (from the XP). */
  level: number;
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
  { id: 'puzzles-50', group: 'puzzles', name: 'Warming Up', description: 'Solve 50 puzzles', target: 50, value: (s) => s.puzzles },
  { id: 'puzzles-100', group: 'puzzles', name: 'Century', description: 'Solve 100 puzzles', target: 100, value: (s) => s.puzzles },
  { id: 'puzzles-500', group: 'puzzles', name: 'Puzzle Hunter', description: 'Solve 500 puzzles', target: 500, value: (s) => s.puzzles },
  { id: 'puzzles-1000', group: 'puzzles', name: 'Thousand Club', description: 'Solve 1000 puzzles', target: 1000, value: (s) => s.puzzles },
  { id: 'puzzles-2000', group: 'puzzles', name: 'Tactics Machine', description: 'Solve 2000 puzzles', target: 2000, value: (s) => s.puzzles },
  { id: 'puzzles-5000', group: 'puzzles', name: 'Tactics Legend', description: 'Solve 5000 puzzles', target: 5000, value: (s) => s.puzzles },

  { id: 'woodpecker-1', group: 'woodpecker', name: 'Woodpecker', description: 'Finish your first Woodpecker cycle', target: 1, value: (s) => s.woodpeckerCycles },
  { id: 'woodpecker-set-3', group: 'woodpecker', name: 'Getting Faster', description: 'Finish 3 cycles of one Woodpecker set', target: 3, value: (s) => s.woodpeckerSetCycles },
  { id: 'woodpecker-set-5', group: 'woodpecker', name: 'Pattern Master', description: 'Finish 5 cycles of one Woodpecker set', target: 5, value: (s) => s.woodpeckerSetCycles },
  { id: 'woodpecker-set-7', group: 'woodpecker', name: 'Full Method', description: 'Finish 7 cycles of one Woodpecker set', target: 7, value: (s) => s.woodpeckerSetCycles },
  { id: 'woodpecker-10', group: 'woodpecker', name: 'Regular', description: 'Finish 10 Woodpecker cycles in all', target: 10, value: (s) => s.woodpeckerCycles },
  { id: 'woodpecker-25', group: 'woodpecker', name: 'Veteran', description: 'Finish 25 Woodpecker cycles in all', target: 25, value: (s) => s.woodpeckerCycles },
  { id: 'woodpecker-perfect', group: 'woodpecker', name: 'Flawless', description: 'A Woodpecker cycle of 10+ puzzles without a mistake', target: 1, value: (s) => (s.woodpeckerPerfect ? 1 : 0) },

  { id: 'streak-5', group: 'streak', name: 'Warm Streak', description: 'Solve 5 puzzles in a row in Puzzle Streak', target: 5, value: (s) => s.streakBest },
  { id: 'streak-10', group: 'streak', name: 'On a Roll', description: 'Solve 10 puzzles in a row in Puzzle Streak', target: 10, value: (s) => s.streakBest },
  { id: 'streak-25', group: 'streak', name: 'Unstoppable', description: 'Solve 25 puzzles in a row in Puzzle Streak', target: 25, value: (s) => s.streakBest },
  { id: 'streak-50', group: 'streak', name: 'Streak Legend', description: 'Solve 50 puzzles in a row in Puzzle Streak', target: 50, value: (s) => s.streakBest },
  { id: 'streak-100', group: 'streak', name: 'Immortal', description: 'Solve 100 puzzles in a row in Puzzle Streak', target: 100, value: (s) => s.streakBest },
  { id: 'survival-5', group: 'streak', name: 'Survival Rookie', description: 'Solve 5 puzzles in one Survival run', target: 5, value: (s) => s.survivalBest },
  { id: 'survival-10', group: 'streak', name: 'Still Standing', description: 'Solve 10 puzzles in one Survival run', target: 10, value: (s) => s.survivalBest },
  { id: 'survival-20', group: 'streak', name: 'Survivor', description: 'Solve 20 puzzles in one Survival run', target: 20, value: (s) => s.survivalBest },
  { id: 'survival-30', group: 'streak', name: 'Hard to Kill', description: 'Solve 30 puzzles in one Survival run', target: 30, value: (s) => s.survivalBest },
  { id: 'survival-40', group: 'streak', name: 'Last One Standing', description: 'Solve 40 puzzles in one Survival run', target: 40, value: (s) => s.survivalBest },
  { id: 'survival-60', group: 'streak', name: 'Indestructible', description: 'Solve 60 puzzles in one Survival run', target: 60, value: (s) => s.survivalBest },

  { id: 'daily-3', group: 'daily', name: 'Good Habit', description: 'Play the daily puzzle 3 days in a row', target: 3, value: (s) => s.dailyStreakBest },
  { id: 'daily-7', group: 'daily', name: 'One Week', description: 'Play the daily puzzle 7 days in a row', target: 7, value: (s) => s.dailyStreakBest },
  { id: 'daily-14', group: 'daily', name: 'Two Weeks', description: 'Play the daily puzzle 14 days in a row', target: 14, value: (s) => s.dailyStreakBest },
  { id: 'daily-30', group: 'daily', name: 'One Month', description: 'Play the daily puzzle 30 days in a row', target: 30, value: (s) => s.dailyStreakBest },
  { id: 'daily-100', group: 'daily', name: 'Daily Devotee', description: 'Play the daily puzzle 100 days in a row', target: 100, value: (s) => s.dailyStreakBest },
  { id: 'daily-solved-50', group: 'daily', name: 'Daily Solver', description: 'Solve 50 daily puzzles', target: 50, value: (s) => s.dailySolved },

  { id: 'level-2', group: 'level', name: 'Pawn Promoted', description: 'Reach level 2', target: 2, value: (s) => s.level },
  { id: 'level-5', group: 'level', name: 'Knight', description: 'Reach level 5', target: 5, value: (s) => s.level },
  { id: 'level-10', group: 'level', name: 'Bishop', description: 'Reach level 10', target: 10, value: (s) => s.level },
  { id: 'level-15', group: 'level', name: 'Rook', description: 'Reach level 15', target: 15, value: (s) => s.level },
  { id: 'level-25', group: 'level', name: 'Queen', description: 'Reach level 25', target: 25, value: (s) => s.level },
  { id: 'level-40', group: 'level', name: 'King', description: 'Reach level 40', target: 40, value: (s) => s.level },

  { id: 'days-3', group: 'training', name: 'Three in a Row', description: 'Train 3 days in a row', target: 3, value: (s) => s.trainingDaysInRow },
  { id: 'days-7', group: 'training', name: 'Seven Days', description: 'Train 7 days in a row', target: 7, value: (s) => s.trainingDaysInRow },
  { id: 'days-14', group: 'training', name: 'Two Weeks Strong', description: 'Train 14 days in a row', target: 14, value: (s) => s.trainingDaysInRow },
  { id: 'days-30', group: 'training', name: 'Dedicated', description: 'Train on 30 different days', target: 30, value: (s) => s.daysTrained },
  { id: 'days-100', group: 'training', name: 'Centurion', description: 'Train on 100 different days', target: 100, value: (s) => s.daysTrained },
  { id: 'coordinates-10', group: 'training', name: 'Square Finder', description: 'Find 10 squares in 30 seconds', target: 10, value: (s) => s.coordinatesBest },
  { id: 'coordinates-20', group: 'training', name: 'Board Vision', description: 'Find 20 squares in 30 seconds', target: 20, value: (s) => s.coordinatesBest },
  { id: 'coordinates-row-30', group: 'training', name: 'Coordinate Pro', description: 'Find 30 squares in a row without a mistake', target: 30, value: (s) => s.coordinatesRowBest },

  { id: 'blindfold-1', group: 'blindfold', name: 'Blindfolded', description: 'Solve your first blindfold puzzle', target: 1, value: (s) => s.blindfoldBest },
  { id: 'blindfold-5', group: 'blindfold', name: "Mind's Eye", description: 'Solve 5 puzzles of a blindfold round', target: 5, value: (s) => s.blindfoldBest },
  { id: 'blindfold-10', group: 'blindfold', name: 'In Your Head', description: 'Solve all 10 puzzles of a blindfold round', target: 10, value: (s) => s.blindfoldBest },

  // Added in December 2026 (second batch).
  { id: 'puzzles-10', group: 'puzzles', name: 'Getting Started', description: 'Solve 10 puzzles', target: 10, value: (s) => s.puzzles },
  { id: 'puzzles-250', group: 'puzzles', name: 'Quarter Thousand', description: 'Solve 250 puzzles', target: 250, value: (s) => s.puzzles },
  { id: 'puzzles-10000', group: 'puzzles', name: 'Puzzle Grandmaster', description: 'Solve 10000 puzzles', target: 10000, value: (s) => s.puzzles },
  { id: 'woodpecker-perfect-20', group: 'woodpecker', name: 'Clean Sheet', description: 'Solve 20 puzzles of a Woodpecker cycle without a mistake', target: 20, value: (s) => s.woodpeckerPerfectBest },
  { id: 'woodpecker-perfect-30', group: 'woodpecker', name: 'Relentless', description: 'Solve 30 puzzles of a Woodpecker cycle without a mistake', target: 30, value: (s) => s.woodpeckerPerfectBest },
  { id: 'woodpecker-perfect-40', group: 'woodpecker', name: 'Perfect Recall', description: 'Solve 40 puzzles of a Woodpecker cycle without a mistake', target: 40, value: (s) => s.woodpeckerPerfectBest },
  { id: 'woodpecker-50', group: 'woodpecker', name: 'Woodpecker Master', description: 'Finish 50 Woodpecker cycles in all', target: 50, value: (s) => s.woodpeckerCycles },
  { id: 'streak-15', group: 'streak', name: 'Hot Streak', description: 'Solve 15 puzzles in a row in Puzzle Streak', target: 15, value: (s) => s.streakBest },
  { id: 'streak-75', group: 'streak', name: 'Untouchable', description: 'Solve 75 puzzles in a row in Puzzle Streak', target: 75, value: (s) => s.streakBest },
  { id: 'daily-60', group: 'daily', name: 'Two Months', description: 'Play the daily puzzle 60 days in a row', target: 60, value: (s) => s.dailyStreakBest },
  { id: 'daily-365', group: 'daily', name: 'Full Year', description: 'Play the daily puzzle 365 days in a row', target: 365, value: (s) => s.dailyStreakBest },
  { id: 'daily-solved-10', group: 'daily', name: 'Daily Starter', description: 'Solve 10 daily puzzles', target: 10, value: (s) => s.dailySolved },
  { id: 'daily-solved-100', group: 'daily', name: 'Daily Hundred', description: 'Solve 100 daily puzzles', target: 100, value: (s) => s.dailySolved },
  { id: 'daily-solved-365', group: 'daily', name: 'A Year of Dailies', description: 'Solve 365 daily puzzles', target: 365, value: (s) => s.dailySolved },
  { id: 'level-20', group: 'level', name: 'Castle Keeper', description: 'Reach level 20', target: 20, value: (s) => s.level },
  { id: 'level-30', group: 'level', name: 'Royal Guard', description: 'Reach level 30', target: 30, value: (s) => s.level },
  { id: 'level-50', group: 'level', name: 'Grandmaster', description: 'Reach level 50', target: 50, value: (s) => s.level },
  { id: 'days-7-total', group: 'training', name: 'First Week', description: 'Train on 7 different days', target: 7, value: (s) => s.daysTrained },
  { id: 'days-30-row', group: 'training', name: 'Iron Will', description: 'Train 30 days in a row', target: 30, value: (s) => s.trainingDaysInRow },
  { id: 'days-365', group: 'training', name: 'A Year of Chess', description: 'Train on 365 different days', target: 365, value: (s) => s.daysTrained },
  { id: 'coordinates-15', group: 'training', name: 'Quick Eyes', description: 'Find 15 squares in 30 seconds', target: 15, value: (s) => s.coordinatesBest },
  { id: 'coordinates-25', group: 'training', name: 'Sharp Eyes', description: 'Find 25 squares in 30 seconds', target: 25, value: (s) => s.coordinatesBest },
  { id: 'coordinates-row-20', group: 'training', name: 'Steady Eyes', description: 'Find 20 squares in a row without a mistake', target: 20, value: (s) => s.coordinatesRowBest },
  { id: 'coordinates-row-40', group: 'training', name: 'Eagle Eye', description: 'Find 40 squares in a row without a mistake', target: 40, value: (s) => s.coordinatesRowBest },
  { id: 'blindfold-mate2', group: 'blindfold', name: 'Two Moves Ahead', description: 'Solve a blindfold mate in 2', target: 1, value: (s) => s.blindfoldMate2Best },
  { id: 'blindfold-mate2-10', group: 'blindfold', name: 'Blindfold Master', description: 'Solve all 10 puzzles of a blindfold mate-in-2 round', target: 10, value: (s) => s.blindfoldMate2Best },
  { id: 'blindfold-mate3', group: 'blindfold', name: 'Deep Vision', description: 'Solve a blindfold mate in 3', target: 1, value: (s) => s.blindfoldMate3Best },

  // The endgames and the openings (December 2026).
  { id: 'endgames-1', group: 'endgames', name: 'First Endgame', description: 'Solve your first endgame', target: 1, value: (s) => s.endgames },
  { id: 'endgames-mates', group: 'endgames', name: 'Clean Finish', description: 'Solve all 5 basic checkmates', target: 5, value: (s) => s.endgameMates },
  { id: 'endgames-10', group: 'endgames', name: 'Good Technique', description: 'Solve 10 endgames', target: 10, value: (s) => s.endgames },
  { id: 'endgames-20', group: 'endgames', name: 'Endgame Player', description: 'Solve 20 endgames', target: 20, value: (s) => s.endgames },
  { id: 'endgames-35', group: 'endgames', name: 'Endgame Expert', description: 'Solve 35 endgames', target: 35, value: (s) => s.endgames },
  { id: 'endgames-all', group: 'endgames', name: 'Endgame Master', description: `Solve all ${ENDGAME_LIST.length} endgames`, target: ENDGAME_LIST.length, value: (s) => s.endgames },
  { id: 'openings-1', group: 'openings', name: 'Book Move', description: 'Learn your first opening line', target: 1, value: (s) => s.openingLines },
  { id: 'openings-10', group: 'openings', name: 'Well Prepared', description: 'Learn 10 opening lines', target: 10, value: (s) => s.openingLines },
  { id: 'openings-25', group: 'openings', name: 'Repertoire', description: 'Learn 25 opening lines', target: 25, value: (s) => s.openingLines },
  { id: 'openings-50', group: 'openings', name: 'Theory Fan', description: 'Learn 50 opening lines', target: 50, value: (s) => s.openingLines },
  { id: 'openings-all', group: 'openings', name: 'Walking Opening Book', description: `Learn all ${OPENING_LINES_COUNT} opening lines`, target: OPENING_LINES_COUNT, value: (s) => s.openingLines },
  { id: 'openings-5-different', group: 'openings', name: 'Explorer', description: 'Learn a line of 5 different openings', target: 5, value: (s) => s.openings },
  { id: 'openings-kept', group: 'openings', name: 'Never Forgotten', description: `Review one line ${OPENING_STEPS.length} times in a row without a mistake`, target: 1, value: (s) => s.openingLinesKept },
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

export function woodpeckerStats(
  history: WoodpeckerCycleRecord[],
): Pick<BadgeStats, 'woodpeckerCycles' | 'woodpeckerSetCycles' | 'woodpeckerPerfect' | 'woodpeckerPerfectBest'> {
  const sets = groupSets(history);
  return {
    woodpeckerCycles: history.length,
    woodpeckerSetCycles: sets.reduce((m, s) => Math.max(m, s.cycles.length), 0),
    woodpeckerPerfect: history.some((r) => r.incorrect === 0 && r.correct >= 10),
    woodpeckerPerfectBest: history.reduce((m, r) => (r.incorrect === 0 ? Math.max(m, r.correct) : m), 0),
  };
}

export function activityStats(log: ActivityLog, now: number = Date.now()): Pick<BadgeStats, 'puzzles' | 'daysTrained' | 'trainingDaysInRow'> {
  return {
    puzzles: totalActivity(log).puzzles,
    daysTrained: Object.values(log).filter((d) => d.sessions > 0).length,
    trainingDaysInRow: dayStreaks(log, now).best,
  };
}

export function endgameStats(raw: string | null): Pick<BadgeStats, 'endgames' | 'endgameMates'> {
  const results = parseMateProgress(raw);
  const solved = ENDGAME_LIST.filter(({ id }) => results[id] === 'solved');
  return { endgames: solved.length, endgameMates: solved.filter(({ group, goal }) => group === 'basic' && goal === 'win').length };
}

export function openingStats(progress: OpeningProgress): Pick<BadgeStats, 'openingLines' | 'openings' | 'openingLinesKept'> {
  const ids = Object.keys(progress);
  return {
    openingLines: ids.length,
    openings: new Set(ids.map((id) => id.split(':')[0])).size,
    openingLinesKept: Object.values(progress).filter((line) => line.box >= OPENING_STEPS.length).length,
  };
}

function readText(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Everything the badges look at, read from this browser's saved results. */
export function collectBadgeStats(now: number = Date.now()): BadgeStats {
  return {
    ...activityStats(loadActivity(), now),
    ...woodpeckerStats(loadWoodpeckerHistory()),
    streakBest: readNumber('ctg_streak_best_v1'),
    survivalBest: readNumber('ctg_survival_best_v1'),
    // Only the 30-second runs: the badge says "in 30 seconds".
    coordinatesBest: readMapMax('ctg_coordinates_best_v1', (k) => k.endsWith('_30')),
    coordinatesRowBest: readNumber(COORDINATES_ROW_KEY),
    blindfoldBest: readMapMax('ctg_blindfold_best_v1'),
    blindfoldMate2Best: readMapMax('ctg_blindfold_best_v1', (k) => k.startsWith('2:')),
    blindfoldMate3Best: readMapMax('ctg_blindfold_best_v1', (k) => k.startsWith('3:')),
    dailyStreakBest: dailyStreak(loadDailyStore(), puzzleDay(new Date(now))).best,
    dailySolved: dailyStreak(loadDailyStore(), puzzleDay(new Date(now))).solved,
    ...endgameStats(readText(ENDGAME_STORAGE_KEY)),
    ...openingStats(loadOpeningProgress()),
    level: levelFor(loadXp().total).level,
  };
}

export const BADGES_SEEN_KEY = 'ctg_badges_seen_v1';

const BADGES_V2_MARK = '#v2';
const BADGES_V3_MARK = '#v3';
const BADGES_V4_MARK = '#v4';
const BADGES_V5_MARK = '#v5';
/** The badges of the endgames and the openings. */
const BADGES_V5 = new Set(BADGES.filter((b) => b.group === 'endgames' || b.group === 'openings').map((b) => b.id));
/** Added when the badges that could not be earned (10 cycles of one set, 30 and 40 squares in 30 seconds) were replaced. */
const BADGES_V4 = new Set(['woodpecker-perfect-20', 'woodpecker-perfect-30', 'woodpecker-perfect-40', 'coordinates-row-20', 'coordinates-row-30', 'coordinates-row-40']);
const BADGES_V3 = new Set([
  'puzzles-10',
  'puzzles-250',
  'puzzles-10000',
  'woodpecker-set-10',
  'woodpecker-50',
  'streak-15',
  'streak-75',
  'survival-5',
  'survival-30',
  'survival-60',
  'daily-60',
  'daily-365',
  'daily-solved-10',
  'daily-solved-100',
  'daily-solved-365',
  'level-20',
  'level-30',
  'level-50',
  'days-7-total',
  'days-30-row',
  'days-365',
  'coordinates-15',
  'coordinates-25',
  'coordinates-40',
  'blindfold-mate2',
  'blindfold-mate2-10',
  'blindfold-mate3',
]);
const BADGES_V2 = new Set([
  'puzzles-50', 'puzzles-1000', 'puzzles-5000', 'woodpecker-set-7', 'woodpecker-10', 'woodpecker-25', 'streak-5', 'streak-100',
  'survival-10', 'survival-40', 'daily-14', 'daily-100', 'daily-solved-50', 'level-2', 'level-15', 'days-3', 'days-14', 'days-100',
  'coordinates-10', 'coordinates-30', 'blindfold-5',
]);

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
  const marks = [BADGES_V2_MARK, BADGES_V3_MARK, BADGES_V4_MARK, BADGES_V5_MARK];
  if (seen === null) return { fresh: [], seen: new Set([...earned, ...marks]) };
  // Badges added later: one already earned before it existed is taken as seen, not announced.
  const caughtUp = new Set(seen);
  for (const [mark, ids] of [[BADGES_V2_MARK, BADGES_V2], [BADGES_V3_MARK, BADGES_V3], [BADGES_V4_MARK, BADGES_V4], [BADGES_V5_MARK, BADGES_V5]] as const) {
    if (caughtUp.has(mark)) continue;
    caughtUp.add(mark);
    for (const id of earned) if (ids.has(id)) caughtUp.add(id);
  }
  const fresh = badges.filter((b) => b.earned && !caughtUp.has(b.id));
  return { fresh, seen: new Set([...caughtUp, ...earned]) };
}
