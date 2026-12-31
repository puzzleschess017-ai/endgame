// Spot the Blunder: a position from a real game with two moves drawn on the board. One is fine, the other was really played and loses;
// the player says which. Rules, the choice of a round and what is saved (no React). The positions are in blunderPositions.ts, which
// only the page loads.
import { playedOn, type MateProgress, type MateToday, parseMateProgress, parseToday, withPlayed } from '../matein2/progress.ts';
import { ACCESS, type Tier } from './access.ts';

export interface BlunderPosition {
  /** The puzzle on Lichess that begins with this blunder. */
  id: string;
  /** Before the blunder: the player to move is the one who can go wrong. */
  fen: string;
  bad: string;
  good: string;
  /** How the blunder is punished, the opponent's move first ("d5c7"). */
  line: string[];
  /** Of the puzzle: how hard the punishment is to see. */
  rating: number;
}

/** A position in a round: which of the two moves is drawn first is by chance. */
export interface BlunderQuestion extends BlunderPosition {
  /** The first one blue, the second one yellow. */
  moves: [string, string];
}

export const BLUNDER_ROUND = 10;
/** Less than for an evaluation: of two moves, one is right by chance half of the time. */
export const BLUNDER_XP = 5;

function shuffled<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * The positions of a round, from easy to hard: one from every tenth of the list, which is in the order of the ratings. New ones first;
 * those already seen come back only when there is no new one left in that tenth.
 */
export function pickRound(all: BlunderPosition[], seen: ReadonlySet<string>, random: () => number = Math.random): BlunderQuestion[] {
  const sorted = [...all].sort((a, b) => a.rating - b.rating);
  return Array.from({ length: BLUNDER_ROUND }, (_, i) => {
    const part = shuffled(sorted.slice(Math.floor((i * sorted.length) / BLUNDER_ROUND), Math.floor(((i + 1) * sorted.length) / BLUNDER_ROUND)), random);
    const position = part.find((p) => !seen.has(p.id)) ?? part[0];
    return { ...position, moves: random() < 0.5 ? [position.bad, position.good] : [position.good, position.bad] };
  });
}

/** The positions answered so far: "solved" the right answer, "shown" the wrong one. Synced like the marks of Mate in 2. */
export const BLUNDER_SEEN_KEY = 'ctg_blunder_seen_v1';
/** The positions an account has answered today, for the free round of the day. */
export const BLUNDER_TODAY_KEY = 'ctg_blunder_today_v1';
export const BLUNDER_BEST_KEY = 'ctg_blunder_best_v1';

export function loadBlunderSeen(): MateProgress {
  try {
    return parseMateProgress(localStorage.getItem(BLUNDER_SEEN_KEY));
  } catch {
    return {};
  }
}

export function loadBlunderToday(): MateToday | null {
  try {
    return parseToday(JSON.parse(localStorage.getItem(BLUNDER_TODAY_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

/** Notes an answer. The round a guest tries does not count as the round of the day of the account made after it. */
export function saveBlunderAnswer(id: string, right: boolean, tier: Tier, day: string): void {
  try {
    const seen = loadBlunderSeen();
    if (seen[id] !== 'solved') localStorage.setItem(BLUNDER_SEEN_KEY, JSON.stringify({ ...seen, [id]: right ? 'solved' : 'shown' }));
    if (tier !== 'guest') localStorage.setItem(BLUNDER_TODAY_KEY, JSON.stringify(withPlayed(loadBlunderToday(), day, id)));
  } catch {
    // storage blocked: the round can be played all the same
  }
}

/** Whether another round may start: one to try for a guest, one a day with a free account, no limit with Premium. */
export function canStartRound(tier: Tier, seen: MateProgress, today: MateToday | null, day: string): boolean {
  const { most, per } = ACCESS[tier].blunderRounds;
  const answered = per === 'day' ? playedOn(day, today).size : Object.keys(seen).length;
  return answered < most * BLUNDER_ROUND;
}

export function loadBlunderBest(): number {
  try {
    const value = Number(localStorage.getItem(BLUNDER_BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.min(BLUNDER_ROUND, Math.floor(value)) : 0;
  } catch {
    return 0;
  }
}

/** Stores the right answers of a whole round if they beat the best one so far. */
export function saveBlunderBest(right: number): { best: number; isNewBest: boolean } {
  const before = loadBlunderBest();
  if (right <= before) return { best: before, isNewBest: false };
  try {
    localStorage.setItem(BLUNDER_BEST_KEY, String(right));
  } catch {
    // storage blocked: the round still counts for this visit
  }
  return { best: right, isNewBest: true };
}
