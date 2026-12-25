// The Endgame Trainer (/endgame-trainer): the endgames everybody has to know, played out against Stockfish. "Win" ends with
// checkmate; "draw" ends with a draw on the board or after holding out long enough. Every position is checked with the engine:
// the goal can be reached against the best play (endgameTrainer.test.ts keeps the rules of each position in order).
import { Chess } from 'chess.js';
import type { MateProgress } from '../matein2/progress.ts';

export interface Endgame {
  id: string;
  title: string;
  fen: string;
  player: 'white' | 'black';
  goal: 'win' | 'draw';
  /** One line of help before the start. */
  tip: string;
  /** The lesson about it in Endgames Theory (/endgames/<slug>). */
  lesson: string;
}

/** Easy first. */
export const ENDGAME_LIST: Endgame[] = [
  { id: 'queen-mate', title: 'Queen and king vs king', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', player: 'white', goal: 'win', tip: 'Shrink the box with the queen, then bring your king. Watch out for stalemate.', lesson: 'king-and-queen-vs-king' },
  { id: 'rook-mate', title: 'Rook and king vs king', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', player: 'white', goal: 'win', tip: 'The rook cuts the king off. Your own king has to help.', lesson: 'king-and-rook-vs-king' },
  { id: 'pawn-win', title: 'King and pawn: win it', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Lead the pawn with your king, then promote and give mate.', lesson: 'king-and-pawn-opposition' },
  { id: 'pawn-draw', title: 'King and pawn: hold it', fen: '8/8/8/4k3/4P3/4K3/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Stay in front of the pawn and take the opposition.', lesson: 'king-and-pawn-opposition' },
  { id: 'wrong-bishop', title: 'The wrong bishop', fen: '6k1/8/6K1/7P/8/8/8/5B2 b - - 0 1', player: 'black', goal: 'draw', tip: 'The bishop does not cover h8. Your king belongs in that corner.', lesson: 'wrong-colored-bishop' },
  { id: 'lucena', title: 'Lucena: win with the rook', fen: '3K4/3P1k2/8/8/8/8/r7/4R3 w - - 0 1', player: 'white', goal: 'win', tip: 'Build a bridge: the rook goes to the fourth rank.', lesson: 'lucena-position' },
  { id: 'philidor', title: 'Philidor: hold with the rook', fen: '4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the rook on the sixth rank. When the pawn moves there, check from behind.', lesson: 'philidor-position' },
  { id: 'queen-pawn', title: 'Queen vs pawn on the seventh', fen: '8/8/7K/3Q4/8/8/3p4/2k5 w - - 0 1', player: 'white', goal: 'win', tip: 'Give checks until the king blocks its own pawn, then bring your king closer.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'two-bishops', title: 'Two bishops mate', fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', player: 'white', goal: 'win', tip: 'The bishops make a wall side by side. Drive the king into a corner.', lesson: 'two-bishops-mate' },
  { id: 'bishop-knight', title: 'Bishop and knight mate', fen: '7k/5K2/8/8/8/8/4B3/6N1 w - - 0 1', player: 'white', goal: 'win', tip: 'Mate is only possible in a corner of the bishop’s colour.', lesson: 'bishop-and-knight-mate' },
];

/** Holding a draw for this many of your own moves is enough. */
export const HOLD_MOVES = 20;
export const ENDGAME_XP = 30;
export const ENDGAME_STORAGE_KEY = 'ctg_endgames_v1';

export type EndgameState = 'playing' | 'done' | 'failed';

/** How the game stands for the player. `moves`: how many moves the player has made. */
export function endgameState(chess: Chess, endgame: Pick<Endgame, 'player' | 'goal'>, moves: number): EndgameState {
  if (chess.isCheckmate()) {
    const winner = chess.turn() === 'w' ? 'black' : 'white';
    return winner === endgame.player ? 'done' : 'failed';
  }
  if (chess.isDraw()) return endgame.goal === 'draw' ? 'done' : 'failed';
  if (endgame.goal === 'draw' && moves >= HOLD_MOVES) return 'done';
  return 'playing';
}

export function loadEndgames(): MateProgress {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(ENDGAME_STORAGE_KEY) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as MateProgress) : {};
  } catch {
    return {};
  }
}

/** Marks an endgame as done; true when it is the first time. */
export function saveEndgame(id: string): boolean {
  const saved = loadEndgames();
  if (saved[id] === 'solved') return false;
  try {
    localStorage.setItem(ENDGAME_STORAGE_KEY, JSON.stringify({ ...saved, [id]: 'solved' }));
  } catch {
    // storage unavailable: it counts for this visit only
  }
  return true;
}
