// "Challenge a friend" (Puzzle Sprint and Puzzle Streak). Everything is in the link: /sprint?vs=k3f9a2-3-14 is the seed of
// the run (the server builds the same puzzles from it, server/ladder.ts), the minutes and the score to beat. Nothing is
// stored on the server and nobody needs an account. The link carries no name: the friend knows who sent it.

export type ChallengeMode = 'sprint' | 'streak';

export interface Challenge {
  mode: ChallengeMode;
  seed: number;
  /** Only in Sprint. */
  minutes?: 3 | 5;
  /** The score to beat. */
  score: number;
}

export const MAX_SEED = 2147483647;
const MAX_SCORE = 999;

export function newSeed(random: () => number = Math.random): number {
  return 1 + Math.floor(random() * (MAX_SEED - 1));
}

export function encodeChallenge(c: Challenge): string {
  return [c.seed.toString(36), ...(c.mode === 'sprint' ? [c.minutes ?? 3] : []), c.score].join('-');
}

/** Reads the value of ?vs=; null when it is missing, damaged or of the other mode. */
export function decodeChallenge(mode: ChallengeMode, value: unknown): Challenge | null {
  if (typeof value !== 'string') return null;
  const m = (mode === 'sprint' ? /^([0-9a-z]{1,6})-([35])-(\d{1,3})$/ : /^([0-9a-z]{1,6})()-(\d{1,3})$/).exec(value);
  if (!m) return null;
  const seed = parseInt(m[1], 36);
  const score = Number(m[3]);
  if (seed < 1 || seed > MAX_SEED || score < 1 || score > MAX_SCORE) return null;
  return mode === 'sprint' ? { mode, seed, minutes: m[2] === '5' ? 5 : 3, score } : { mode, seed, score };
}

/** The challenge in the address of this page, if there is one. */
export function challengeFromAddress(mode: ChallengeMode): Challenge | null {
  if (typeof window === 'undefined') return null;
  return decodeChallenge(mode, new URLSearchParams(window.location.search).get('vs'));
}

export type Outcome = 'win' | 'draw' | 'loss';

export function outcomeOf(mine: number, theirs: number): Outcome {
  return mine > theirs ? 'win' : mine === theirs ? 'draw' : 'loss';
}

// The runs of this browser: a challenge counts the first time only (the second time the answers are known), and the
// sender who opens the own link sees that it is the own one.
export const PLAYED_KEY = 'ctg_challenge_runs_v1';
const KEEP = 60;

interface PlayedRun {
  key: string;
  score: number;
  /** Played from the link of a friend; otherwise a run of one's own. */
  friend: boolean;
}

export function runKey(c: Pick<Challenge, 'mode' | 'seed' | 'minutes'>): string {
  return `${c.mode}-${c.seed.toString(36)}${c.mode === 'sprint' ? `-${c.minutes ?? 3}` : ''}`;
}

function loadPlayed(): PlayedRun[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PLAYED_KEY) ?? '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((r): r is PlayedRun => typeof r?.key === 'string' && typeof r?.score === 'number' && typeof r?.friend === 'boolean');
  } catch {
    return [];
  }
}

export function playedRun(c: Challenge): PlayedRun | null {
  return loadPlayed().find((r) => r.key === runKey(c)) ?? null;
}

export function savePlayedRun(c: Pick<Challenge, 'mode' | 'seed' | 'minutes'>, score: number, friend: boolean): void {
  const runs = loadPlayed();
  if (runs.some((r) => r.key === runKey(c))) return;
  try {
    localStorage.setItem(PLAYED_KEY, JSON.stringify([{ key: runKey(c), score, friend }, ...runs].slice(0, KEEP)));
  } catch {
    // storage blocked: the challenge can be played again
  }
}

const NAMES: Record<ChallengeMode, string> = { sprint: 'Puzzle Sprint', streak: 'Puzzle Streak' };

/** The message that goes with the link. */
export function challengeMessage(c: Challenge): string {
  return c.mode === 'sprint'
    ? `Puzzle Sprint, ${c.minutes} minutes. My score: ${c.score}. You get the same puzzles. Can you beat me?`
    : `Puzzle Streak. My score: ${c.score} in a row. You get the same puzzles. Can you beat me?`;
}

/** What the friend sends back. */
export function resultMessage(c: Challenge, mine: number): string {
  const name = NAMES[c.mode];
  const outcome = outcomeOf(mine, c.score);
  if (outcome === 'win') return `${name}: I win ${mine} : ${c.score}!`;
  if (outcome === 'draw') return `${name}: a draw, ${mine} : ${c.score}.`;
  return `${name}: you win ${c.score} : ${mine}.`;
}

/** What the preview of a sent link says (server/seo.ts). */
export function challengePreview(c: Challenge): { title: string; description: string } {
  return {
    title: `Can you beat ${c.score}? ${NAMES[c.mode]} | Chess Tactics Guide`,
    description:
      c.mode === 'sprint'
        ? `Your friend's score is ${c.score} in ${c.minutes} minutes. You get the same puzzles, free and without an account.`
        : `Your friend's score is ${c.score} in a row. You get the same puzzles, free and without an account.`,
  };
}
