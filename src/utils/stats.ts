// Everything Home shows: the results of every mode, read from localStorage.
import type { TrainingSession } from '../types';
import { BLINDFOLD_LEVELS, MATE_IN_OPTIONS, ROUND_SIZE, levelDescription, loadBlindfoldBest, loadBlindfoldPlayBest } from './blindfold';
import { dayStreaks, loadActivity, totalActivity, type ActivityLog } from './activity';
import { formatDuration, loadSessionFromStorage } from './chessHelpers';
import { loadBestScore } from './coordinates';
import { QUESTION_KINDS, drillLabel, loadDrillBest } from './drills';
import { RECONSTRUCT_LEVELS, RECONSTRUCT_ROUND, loadReconstructBest } from './reconstruct';
import { activeCount, isLearned, loadReview } from './mistakeReview';
import { SPRINT_DURATIONS, loadSprintBests } from './sprint';
import { loadBestStreak } from './streak';
import { loadMemoryBest, MEMORY_BOARDS } from './pawnMemory';
import { loadTourBest, TOUR_BOARDS } from './knightsTour';
import { foundOn, loadQueens, QUEENS_SIZES, QUEENS_SOLUTIONS } from './queens';
import { CARD_LEVELS, loadCardsBest } from './memoryCards';
import { loadSurvivalBest } from './survival';
import { EVAL_MAX, loadEvalBest } from './chessEval';
import { BLUNDER_ROUND, loadBlunderBest } from './spotBlunder';
import { formatRating, loadRating } from './rating.ts';
import { loadWoodpeckerHistory, summarizeWoodpecker } from './woodpeckerHistory';
import { MATE2_COUNT, loadMateProgress } from '../matein2/progress';

export interface StatLine {
  label: string;
  value: string;
}

export interface RecentCycle {
  /** e.g. "24 Nov". */
  date: string;
  puzzles: string;
  accuracy: string;
  time: string;
}

export interface HomeStats {
  /** Lines per mode id (see MODE_ITEMS). Empty means "no results yet". */
  modes: Record<string, StatLine[]>;
  /** The four numbers at the top of Home. */
  summary: { records: number; woodpeckerCycles: number; bestStreak: number };
  /** The last finished Woodpecker cycles, newest first. */
  recentCycles: RecentCycle[];
}

const RECENT_CYCLES_SHOWN = 5;

function currentSessionLine(session: TrainingSession | null): StatLine | null {
  if (!session || session.status === 'all_complete') return null;
  const total = session.puzzles.length;
  // The puzzle somebody is at, counted from 1 like in the card on the dashboard; between two cycles, all of them.
  const at = session.status === 'cycle_complete' ? total : Math.min(session.currentPuzzleIndex + 1, total);
  return {
    label: 'In progress',
    value: `cycle ${session.currentCycle}/${session.config.totalCycles}, puzzle ${at}/${total}`,
  };
}

/**
 * The chances found in the player's own games and how many of them are solved, straight from what utils/ownGames.ts writes down
 * (`done`, and `out` for one that turned out not to be fair): that file brings the chess rules with it, too much for a dashboard.
 */
function ownChances(): { solved: number; all: number } {
  try {
    const saved = JSON.parse(localStorage.getItem('ctg_own_games_v4') ?? 'null') as { puzzles?: unknown } | null;
    const list = Array.isArray(saved?.puzzles) ? (saved.puzzles as Array<{ done?: unknown; out?: unknown } | null>).filter((p) => p && !p.out) : [];
    return { solved: list.filter((p) => p?.done).length, all: list.length };
  } catch {
    return { solved: 0, all: 0 };
  }
}

