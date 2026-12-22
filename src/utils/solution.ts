// The line of a puzzle as positions on the board, for "Show solution", and the address that opens it in Board Analysis.
import { Chess } from 'chess.js';
import type { Key } from 'chessground/types';
import { applyUciMove } from './chessHelpers.ts';
import type { Puzzle } from '../types.ts';

export interface SolutionPosition {
  fen: string;
  lastMove?: [Key, Key];
  turnColor: 'white' | 'black';
  check: boolean;
}

type Line = Pick<Puzzle, 'fen' | 'moves'>;

const position = (chess: Chess, uci?: string): SolutionPosition => ({
  fen: chess.fen(),
  lastMove: uci ? [uci.slice(0, 2) as Key, uci.slice(2, 4) as Key] : undefined,
  turnColor: chess.turn() === 'w' ? 'white' : 'black',
  check: chess.inCheck(),
});

/** The starting position and the one after each move; [1] is where the player's part begins. */
export function solutionPositions(puzzle: Line): SolutionPosition[] {
  const chess = new Chess(puzzle.fen);
  const out = [position(chess)];
  for (const uci of puzzle.moves) {
    if (!applyUciMove(chess, uci)) break;
    out.push(position(chess, uci));
  }
  return out;
}

export function analysisLink(puzzle: Line): string {
  const chess = new Chess(puzzle.fen);
  // The first move is the opponent's: the player has the other colour.
  const side = chess.turn() === 'w' ? 'black' : 'white';
  for (const uci of puzzle.moves) if (!applyUciMove(chess, uci)) break;
  return `/analysis?pgn=${encodeURIComponent(chess.pgn())}&side=${side}`;
}
