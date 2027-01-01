// Who may use what. Three kinds of visitor:
//   guest   - not signed in ("Play as a guest")
//   free    - signed in, no premium
//   premium - signed in and paid (until payment exists, the tier is set by hand in the database)
// Board Editor, the board of Board Analysis (with "Check with engine"), Puzzle Streak, Puzzle Sprint, Coordinate Training
// and Statistics are for everybody. The limits below are for whole games in Board Analysis, Woodpecker, Blindfold, Mate in 2, the puzzles from your own
// games, the lines of the Opening Trainer, the Endgame Trainer and Review Mistakes. The same rules are used in the browser (to
// grey out choices) and on the server (to refuse a request that asks for more than the visitor may have).
import type { CycleCountOption, Difficulty, PuzzleCountOption, PuzzleMode, TrainingConfig } from '../types';
import type { BlindfoldLevel, ListMinutes, MateIn, MemorizeSeconds } from './blindfold';
import { DRILL_KINDS, DRILL_LIMITS, drillLimitLabel, type DrillKind, type DrillLimit } from './drills.ts';

export type Tier = 'guest' | 'free' | 'premium';
export const TIERS: Tier[] = ['guest', 'free', 'premium'];

export const ALL_CYCLES: CycleCountOption[] = [3, 4, 5, 6, 7, 8, 9];
export const ALL_COUNTS: PuzzleCountOption[] = [20, 50, 100, 200, 300, 500, 1000];
/** The big Woodpecker sets are Premium. */
const FREE_COUNTS = ALL_COUNTS.filter((count) => count < 500);
export const ALL_DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'mixed'];
/** Mixed, an even share of every level, is Premium. */
const FREE_DIFFICULTIES = ALL_DIFFICULTIES.filter((difficulty) => difficulty !== 'mixed');
export const ALL_TYPES: PuzzleMode[] = ['classic', 'endgame'];
export const ALL_LEVELS: BlindfoldLevel[] = [6, 7, 8, 10, 32];
export const ALL_MEMORIZE: MemorizeSeconds[] = [5, 10, 15];
export const ALL_LIST_MINUTES: ListMinutes[] = [1, 2, 3];
export const ALL_MATE_IN: MateIn[] = [1, 2, 3];

export interface WoodpeckerAccess {
  cycles: CycleCountOption[];
  counts: PuzzleCountOption[];
  difficulties: Difficulty[];
  types: PuzzleMode[];
  /** Whether a set can be saved to go on with later (utils/savedSets.ts), as many as the player likes. */
  save: boolean;
}

export interface BlindfoldAccess {
  /** Mates: the piece limits and memorize times allowed. Empty: the mode is closed. */
  levels: BlindfoldLevel[];
  memorize: MemorizeSeconds[];
  /** The memorize times with a list of the pieces instead of the board. Empty: a guest's trial shows the board. */
  listMinutes: ListMinutes[];
  /** How long the mate may be: in 1, 2 or 3 moves. */
  mateIn: MateIn[];
  /** Which drills may be played: square colours are open to everyone, every other drill is Premium. */
  drills: DrillKind[];
  /** How long a timed drill may run: the 1 minute run, or "No time limit" (practice, no record). */
  drillLimits: DrillLimit[];
}

/** How many of a player's newest games one search goes through ("From Your Games"). */
export type GamesCount = 10 | 50 | 100;
export const ALL_GAMES_COUNTS: GamesCount[] = [10, 50, 100];

/** The endgames of the Endgame Trainer that are not Premium: the basic checkmates and the best known one of every other chapter (ids of utils/endgameTrainer.ts). */
export const FREE_ENDGAMES: readonly string[] = [
  ...['two-rooks', 'queen-mate', 'rook-mate', 'two-bishops', 'bishop-knight', 'two-knights'],
  ...['direct-opposition', 'queen-pawn', 'lucena', 'wrong-bishop'],
];

export interface OwnGamesAccess {
  counts: GamesCount[];
  /** Whether the chances found may be solved. A guest only sees the positions. */
  solve: boolean;
  /** One search in how many days (utils/ownGames.ts, searchOpensAt); 0: whenever the player likes. */
  everyDays: number;
  /** New games are searched by themselves, the puzzles can be trained in Woodpecker cycles, and there is a weekly report. */
  training: boolean;
}

