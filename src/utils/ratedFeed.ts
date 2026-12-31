// The puzzles of Rated Puzzles: always close to the player's rating as it is now (or a step under or over it, as the player chose).
// They come a few at a time from the ladder of the server (/api/puzzles/ladder), and a player never gets one that was rated before.
import type { Puzzle } from '../types';
import { fetchLadderBatch, LADDER_MAX_START, type FetchLadderBatch } from './ladderFeed.ts';
import { isMotif, type Motif } from './motifs.ts';

/** How hard the puzzles are, seen from the player's rating. */
export const RATED_LEVELS = [
  { value: 'easier', label: 'Easier', shift: -200 },
  { value: 'mine', label: 'My level', shift: 0 },
  { value: 'harder', label: 'Harder', shift: 200 },
] as const;
export type RatedLevel = (typeof RATED_LEVELS)[number]['value'];

export interface RatedChoice {
  level: RatedLevel;
  /** One tactical motif, or every one. */
  motif?: Motif;
}

const CHOICE_KEY = 'ctg_rated_choice_v1';

/** What the player chose the last time on this device. */
export function loadRatedChoice(): RatedChoice {
  try {
    const saved = JSON.parse(localStorage.getItem(CHOICE_KEY) ?? '{}') as Partial<Record<keyof RatedChoice, unknown>> | null;
    const level = RATED_LEVELS.find((l) => l.value === saved?.level)?.value ?? 'mine';
    return isMotif(saved?.motif) ? { level, motif: saved.motif } : { level };
  } catch {
    return { level: 'mine' };
  }
}

export function saveRatedChoice(choice: RatedChoice): void {
  try {
    localStorage.setItem(CHOICE_KEY, JSON.stringify(choice));
  } catch {
    // Without storage the choice holds for this visit.
  }
}

/** Requests one after another while nothing new comes: around the rating first, then wider (a rare motif has few puzzles). */
const REQUESTS = [
  { below: 75, step: 30, count: 6 },
  { below: 150, step: 20, count: 16 },
  { below: 400, step: 20, count: 41 },
];
/** When the rating has moved so far since a puzzle was fetched, it is not played any more. */
export const MOVED_ON = 75;
/** There are hardly any puzzles under this rating. */
const LOWEST = 500;

export class RatedFeed {
  private queue: Array<{ puzzle: Puzzle; target: number }> = [];
  private pending: Promise<void> | null = null;
  private readonly shown = new Set<string>();
  private readonly rating: () => number;
  private readonly isRated: (id: string) => boolean;
  private readonly shift: number;
  private readonly motif: Motif | undefined;
  private readonly fetchBatch: FetchLadderBatch;
  private readonly random: () => number;

  constructor(options: { rating: () => number; isRated: (id: string) => boolean; choice?: RatedChoice; fetchBatch?: FetchLadderBatch; random?: () => number }) {
    this.rating = options.rating;
    this.isRated = options.isRated;
    this.shift = RATED_LEVELS.find((l) => l.value === options.choice?.level)?.shift ?? 0;
    this.motif = options.choice?.motif;
    this.fetchBatch = options.fetchBatch ?? fetchLadderBatch;
    this.random = options.random ?? Math.random;
  }

  /** The next puzzle, or null when the player has had all of this kind near this rating. */
  async next(): Promise<Puzzle | null> {
    let puzzle = this.take();
    // A request for the next ones may be on its way already.
    if (!puzzle && this.pending) {
      await this.pending.catch(() => undefined);
      puzzle = this.take();
    }
    for (let i = 0; !puzzle && i < REQUESTS.length; i++) {
      await this.load(REQUESTS[i]);
      puzzle = this.take();
    }
    // The one after it is fetched while this one is solved.
    if (puzzle && this.queue.length <= 2) this.load(REQUESTS[0]).catch(() => undefined);
    return puzzle;
  }

  /** A waiting puzzle that still fits; the others are dropped. */
  private take(): Puzzle | null {
    const target = this.target();
    this.queue = this.queue.filter((q) => this.isNew(q.puzzle) && Math.abs(q.target - target) <= MOVED_ON);
    const puzzle = this.queue.splice(Math.floor(this.random() * this.queue.length), 1)[0]?.puzzle ?? null;
    if (puzzle) this.shown.add(puzzle.puzzleId);
    return puzzle;
  }

  private isNew(puzzle: Puzzle): boolean {
    return !this.shown.has(puzzle.puzzleId) && !this.isRated(puzzle.puzzleId);
  }

  private target(): number {
    return Math.min(LADDER_MAX_START, Math.max(LOWEST, Math.round(this.rating() + this.shift)));
  }

  private load({ below, step, count }: (typeof REQUESTS)[number]): Promise<void> {
    this.pending ??= (async () => {
      const target = this.target();
      const batch = await this.fetchBatch({ start: Math.max(0, target - below), step, count, ...(this.motif ? { motif: this.motif } : {}) });
      for (const puzzle of batch) if (this.isNew(puzzle) && !this.queue.some((q) => q.puzzle.puzzleId === puzzle.puzzleId)) this.queue.push({ puzzle, target });
    })().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }
}
