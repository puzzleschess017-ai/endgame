// Chess Eval: a position from a real game, and the player says who stands better. Rules, points, the choice of the positions of a
// round and what is saved (no React). The positions are in evalPositions.ts, which only the page loads.
import { playedOn, type MateProgress, type MateToday, parseMateProgress, parseToday, withPlayed } from '../matein2/progress.ts';
import { ACCESS, type Tier } from './access.ts';

/** From "Black is winning" (-2) over "Equal" (0) to "White is winning" (2). */
export type EvalClass = -2 | -1 | 0 | 1 | 2;

export interface EvalPosition {
  /** The game on Lichess it comes from. */
  id: string;
  fen: string;
  /** What Stockfish says, seen from White, in hundredths of a pawn; null when it is a forced mate. */
  cp: number | null;
  mate: number | null;
  /** The best line, its first move first ("e2e4"). */
  line: string[];
}

export const EVAL_ROUND = 10;
export const EVAL_POINTS = 10;
/** One step beside the right answer. */
export const EVAL_CLOSE_POINTS = 5;
export const EVAL_MAX = EVAL_ROUND * EVAL_POINTS;
export const EVAL_XP = 10;

/**
 * No position stands near a border: equal is at most a third of a pawn, better about one to two pawns, winning more than three
 * (a test looks at every one).
 */
export const EVAL_LIMITS = { equal: 30, better: [90, 180], winning: 330 } as const;

export const EVAL_LABELS: Record<`${EvalClass}`, string> = {
  '2': 'White is winning',
  '1': 'White is a bit better',
  '0': 'Equal',
  '-1': 'Black is a bit better',
  '-2': 'Black is winning',
};

export function classOf({ cp, mate }: Pick<EvalPosition, 'cp' | 'mate'>): EvalClass {
  const score = mate !== null ? Math.sign(mate) * 10_000 : (cp ?? 0);
  const size = Math.abs(score);
  const step = size < 60 ? 0 : size < 250 ? 1 : 2;
  return (score < 0 ? 0 - step : step) as EvalClass;
}

export function pointsFor(answer: EvalClass, right: EvalClass): number {
  const off = Math.abs(answer - right);
  return off === 0 ? EVAL_POINTS : off === 1 ? EVAL_CLOSE_POINTS : 0;
}

function shuffled<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * The positions of a round: one of every answer and the rest by chance, so nobody can count what is left. New ones first; those
 * already seen come back only when there are not enough new ones.
 */
export function pickRound(all: EvalPosition[], seen: ReadonlySet<string>, random: () => number = Math.random): EvalPosition[] {
  const order = [...shuffled(all.filter((p) => !seen.has(p.id)), random), ...shuffled(all.filter((p) => seen.has(p.id)), random)];
  const round: EvalPosition[] = [];
  for (const wanted of [-2, -1, 0, 1, 2]) {
    const first = order.find((p) => classOf(p) === wanted);
    if (first) round.push(first);
  }
  for (const position of order) {
    if (round.length >= EVAL_ROUND) break;
    if (!round.includes(position)) round.push(position);
  }
  return shuffled(round, random);
}

/** The positions answered so far: "solved" the right answer, "shown" another one. Synced like the marks of Mate in 2. */
export const EVAL_SEEN_KEY = 'ctg_eval_seen_v1';
/** The positions an account has answered today, for the free round of the day. Synced like the ones of Mate in 2. */
export const EVAL_TODAY_KEY = 'ctg_eval_today_v1';
export const EVAL_BEST_KEY = 'ctg_eval_best_v1';

export function loadEvalSeen(): MateProgress {
  try {
    return parseMateProgress(localStorage.getItem(EVAL_SEEN_KEY));
  } catch {
    return {};
  }
}

export function loadEvalToday(): MateToday | null {
  try {
    return parseToday(JSON.parse(localStorage.getItem(EVAL_TODAY_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

/** Notes an answer. The round a guest tries does not count as the round of the day of the account made after it. */
export function saveEvalAnswer(id: string, right: boolean, tier: Tier, day: string): void {
  try {
    const seen = loadEvalSeen();
    if (seen[id] !== 'solved') localStorage.setItem(EVAL_SEEN_KEY, JSON.stringify({ ...seen, [id]: right ? 'solved' : 'shown' }));
    if (tier !== 'guest') localStorage.setItem(EVAL_TODAY_KEY, JSON.stringify(withPlayed(loadEvalToday(), day, id)));
  } catch {
    // storage blocked: the round can be played all the same
  }
}

/** Whether another round may start: one to try for a guest, one a day with a free account, no limit with Premium. */
export function canStartRound(tier: Tier, seen: MateProgress, today: MateToday | null, day: string): boolean {
  const { most, per } = ACCESS[tier].evalRounds;
  const answered = per === 'day' ? playedOn(day, today).size : Object.keys(seen).length;
  return answered < most * EVAL_ROUND;
}

export function loadEvalBest(): number {
  try {
    const value = Number(localStorage.getItem(EVAL_BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.min(EVAL_MAX, Math.floor(value)) : 0;
  } catch {
    return 0;
  }
}

/** Stores the points of a whole round if they beat the best one so far. */
export function saveEvalBest(points: number): { best: number; isNewBest: boolean } {
  const before = loadEvalBest();
  if (points <= before) return { best: before, isNewBest: false };
  try {
    localStorage.setItem(EVAL_BEST_KEY, String(points));
  } catch {
    // storage blocked: the round still counts for this visit
  }
  return { best: points, isNewBest: true };
}