export interface Access {
  woodpecker: WoodpeckerAccess;
  blindfold: BlindfoldAccess;
  games: OwnGamesAccess;
  /**
   * How many puzzles of the Mate in 2 page may be played, counted as they are played (src/matein2/progress.ts): `ever` for a guest's
   * trial, new ones every `day` for an account. Infinity: all of them.
   */
  mate2: { most: number; per: 'ever' | 'day' };
  /** Whole games brought into Board Analysis and marked move by move (utils/gameReviews.ts). */
  reviews: { most: number; per: 'ever' | 'day' };
  /** Rounds of ten positions in Chess Eval (utils/chessEval.ts). */
  evalRounds: { most: number; per: 'ever' | 'day' };
  /** The same in Spot the Blunder (utils/spotBlunder.ts). */
  blunderRounds: { most: number; per: 'ever' | 'day' };
  /** The lines of every opening in the Opening Trainer: the first one only (without an account), or all. */
  openingLines: 'first' | 'all';
  /** How many endgames of the Endgame Trainer may be played: any one of the free ones for a guest's trial, all of those with an account (endgameNeeds). */
  endgames: number;
  /** How many mistakes stand open in Review Mistakes at a time, the newest ones; Infinity: all of them. */
  review: number;
}

export const ACCESS: Record<Tier, Access> = {
  // A guest gets a trial (utils/guestTrial.ts): one Woodpecker set of 5 puzzles, solved twice, and one short Blindfold
  // round. 5 puzzles and 2 cycles are the trial only: they are not a choice of an account.
  guest: {
    woodpecker: { cycles: [2], counts: [5], difficulties: ['easy', 'medium'], types: ['classic'], save: false },
    blindfold: { levels: [6], memorize: [15], listMinutes: [], mateIn: [1], drills: ['color'], drillLimits: ['minute'] },
    games: { counts: [10], solve: false, everyDays: 0, training: false },
    mate2: { most: 1, per: 'ever' },
    reviews: { most: 1, per: 'ever' },
    evalRounds: { most: 1, per: 'ever' },
    blunderRounds: { most: 1, per: 'ever' },
    openingLines: 'first',
    endgames: 1,
    review: 50,
  },
  // Woodpecker is free with an account, all of it but the endgame sets, the Mixed level and the sets of 500 and 1000 puzzles.
  free: {
    woodpecker: { cycles: ALL_CYCLES, counts: FREE_COUNTS, difficulties: FREE_DIFFICULTIES, types: ['classic'], save: false },
    blindfold: { levels: [6, 7], memorize: [10, 15], listMinutes: [2, 3], mateIn: [1], drills: ['color'], drillLimits: ['minute'] },
    games: { counts: [10], solve: true, everyDays: 7, training: false },
    mate2: { most: 10, per: 'day' },
    reviews: { most: 5, per: 'day' },
    evalRounds: { most: 1, per: 'day' },
    blunderRounds: { most: 1, per: 'day' },
    openingLines: 'all',
    endgames: FREE_ENDGAMES.length,
    review: 50,
  },
  premium: {
    woodpecker: { cycles: ALL_CYCLES, counts: ALL_COUNTS, difficulties: ALL_DIFFICULTIES, types: ALL_TYPES, save: true },
    blindfold: { levels: ALL_LEVELS, memorize: ALL_MEMORIZE, listMinutes: ALL_LIST_MINUTES, mateIn: ALL_MATE_IN, drills: DRILL_KINDS, drillLimits: DRILL_LIMITS },
    games: { counts: ALL_GAMES_COUNTS, solve: true, everyDays: 0, training: true },
    mate2: { most: Infinity, per: 'ever' },
    reviews: { most: Infinity, per: 'ever' },
    evalRounds: { most: Infinity, per: 'ever' },
    blunderRounds: { most: Infinity, per: 'ever' },
    openingLines: 'all',
    endgames: Infinity,
    review: Infinity,
  },
};

export function isTier(value: unknown): value is Tier {
  return typeof value === 'string' && (TIERS as string[]).includes(value);
}

/** The lowest tier that has `value` in the list chosen by `pick`, or null when nobody has it. */
export function tierFor<T>(pick: (access: Access) => T[], value: T): Tier | null {
  return TIERS.find((tier) => pick(ACCESS[tier]).includes(value)) ?? null;
}

/** The lowest plan that may use "Check with engine" in Board Analysis: nobody is locked out (the engine is free for guests too). */
export const ENGINE_TIER: Tier = 'guest';

