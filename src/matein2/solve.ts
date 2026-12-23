// The rules of a "mate in 2" problem: White's right first move, Black's defences, and the mate after each of them.
import { Chess, type Move } from 'chess.js';
import type { MatePosition } from './positions.ts';

export function startFen(position: MatePosition): string {
  const [pieces, castling] = position.setup.split(' ');
  return `${pieces} w ${castling ?? '-'} - 0 1`;
}

/** Every move that mates at once in this position ("Qg7#"). */
export function matesInOne(fen: string): string[] {
  // The short list of moves: the detailed one also writes the position after every move, which is many times slower.
  return new Chess(fen).moves().filter((san) => san.endsWith('#'));
}

export interface Defence {
  move: Move;
  /** The mates White has after it; none means that Black got away. */
  mates: string[];
}

/** What Black can answer after White's first move, each with the mates that follow. */
export function defences(fenAfterFirstMove: string): Defence[] {
  return new Chess(fenAfterFirstMove).moves({ verbose: true }).map((move) => ({ move, mates: matesInOne(move.after) }));
}

export type FirstMove =
  | { kind: 'right'; reply: Move }
  /** Black has a way out: the move that shows it. */
  | { kind: 'refuted'; reply: Move }
  /** Black has no move at all and is not in check. */
  | { kind: 'stalemate' };

/**
 * What happens after White's first move. After the right one Black plays a random defence, rather one with a single mate,
 * which is harder to find; after a wrong one Black plays a move that escapes.
 */
export function answerFirstMove(fenAfterFirstMove: string, random: () => number = Math.random): FirstMove {
  const all = defences(fenAfterFirstMove);
  if (all.length === 0) return { kind: 'stalemate' };
  const pick = (list: Defence[]) => list[Math.min(list.length - 1, Math.floor(random() * list.length))].move;
  const escapes = all.filter((d) => d.mates.length === 0);
  if (escapes.length > 0) return { kind: 'refuted', reply: pick(escapes) };
  const single = all.filter((d) => d.mates.length === 1);
  return { kind: 'right', reply: pick(single.length > 0 ? single : all) };
}

/** The whole solution: the mate after every defence, defences with the same mate together. */
export function solutionLines(position: MatePosition): Array<{ replies: string[]; mate: string }> {
  const chess = new Chess(startFen(position));
  chess.move(position.key);
  const lines = new Map<string, string[]>();
  for (const { move, mates } of defences(chess.fen())) {
    const mate = mates[0];
    if (!mate) continue;
    lines.set(mate, [...(lines.get(mate) ?? []), move.san]);
  }
  return [...lines].map(([mate, replies]) => ({ replies, mate }));
}
