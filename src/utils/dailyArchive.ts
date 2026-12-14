// The archive of daily puzzles: one page per past day (/daily/2026-12-07) with the position and its solution, and
// an index of every day (/daily/archive). Today's puzzle stays out until tomorrow, so its answer is not given away.
import { Chess } from 'chess.js';

/** The first day of the archive: the daily puzzle started then. */
export const ARCHIVE_START = '2026-12-01';
export const ARCHIVE_INDEX_PATH = '/daily/archive';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-08" (UTC) for a date. */
export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** True for a real calendar day from ARCHIVE_START up to yesterday (UTC). */
export function isArchiveDay(day: string, now: Date = new Date()): boolean {
  if (!DAY.test(day)) return false;
  const parsed = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || utcDay(parsed) !== day) return false;
  return day >= ARCHIVE_START && day < utcDay(now);
}

/** Every archive day, the newest first. */
export function archiveDays(now: Date = new Date()): string[] {
  const days: string[] = [];
  const cursor = new Date(`${ARCHIVE_START}T00:00:00Z`);
  const today = utcDay(now);
  while (utcDay(cursor) < today) {
    days.push(utcDay(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days.reverse();
}

export function archivePath(day: string): string {
  return `/daily/${day}`;
}

/** The day of an archive address ("/daily/2026-12-07" → "2026-12-07"), or null. */
export function archiveDayOf(path: string): string | null {
  const match = /^\/daily\/(\d{4}-\d{2}-\d{2})\/?$/.exec(path);
  return match ? match[1] : null;
}

/** "7 December 2026" */
export function formatDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function archiveTitle(day: string): string {
  return `Daily Chess Puzzle, ${formatDay(day)}: Mate in 2`;
}

/** The day before and after (null outside the archive). */
export function neighbourDays(day: string, now: Date = new Date()): { previous: string | null; next: string | null } {
  const shift = (by: number) => {
    const d = new Date(`${day}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + by);
    return utcDay(d);
  };
  const previous = shift(-1);
  const next = shift(1);
  return { previous: isArchiveDay(previous, now) ? previous : null, next: isArchiveDay(next, now) ? next : null };
}

export interface SolvedPuzzle {
  /** The position the player sees: after the opponent's first move. */
  fen: string;
  side: 'White' | 'Black';
  /** The opponent's move that starts the puzzle, then the solution, in chess notation (SAN). */
  opponentMove: string;
  solution: string[];
}

/** A Lichess puzzle (its FEN and UCI moves) as the player sees it, with the solution in SAN. */
export function solvePuzzle(fen: string, uciMoves: string[]): SolvedPuzzle {
  const chess = new Chess(fen);
  const play = (uci: string) =>
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: (uci[4] as 'q' | 'r' | 'b' | 'n' | undefined) ?? undefined }).san;
  const opponentMove = play(uciMoves[0]);
  const start = chess.fen();
  const side = chess.turn() === 'w' ? 'White' : 'Black';
  const solution = uciMoves.slice(1).map(play);
  return { fen: start, side, opponentMove, solution };
}

/** "1. Qxh7+ Rxh7 2. Nf7#" (or "1... Rh4+ 2. gxh4 Qf3#" when Black starts), numbered from the position's own move number. */
export function solutionLine(puzzle: SolvedPuzzle): string {
  const fields = puzzle.fen.split(' ');
  let number = Number(fields[5]) || 1;
  let white = fields[1] === 'w';
  const parts: string[] = [];
  puzzle.solution.forEach((san, i) => {
    if (white) parts.push(`${number}. ${san}`);
    else parts.push(i === 0 ? `${number}... ${san}` : san);
    if (!white) number += 1;
    white = !white;
  });
  return parts.join(' ');
}

const PIECE_NAMES: Record<string, string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const PIECE_ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];
const VALUES: Record<string, number> = { q: 9, r: 5, b: 3, n: 3, p: 1, k: 0 };

function plural(name: string, n: number): string {
  return n === 1 ? name : `${name}s`;
}

function listSquares(squares: string[]): string {
  if (squares.length <= 1) return squares.join('');
  return `${squares.slice(0, -1).join(', ')} and ${squares[squares.length - 1]}`;
}

/** "king on f5, rooks on e3 and e1, pawns on a2, b2 and d4": every piece of one side, in words. */
export function describeSide(fen: string, color: 'w' | 'b'): string {
  const board = new Chess(fen).board();
  const bySquare: Record<string, string[]> = {};
  for (const row of board) for (const cell of row) if (cell && cell.color === color) (bySquare[cell.type] ??= []).push(cell.square);
  return PIECE_ORDER.filter((type) => bySquare[type])
    .map((type) => `${plural(PIECE_NAMES[type], bySquare[type].length)} on ${listSquares(bySquare[type].sort())}`)
    .join(', ');
}

/** The material balance in plain words, from the side to play. */
export function materialLine(fen: string, side: 'White' | 'Black'): string {
  const board = new Chess(fen).board();
  let white = 0;
  let black = 0;
  for (const row of board) for (const cell of row) if (cell) (cell.color === 'w' ? (white += VALUES[cell.type]) : (black += VALUES[cell.type]));
  const mine = side === 'White' ? white : black;
  const theirs = side === 'White' ? black : white;
  if (mine === theirs) return 'Material is level.';
  const diff = Math.abs(mine - theirs);
  return mine > theirs ? `${side} is ahead by ${diff} ${plural('point', diff)} of material.` : `${side} is behind by ${diff} ${plural('point', diff)} of material, so the mate has to come from activity, not material.`;
}

/** Each move of the solution explained in a sentence: which piece goes where, what it takes, and why the reply is forced. */
export function explainSolution(puzzle: SolvedPuzzle): string[] {
  const chess = new Chess(puzzle.fen);
  const lines: string[] = [];
  let number = Number(puzzle.fen.split(' ')[5]) || 1;
  for (const san of puzzle.solution) {
    const mover = chess.turn();
    const label = mover === 'w' ? `${number}. ${san}` : `${number}... ${san}`;
    const move = chess.move(san);
    const piece = PIECE_NAMES[move.piece];
    let text = `the ${piece} on ${move.from} goes to ${move.to}`;
    if (move.captured) text += `, taking the ${PIECE_NAMES[move.captured]}`;
    if (move.promotion) text += ` and becomes a ${PIECE_NAMES[move.promotion]}`;
    if (chess.isCheckmate()) text += ', and it is checkmate: the king is in check and has no square to go to';
    else if (chess.inCheck()) {
      const replies = chess.moves().length;
      text += replies === 1 ? ' with check, and the opponent has only one legal reply' : ` with check, and the opponent has ${replies} legal replies`;
    } else if (mover !== (puzzle.side === 'White' ? 'w' : 'b')) {
      text += ', the best defence';
    } else text += ', a quiet move that sets up the mate';
    lines.push(`${label}: ${text}.`);
    if (mover === 'b') number += 1;
  }
  return lines;
}
