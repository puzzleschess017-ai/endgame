/** The four rating bands; `mixed` takes puzzles from all of them. */
export type RatingBand = 'easy' | 'medium' | 'hard' | 'expert';
export type Difficulty = RatingBand | 'mixed';

export type PuzzleCountOption = 5 | 20 | 50 | 100 | 200 | 300 | 500 | 1000;

/** 2 is the trial of a guest only (utils/access.ts). */
export type CycleCountOption = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface Puzzle {
  puzzleId: string;
  fen: string;
  moves: string[];
  rating: number;
  ratingDeviation: number;
  popularity: number;
  themes: string[];
  numMoves: number;
  /** Other last moves that are right as well, UCI (puzzles from the player's own games). */
  alternatives?: string[];
}

/** How one puzzle went in one cycle: missed (a wrong move or the arrow) and the time it took. */
export interface PuzzleAttempt {
  id: string;
  failed: boolean;
  ms: number;
}

export interface CycleResult {
  cycleNumber: number;
  correct: number;
  incorrect: number;
  totalTimeMs: number;
  accuracy: number;
  completedAt: number;
  /** Per puzzle, kept for the latest cycle only (sessions saved earlier have none). */
  attempts?: PuzzleAttempt[];
}

/** Where a Woodpecker set comes from: puzzles of every kind, or real endgames only. */
export type PuzzleMode = 'classic' | 'endgame';

export interface TrainingConfig {
  puzzleCount: PuzzleCountOption;
  totalCycles: CycleCountOption;
  /** Missing in sessions saved before Classic existed, which were all endgame sets. */
  puzzleMode?: PuzzleMode;
  difficulty: Difficulty;
  /** One tactical motif (a Lichess theme, src/utils/motifs.ts); missing = every motif. */
  motif?: string;
}

export type SessionStatus = 'training' | 'cycle_complete' | 'all_complete';

export interface TrainingSession {
  id: string;
  config: TrainingConfig;
  puzzles: Puzzle[];
  currentCycle: number;
  currentPuzzleIndex: number;
  cycleCorrect: number;
  cycleIncorrect: number;
  cycleElapsedMs: number;
  puzzleElapsedMs: number;
  currentPuzzleFailed: boolean;
  status: SessionStatus;
  cycleResults: CycleResult[];
  /** The puzzles of the running cycle that are done. */
  cycleAttempts?: PuzzleAttempt[];
  /** A run made of puzzles picked by "Practise these". */
  review?: boolean;
  /** A set made of the chances missed in the player's own games (From Your Games). */
  own?: boolean;
  /**
   * For a review: the run it was started from. That run waits here, untouched, and comes back when the review
   * ends, so a review is never part of its cycles.
   */
  resume?: TrainingSession;
}

export interface DatabaseStats {
  totalPuzzles: number;
  dbSizeBytes: number;
  byDifficulty: Record<RatingBand, number>;
  byTheme: Record<string, number>;
}

export type BoardTheme = 'green' | 'brown' | 'maple' | 'blue' | 'ocean' | 'teal' | 'purple' | 'grey' | 'pink';

export type PieceSet = 'merida' | 'cburnett' | 'chessnut' | 'celtic' | 'spatial' | 'fantasy' | 'mpchess' | 'papercut' | 'rhosgfx';

export interface AppearanceSettings {
  boardSize: number;
  boardTheme: BoardTheme;
  pieceSet: PieceSet;
}