/** True when the tier may switch the engine on. The engine runs in the browser, so this is checked there only. */
export function canUseEngine(tier: Tier): boolean {
  return TIERS.indexOf(tier) >= TIERS.indexOf(ENGINE_TIER);
}

export const TIER_NAME: Record<Tier, string> = { guest: 'guest', free: 'a signed-in account', premium: 'Premium' };

/** What the person must do to get a choice: sign in, or go Premium. Empty when they already have it. */
export function unlockHint(tier: Tier, needed: Tier | null): string {
  if (needed === null || TIERS.indexOf(needed) <= TIERS.indexOf(tier)) return '';
  return needed === 'free' ? 'Log in to unlock' : 'Premium';
}

/**
 * The lowest plan that may play this endgame. `solved`: whether the visitor has done one. A guest may win any one of the free ones; then
 * the others ask for an account, and the one that was won stays open.
 */
export function endgameNeeds(id: string, solved: (id: string) => boolean): Tier {
  if (!FREE_ENDGAMES.includes(id)) return 'premium';
  return solved(id) || FREE_ENDGAMES.filter(solved).length < ACCESS.guest.endgames ? 'guest' : 'free';
}

export type Check = { ok: true } | { ok: false; reason: string; needs: Tier };

function refuse(name: string, needs: Tier | null): Check {
  return { ok: false, reason: `${name} is not available to you yet.`, needs: needs ?? 'premium' };
}

/**
 * Checks a Woodpecker setup (the type counts as endgame when missing, like old saved sessions).
 * The number of cycles is optional: the server never sees it, so it only checks the rest.
 */
export function checkWoodpecker(
  tier: Tier,
  config: Pick<TrainingConfig, 'puzzleCount' | 'difficulty' | 'puzzleMode'> & { totalCycles?: CycleCountOption },
): Check {
  const allowed = ACCESS[tier].woodpecker;
  const type = config.puzzleMode ?? 'endgame';
  const checks: Array<[boolean, string, Tier | null]> = [
    [allowed.types.includes(type), `The ${type} puzzle type`, tierFor((a) => a.woodpecker.types, type)],
    [allowed.difficulties.includes(config.difficulty), `The ${config.difficulty} difficulty`, tierFor((a) => a.woodpecker.difficulties, config.difficulty)],
    [allowed.counts.includes(config.puzzleCount), `${config.puzzleCount} puzzles per cycle`, tierFor((a) => a.woodpecker.counts, config.puzzleCount)],
  ];
  const cycles = config.totalCycles;
  if (cycles !== undefined) {
    checks.push([allowed.cycles.includes(cycles), `${cycles} cycles`, tierFor((a) => a.woodpecker.cycles, cycles)]);
  }
  for (const [ok, name, needs] of checks) if (!ok) return refuse(name, needs);
  return { ok: true };
}

/** Checks how many of the newest games one search may go through (the server checks this one too). */
export function checkGamesCount(tier: Tier, count: number): Check {
  if (Math.max(...ACCESS[tier].games.counts) >= count) return { ok: true };
  return refuse(`A search of ${count} games`, TIERS.find((t) => Math.max(...ACCESS[t].games.counts) >= count) ?? null);
}

/** Checks how many pieces a Blindfold mate round may have (the server can check this one). */
export function checkBlindfoldLevel(tier: Tier, level: BlindfoldLevel): Check {
  return ACCESS[tier].blindfold.levels.includes(level)
    ? { ok: true }
    : refuse(level === 32 ? 'Any number of pieces' : `Up to ${level} pieces`, tierFor((a) => a.blindfold.levels, level));
}

/** Checks how long a Blindfold mate may be (the server can check this one too). */
export function checkBlindfoldMateIn(tier: Tier, mateIn: MateIn): Check {
  return ACCESS[tier].blindfold.mateIn.includes(mateIn)
    ? { ok: true }
    : refuse(`Mate in ${mateIn}`, tierFor((a) => a.blindfold.mateIn, mateIn));
}

/** Checks a Blindfold mate round: how long the mate is, how many pieces at most, and how long the position is shown. */
export function checkBlindfoldMate(
  tier: Tier,
  settings: { level: BlindfoldLevel; memorize: MemorizeSeconds; mateIn?: MateIn },
): Check {
  const length = checkBlindfoldMateIn(tier, settings.mateIn ?? 1);
  if (!length.ok) return length;
  const level = checkBlindfoldLevel(tier, settings.level);
  if (!level.ok) return level;
  if (!ACCESS[tier].blindfold.memorize.includes(settings.memorize)) {
    return refuse(`${settings.memorize} seconds to memorize`, tierFor((a) => a.blindfold.memorize, settings.memorize));
  }
  return { ok: true };
}

