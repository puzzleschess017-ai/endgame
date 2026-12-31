// Endless supply of puzzles that get harder one by one, for Streak, Survival and Sprint.
// The server builds the puzzles in batches (/api/puzzles/ladder); this class asks for the next
// batch before the current one runs out, so the player never waits between puzzles.
import type { Puzzle } from '../types';
import type { Motif } from './motifs';

/** How the puzzles of a run get harder: `streak` for Streak and Survival (utils/streak.ts), `sprint` for Sprint (utils/sprint.ts). */
export type LadderCurve = 'streak' | 'sprint';

export interface LadderBatchRequest {
  /** With a curve the rungs are the numbers of the puzzles in a run, not ratings. */
  curve?: LadderCurve;
  start: number;
  step: number;
  count: number;
  /** The same seed gives the same puzzles (utils/challenge.ts). */
  seed?: number;
  /** Only puzzles with this tactical motif. */
  motif?: Motif;
}

export type FetchLadderBatch = (request: LadderBatchRequest) => Promise<Puzzle[]>;

/** Same limit as the server (server/ladder.ts). */
export const LADDER_MAX_START = 3200;

export async function fetchLadderBatch({ curve, start, step, count, seed, motif }: LadderBatchRequest): Promise<Puzzle[]> {
  const response = await fetch(`/api/puzzles/ladder?${curve ? `curve=${curve}&` : ''}start=${start}&step=${step}&count=${count}${seed ? `&seed=${seed}` : ''}${motif ? `&motif=${motif}` : ''}`);
  if (!response.ok) {
    let message = `Could not load puzzles (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // keep the generic message
    }
    throw new Error(message);
  }
  const body = (await response.json()) as { puzzles?: Puzzle[] };
  return Array.isArray(body.puzzles) ? body.puzzles : [];
}

export interface LadderFeedOptions {
  curve?: LadderCurve;
  /** Rating of the first rung (with a curve: the number of the puzzle). */
  start: number;
  /** Rating added with every rung. */
  step: number;
  /** The last batch starts here at the latest; there are no harder puzzles. */
  maxStart?: number;
  /** So many puzzles of the first batch were played already. */
  skip?: number;
  /** Puzzles per request. */
  batchSize?: number;
  seed?: number;
  /** Ask for more when this many or fewer are left in the queue. */
  prefetchBelow?: number;
  fetchBatch?: FetchLadderBatch;
}

export class LadderFeed {
  private readonly curve: LadderCurve | undefined;
  private readonly step: number;
  private readonly maxStart: number;
  private skip: number;
  private readonly seed: number | undefined;
  private readonly batchSize: number;
  private readonly prefetchBelow: number;
  private readonly fetchBatch: FetchLadderBatch;
  private nextStart: number;
  private queue: Puzzle[] = [];
  private readonly seen = new Set<string>();
  private pending: Promise<void> | null = null;
  private exhausted = false;

  constructor(options: LadderFeedOptions) {
    this.curve = options.curve;
    this.nextStart = options.start;
    this.step = options.step;
    this.maxStart = options.maxStart ?? LADDER_MAX_START;
    this.skip = options.skip ?? 0;
    this.seed = options.seed;
    this.batchSize = options.batchSize ?? 30;
    this.prefetchBelow = options.prefetchBelow ?? 8;
    this.fetchBatch = options.fetchBatch ?? fetchLadderBatch;
  }

  /** The next, slightly harder puzzle, or null when the ladder has no more puzzles. */
  async next(): Promise<Puzzle | null> {
    if (this.queue.length === 0) {
      await this.load();
    }
    const puzzle = this.queue.shift() ?? null;
    if (this.queue.length <= this.prefetchBelow) {
      // Fire and forget: a failure here only matters if the queue really runs dry.
      this.load().catch(() => undefined);
    }
    return puzzle;
  }

  /** Loads the first batch so the first puzzle is ready when the run starts. */
  async prepare(): Promise<void> {
    if (this.queue.length === 0) await this.load();
  }

  get remaining(): number {
    return this.queue.length;
  }

  private load(): Promise<void> {
    if (this.pending) return this.pending;
    if (this.exhausted) return Promise.resolve();
    const request: LadderBatchRequest = {
      ...(this.curve ? { curve: this.curve } : {}),
      start: Math.min(this.nextStart, this.maxStart),
      step: this.step,
      count: this.batchSize,
      ...(this.seed ? { seed: this.seed } : {}),
    };
    const run = async () => {
      const batch = await this.fetchBatch(request);
      this.nextStart += this.batchSize * this.step;
      const fresh = batch.filter((puzzle) => !this.seen.has(puzzle.puzzleId));
      for (const puzzle of fresh) this.seen.add(puzzle.puzzleId);
      this.queue.push(...fresh.slice(this.skip));
      this.skip = 0;
      if (fresh.length === 0 || request.start >= this.maxStart) this.exhausted = true;
    };
    this.pending = run().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }
}
