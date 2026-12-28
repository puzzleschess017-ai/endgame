// The computer opponent of "Play vs Computer": Stockfish in a Web Worker, made weaker on the lower levels
// (Skill Level, a shallow search and, on the first two levels, now and then a random legal move).
import { Chess } from 'chess.js';
import { defaultWorkerFactory, type EngineWorker, type WorkerFactory } from './client.ts';
import { parseBestMove, parseInfo, type EngineLine } from './uci.ts';

export interface BotLevel {
  level: number;
  /** About how strong it plays, for the label. */
  rating: number;
  /** Stockfish "Skill Level", 0 to 20. */
  skill: number;
  /** How deep it searches. */
  depth: number;
  /** Longest think, in milliseconds. */
  movetime: number;
  /** Chance (0 to 1) of playing a random legal move instead (beginner levels). */
  randomChance: number;
}

export const BOT_LEVELS: readonly BotLevel[] = [
  { level: 1, rating: 400, skill: 0, depth: 1, movetime: 100, randomChance: 0.4 },
  { level: 2, rating: 700, skill: 1, depth: 2, movetime: 150, randomChance: 0.2 },
  { level: 3, rating: 1000, skill: 4, depth: 3, movetime: 200, randomChance: 0 },
  { level: 4, rating: 1300, skill: 7, depth: 5, movetime: 300, randomChance: 0 },
  { level: 5, rating: 1600, skill: 10, depth: 7, movetime: 400, randomChance: 0 },
  { level: 6, rating: 1900, skill: 13, depth: 9, movetime: 600, randomChance: 0 },
  { level: 7, rating: 2200, skill: 16, depth: 12, movetime: 900, randomChance: 0 },
  { level: 8, rating: 2700, skill: 20, depth: 18, movetime: 1500, randomChance: 0 },
];

/** The settings of a level; a level outside 1-8 is brought into that range. */
export function botLevel(level: number): BotLevel {
  const n = Math.min(BOT_LEVELS.length, Math.max(1, Math.round(Number.isFinite(level) ? level : 1)));
  return BOT_LEVELS[n - 1];
}

/** A random legal move as "e2e4" (with the promotion piece), or null when there is none. */
export function randomMove(fen: string, random: () => number = Math.random): string | null {
  const moves = new Chess(fen).moves({ verbose: true });
  if (moves.length === 0) return null;
  const move = moves[Math.min(moves.length - 1, Math.floor(random() * moves.length))];
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

/** The UCI commands that make the engine think about `fen` at `level`. `deep`: for the whole time of the level, however deep it gets. */
export function thinkCommands(fen: string, level: BotLevel, deep = false): string[] {
  return [`setoption name Skill Level value ${level.skill}`, `position fen ${fen}`, `go depth ${deep ? 60 : level.depth} movetime ${level.movetime}`];
}

/** What the engine thinks of a position: its move and the score for the side to move (null: a random move, or no score). */
export interface Thought {
  move: string | null;
  /** In centipawns; a forced mate counts as 10000 minus the moves to it. */
  score: number | null;
}

const scoreOf = (line: EngineLine | null): number | null =>
  line === null ? null : line.mate !== null ? (line.mate > 0 ? 10000 - line.mate : -10000 - line.mate) : line.cp;

export class ChessBot {
  private worker: EngineWorker | null = null;
  private ready: Promise<void> | null = null;
  private disposed = false;
  private waiters: Array<(line: string) => boolean> = [];
  /** Bumped by `cancel()`: an answer for an older request is thrown away. */
  private request = 0;
  private busy: Promise<void> = Promise.resolve();
  /** The last best line the engine has given in the search that is running. */
  private line: EngineLine | null = null;

  constructor(
    private readonly factory: WorkerFactory = defaultWorkerFactory,
    private readonly random: () => number = Math.random,
  ) {}

  /** Starts the worker and waits until the engine is ready. Safe to call again. */
  start(): Promise<void> {
    if (!this.ready) {
      this.ready = this.boot().catch((error) => {
        this.ready = null;
        throw error;
      });
    }
    return this.ready;
  }

  private async boot(): Promise<void> {
    const worker = await this.factory();
    if (this.disposed) {
      worker.terminate();
      return;
    }
    this.worker = worker;
    worker.onmessage = (event) => {
      const line = String(event.data).trim();
      this.line = parseInfo(line) ?? this.line;
      this.waiters = this.waiters.filter((waiter) => !waiter(line));
    };
    worker.onerror = () => {
      this.waiters = [];
    };
    this.worker.postMessage('uci');
    await this.waitFor((line) => line === 'uciok');
    this.worker.postMessage('setoption name MultiPV value 1');
    this.worker.postMessage('isready');
    await this.waitFor((line) => line === 'readyok');
  }

  private waitFor(match: (line: string) => boolean, timeoutMs = 60000): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('The engine did not answer.')), timeoutMs);
      this.waiters.push((line) => {
        if (!match(line)) return false;
        clearTimeout(timer);
        resolve(line);
        return true;
      });
    });
  }

  /**
   * The move of the computer in `fen` ("e2e4", "e7e8q"), or null when it has none or the request was cancelled.
   * Requests run one after the other.
   */
  async move(fen: string, levelNumber: number): Promise<string | null> {
    return (await this.think(fen, levelNumber))?.move ?? null;
  }

  /** The same with the score of the position; null when the request was cancelled. `deep`: see `thinkCommands`. */
  async think(fen: string, levelNumber: number, deep = false): Promise<Thought | null> {
    const id = ++this.request;
    const level = botLevel(levelNumber);
    const run = this.busy.then(async () => {
      if (id !== this.request || this.disposed) return null;
      if (level.randomChance > 0 && this.random() < level.randomChance) return { move: randomMove(fen, this.random), score: null };
      await this.start();
      if (!this.worker || id !== this.request) return null;
      this.line = null;
      const answer = this.waitFor((line) => line.startsWith('bestmove'));
      for (const command of thinkCommands(fen, level, deep)) this.worker.postMessage(command);
      const move = parseBestMove(await answer);
      return id === this.request ? { move, score: scoreOf(this.line) } : null;
    });
    this.busy = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  /** Forgets the move being thought about (a new game, a takeback). */
  cancel(): void {
    this.request++;
    this.worker?.postMessage('stop');
  }

  dispose(): void {
    this.disposed = true;
    this.request++;
    this.waiters = [];
    this.worker?.terminate();
    this.worker = null;
  }
}