/** The value of the list that is closest to the wanted one. */
const nearest = <T extends number>(list: T[], wanted: T): T => [...list].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0];

/** The nearest settings the tier may use: the largest allowed level not above the wanted one, the closest memorize time. */
export function clampBlindfold<S extends { level: BlindfoldLevel; memorize: MemorizeSeconds; mateIn?: MateIn; listMinutes?: ListMinutes }>(tier: Tier, settings: S): S {
  const { levels, memorize, mateIn, listMinutes } = ACCESS[tier].blindfold;
  if (levels.length === 0 || memorize.length === 0) return settings;
  const level = levels.includes(settings.level)
    ? settings.level
    : [...levels].sort((a, b) => a - b).filter((l) => l <= settings.level).pop() ?? levels[0];
  const time = nearest(memorize, settings.memorize);
  const list = settings.listMinutes === undefined || listMinutes.length === 0 ? settings.listMinutes : nearest(listMinutes, settings.listMinutes);
  const length = settings.mateIn === undefined || mateIn.includes(settings.mateIn)
    ? settings.mateIn
    : [...mateIn].sort((a, b) => a - b).filter((m) => m <= settings.mateIn!).pop() ?? mateIn[0];
  return { ...settings, level, memorize: time, ...(length === undefined ? {} : { mateIn: length }), ...(list === undefined ? {} : { listMinutes: list }) };
}

/** The drill to show: the wanted one when allowed, else the first allowed one (or the wanted one when none is). */
export function clampDrill(tier: Tier, kind: DrillKind): DrillKind {
  const { drills } = ACCESS[tier].blindfold;
  return drills.length === 0 || drills.includes(kind) ? kind : drills[0];
}

const DRILL_NAME: Record<DrillKind, string> = {
  color: 'Square colours',
  check: 'Check or not',
  attack: 'Attacked or not',
  diagonal: 'Diagonals',
  knight: 'Knight routes',
  distance: 'Moves needed',
  count: 'Count the squares',
  endgame: 'Square and opposition',
  follow: 'Follow the moves',
  reconstruct: 'Rebuild position',
};

export function checkBlindfoldDrill(tier: Tier, kind: DrillKind): Check {
  return ACCESS[tier].blindfold.drills.includes(kind)
    ? { ok: true }
    : refuse(DRILL_NAME[kind], tierFor((a) => a.blindfold.drills, kind));
}

/** The run length to show: the wanted one when allowed, else the first allowed one (or the wanted one when none is). */
export function clampDrillLimit(tier: Tier, limit: DrillLimit): DrillLimit {
  const { drillLimits } = ACCESS[tier].blindfold;
  return drillLimits.length === 0 || drillLimits.includes(limit) ? limit : drillLimits[0];
}

/** Checks how long a drill run may be (a drill with no time limit is Premium). */
export function checkBlindfoldDrillLimit(tier: Tier, limit: DrillLimit): Check {
  return ACCESS[tier].blindfold.drillLimits.includes(limit)
    ? { ok: true }
    : refuse(limit === 'endless' ? 'A drill with no time limit' : `A ${drillLimitLabel(limit)} drill`, tierFor((a) => a.blindfold.drillLimits, limit));
}

/** True when the tier may play some Blindfold drill (square colours without an account). */
export function canPlayDrills(tier: Tier): boolean {
  return ACCESS[tier].blindfold.drills.length > 0;
}

/** True when the tier may open Blindfold at all (some mode of it). */
export function canOpenBlindfold(tier: Tier): boolean {
  const a = ACCESS[tier].blindfold;
  return a.levels.length > 0 || a.drills.length > 0;
}

/** The first Woodpecker setup the tier is allowed to have, close to the usual one. */
export function defaultWoodpecker(tier: Tier): TrainingConfig {
  const a = ACCESS[tier].woodpecker;
  const pick = <T>(list: T[], preferred: T): T => (list.includes(preferred) ? preferred : list[list.length - 1]);
  return {
    puzzleCount: pick(a.counts, 50),
    totalCycles: pick(a.cycles, 4),
    difficulty: pick(a.difficulties, 'medium'),
    puzzleMode: a.types.includes('endgame') ? 'endgame' : 'classic',
  };
}