/** One line per mode of the Statistics page (MODE_ITEMS in components/menuItems.tsx; a test checks that none is missing). */
export function collectHomeStats(): HomeStats {
  const history = loadWoodpeckerHistory();
  const wood = summarizeWoodpecker(history);
  const woodLines: StatLine[] = [];
  if (wood.cycles > 0) {
    woodLines.push({ label: 'Cycles finished', value: String(wood.cycles) });
    woodLines.push({ label: 'Puzzles solved', value: String(wood.puzzlesSolved) });
    woodLines.push({ label: 'Best accuracy', value: `${wood.bestAccuracy}%` });
    if (wood.fastestPerfectMs !== null) {
      woodLines.push({ label: 'Fastest perfect cycle', value: formatDuration(wood.fastestPerfectMs) });
    }
  }
  const inProgress = currentSessionLine(loadSessionFromStorage());
  if (inProgress) woodLines.push(inProgress);

  const coordinateLines: StatLine[] = ([30, 60] as const)
    .map((d) => ({ label: `Find the square, ${d} s`, value: loadBestScore(d) }))
    .filter((l) => l.value > 0)
    .map((l) => ({ label: l.label, value: String(l.value) }));

  const rating = loadRating();
  const ratedLines: StatLine[] = rating.games > 0 ? [{ label: 'Your puzzle rating', value: formatRating(rating) }] : [];

  const bestStreak = loadBestStreak();
  const streakLines: StatLine[] = bestStreak > 0 ? [{ label: 'Best streak', value: String(bestStreak) }] : [];

  const bestSurvival = loadSurvivalBest();
  const survivalLines: StatLine[] = bestSurvival > 0 ? [{ label: 'Best run', value: `${bestSurvival} solved` }] : [];

  const bestEval = loadEvalBest();
  const evalLines: StatLine[] = bestEval > 0 ? [{ label: 'Best round', value: `${bestEval} / ${EVAL_MAX}` }] : [];

  const bestBlunder = loadBlunderBest();
  const blunderLines: StatLine[] = bestBlunder > 0 ? [{ label: 'Best round', value: `${bestBlunder} / ${BLUNDER_ROUND}` }] : [];

  // The largest board first: the card on the Challenges page shows the first line.
  const memoryLines: StatLine[] = [...MEMORY_BOARDS]
    .reverse()
    .map((board) => ({ board, best: loadMemoryBest(board) }))
    .filter((b) => b.best > 0)
    .map((b) => ({ label: b.board.label, value: `${b.best} / ${b.board.levels}` }));
  const tourLines: StatLine[] = [...TOUR_BOARDS]
    .reverse()
    .map((board) => ({ board, best: loadTourBest(board) }))
    .filter((b) => b.best > 0)
    .map((b) => ({ label: b.board.label, value: `${b.best} / ${b.board.size ** 2}` }));
  const queensFound = loadQueens();
  const queensLines: StatLine[] = Object.keys(queensFound).length > 0
    ? [{ label: 'Solutions found', value: `${QUEENS_SIZES.reduce((sum, n) => sum + foundOn(n, queensFound), 0)} / ${QUEENS_SIZES.reduce((sum, n) => sum + QUEENS_SOLUTIONS[n], 0)}` }]
    : [];
  const bestCards = loadCardsBest();
  const cardsLines: StatLine[] = bestCards > 0 ? [{ label: 'Levels cleared', value: `${bestCards} / ${CARD_LEVELS}` }] : [];

  const blindfoldBests = MATE_IN_OPTIONS.flatMap((mateIn) =>
    BLINDFOLD_LEVELS.map((level) => ({ mateIn, level, best: loadBlindfoldBest(level, mateIn) })),
  );
  const drillBests = QUESTION_KINDS.map((kind) => ({ kind, best: loadDrillBest(kind) }));
  const blindfoldLines: StatLine[] = [
    ...blindfoldBests
      .filter((b) => b.best > 0)
      .map((b) => ({ label: `Mate in ${b.mateIn}, ${levelDescription(b.level)}`, value: `${b.best}/${ROUND_SIZE}` })),
  ];
  const drillLines: StatLine[] = [
    ...drillBests.filter((b) => b.best > 0).map((b) => ({ label: drillLabel(b.kind), value: String(b.best) })),
    ...RECONSTRUCT_LEVELS.map((level) => ({ level, best: loadReconstructBest(level) }))
      .filter((b) => b.best > 0)
      .map((b) => ({ label: `Rebuild position, up to ${b.level} pieces`, value: `${b.best}/${RECONSTRUCT_ROUND}` })),
  ];

  const sprintBests = loadSprintBests();
  const sprintLines: StatLine[] = SPRINT_DURATIONS.flatMap((minutes) => {
    const best = sprintBests[minutes] ?? 0;
    return best > 0 ? [{ label: `Best in ${minutes} minutes`, value: `${best} solved` }] : [];
  });
  const mates = Object.values(loadMateProgress()).filter((result) => result === 'solved').length;
  const mateLines: StatLine[] = mates > 0 ? [{ label: 'Puzzles solved', value: `${mates} / ${MATE2_COUNT}` }] : [];
  const playBest = loadBlindfoldPlayBest();
  const playLines: StatLine[] = playBest > 0 ? [{ label: 'Highest level beaten', value: String(playBest) }] : [];
  const chances = ownChances();
  const gamesLines: StatLine[] = chances.all > 0 ? [{ label: 'Puzzles solved', value: `${chances.solved} / ${chances.all}` }] : [];
  const review = loadReview();
  const learned = Object.values(review).filter(isLearned).length;
  const waiting = activeCount(review);
  const reviewLines: StatLine[] = [
    ...(learned > 0 ? [{ label: 'Puzzles learned', value: String(learned) }] : []),
    ...(waiting > 0 ? [{ label: 'In the queue', value: String(waiting) }] : []),
  ];

  const records =
    coordinateLines.length +
    streakLines.length +
    survivalLines.length +
    evalLines.length +
    blunderLines.length +
    memoryLines.length +
    tourLines.length +
    queensLines.length +
    cardsLines.length +
    blindfoldLines.length +
    drillLines.length +
    sprintLines.length +
    mateLines.length +
    playLines.length +
    (wood.cycles > 0 ? 1 : 0);

  const recentCycles: RecentCycle[] = history
    .slice(-RECENT_CYCLES_SHOWN)
    .reverse()
    .map((r) => ({
      date: new Date(r.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      puzzles: `${r.correct}/${r.correct + r.incorrect}`,
      accuracy: `${Math.round(r.accuracy)}%`,
      time: formatDuration(r.timeMs),
    }));

  return {
    modes: {
      woodpecker: woodLines,
      coordinates: coordinateLines,
      'rated-puzzles': ratedLines,
      streak: streakLines,
      survival: survivalLines,
      'spot-the-blunder': blunderLines,
      'chess-eval': evalLines,
      'pawn-memory': memoryLines,
      'knights-tour': tourLines,
      'eight-queens': queensLines,
      'memory-cards': cardsLines,
      sprint: sprintLines,
      blindfold: blindfoldLines,
      'blindfold-drills': drillLines,
      'blindfold-play': playLines,
      'mate-in-2': mateLines,
      games: gamesLines,
      review: reviewLines,
    },
    summary: {
      records,
      woodpeckerCycles: wood.cycles,
      bestStreak,
    },
    recentCycles,
  };
}

export interface OverviewTile {
  id: string;
  label: string;
  value: string;
  sub: string;
  /** Green numbers for streaks, white for the rest. */
  tone?: 'good';
}

/** The four tiles of "Training Overview" on Home and the activity log behind the charts. */
export function collectOverview(now: number = Date.now()): { tiles: OverviewTile[]; log: ActivityLog } {
  const log = loadActivity();
  const totals = totalActivity(log);
  const streaks = dayStreaks(log, now);
  const wood = summarizeWoodpecker(loadWoodpeckerHistory());
  return {
    log,
    tiles: [
      { id: 'puzzles', label: 'Puzzles Solved', value: String(totals.puzzles), sub: 'Across all puzzle modes' },
      {
        id: 'streak',
        label: 'Training Streak',
        value: `${streaks.current}d`,
        sub: `Best streak: ${streaks.best}d`,
        tone: 'good',
      },
      {
        id: 'accuracy',
        label: 'Average Accuracy',
        value: totals.accuracy === null ? '–' : `${totals.accuracy}%`,
        sub: 'All training modes',
      },
      {
        id: 'woodpecker',
        label: 'Woodpecker Cycles',
        value: String(wood.cycles),
        sub: wood.cycles > 0 ? `Best accuracy: ${wood.bestAccuracy}%` : 'No cycles finished yet',
      },
    ],
  };
}
