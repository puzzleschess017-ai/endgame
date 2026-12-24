// What kind of winning move a missed tactic from the player's own games was, in a word for the list once it is solved: a
// fork, a check, a capture, a promotion. Read from the position and the right move alone (no engine), so it stays simple:
// what does not fit any of these is just a "winning move".
import { Chess, type Square } from 'chess.js';

export type MissedKind = 'fork' | 'promotion' | 'capture' | 'check' | 'move';

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/**
 * `fen`: the position before the opponent's move; `opponentMove` and `rightMove` in UCI ("e2e4", "e7e8q").
 * A fork: after the right move the piece that moved attacks two enemy pieces worth more than a pawn each (the king
 * counts), and is not itself taken for less.
 */
export function missedKind(fen: string, opponentMove: string, rightMove: string): MissedKind {
  let chess: Chess;
  try {
    chess = new Chess(fen);
    chess.move({ from: opponentMove.slice(0, 2), to: opponentMove.slice(2, 4), promotion: opponentMove[4] });
  } catch {
    return 'move';
  }
  let move;
  try {
    move = chess.move({ from: rightMove.slice(0, 2), to: rightMove.slice(2, 4), promotion: rightMove[4] });
  } catch {
    return 'move';
  }
  if (move.promotion) return 'promotion';
  const to = move.to as Square;
  const me = move.color;
  const enemy = me === 'w' ? 'b' : 'w';
  const myValue = VALUE[move.piece];
  // The enemy pieces the moved piece attacks now: the squares it could take on if it were its turn again.
  const targets = chess
    .board()
    .flat()
    .filter((sq): sq is NonNullable<typeof sq> => !!sq && sq.color === enemy && VALUE[sq.type] > 1)
    .filter((sq) => chess.attackers(sq.square, me).includes(to));
  const safe = !chess.isAttacked(to, enemy) || targets.some((t) => t.type === 'k') || myValue <= 3;
  if (targets.length >= 2 && safe && targets.some((t) => t.type === 'k' || VALUE[t.type] >= myValue || !chess.isAttacked(t.square, enemy)))
    return 'fork';
  if (move.captured) return 'capture';
  if (chess.inCheck()) return 'check';
  return 'move';
}

export const MISSED_LABEL: Record<MissedKind, string> = {
  fork: 'Missed fork',
  promotion: 'Missed promotion',
  capture: 'Missed capture',
  check: 'Missed check',
  move: 'Missed winning move',
};
