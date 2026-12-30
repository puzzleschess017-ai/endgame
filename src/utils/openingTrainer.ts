// The opening trainer: the lines of the opening lessons (src/theory/openings.ts), learned move by move and reviewed
// with spaced repetition. A line is played from the side of the opening (White for an opening, Black for a defence);
// the other side's moves are played for you. Played without a mistake, a line comes back after 1, 3, 7, 14 and 30 days;
// with a mistake it starts again from tomorrow. Saved in the browser and on the account (src/sync/data.ts).

import { Chess } from 'chess.js';
import type { Lesson } from '../theory/types';

export {
  OPENING_PROGRESS_KEY,
  OPENING_PROGRESS_EVENT,
  OPENING_STEPS,
  LEARNED_AFTER_DAYS,
  OPENING_LEARN_XP,
  OPENING_REVIEW_XP,
  parseOpeningProgress,
  mergeOpeningProgress,
  afterPlaying,
  lineState,
  loadOpeningProgress,
  saveOpeningProgress,
} from './openingProgress.ts';
export type { LineProgress, OpeningProgress, LineState } from './openingProgress.ts';

export interface LineMove {
  from: string;
  to: string;
  san: string;
  promotion?: string;
}

export interface OpeningLine {
  /** Stable: the lesson's slug and a hash of the moves. */
  id: string;
  slug: string;
  /** The heading of the lesson section the line comes from ("Two Knights: the sharp line"). */
  title: string;
  side: 'white' | 'black';
  moves: LineMove[];
  /** "1.e4 e5 2.Nf3 Nc6 3.Bc4" */
  text: string;
  /** The position at its end. */
  fen: string;
}

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function parseLine(pgn: string): LineMove[] {
  const chess = new Chess();
  chess.loadPgn(pgn);
  return chess.history({ verbose: true }).map((m) => ({ from: m.from, to: m.to, san: m.san, ...(m.promotion ? { promotion: m.promotion } : {}) }));
}

/** The game after these moves. */
export function positionAfter(moves: LineMove[]): Chess {
  const chess = new Chess();
  for (const { from, to, promotion } of moves) chess.move({ from, to, promotion });
  return chess;
}

/** "1.e4 e5 2.Nf3" */
export function lineText(moves: LineMove[]): string {
  return moves.map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${m.san}` : m.san)).join(' ');
}

/**
 * The lines of a lesson: the moves of every diagram and of the practice line, without the ones that are only the
 * start of a longer line (that one covers them), in the order of the lesson.
 */
export function linesOf(lesson: Lesson): OpeningLine[] {
  return linesFromPgns(lesson.slug, lesson.kind === 'Defence' ? 'black' : 'white', lessonLineItems(lesson));
}

/** The lines of a lesson as PGNs with their titles: every diagram with moves, then the practice line. */
export function lessonLineItems(lesson: Lesson): Array<{ title: string; pgn: string }> {
  const raw: Array<{ title: string; pgn: string }> = [];
  for (const section of lesson.sections) {
    if (section.diagram?.pgn) raw.push({ title: section.heading, pgn: section.diagram.pgn });
  }
  if (lesson.practice.pgn) raw.push({ title: lesson.practice.line ?? 'The full line', pgn: lesson.practice.pgn });
  return raw;
}

/** Lines from PGNs, without copies and without the ones that are only the start of a longer line (that one covers them). */
export function linesFromPgns(slug: string, side: 'white' | 'black', items: Array<{ title: string; pgn: string }>): OpeningLine[] {
  const raw = items.map((r) => ({ title: r.title, moves: parseLine(r.pgn) }));
  const keys = raw.map((r) => r.moves.map((m) => m.san).join(' '));
  const out: OpeningLine[] = [];
  raw.forEach((r, i) => {
    const key = keys[i];
    // Too short to train (no move of the side being trained after the first), a copy, or the start of a longer line.
    if (r.moves.length < 2) return;
    if (keys.some((other, j) => j !== i && (other === key ? j < i : other.startsWith(`${key} `)))) return;
    out.push({ id: `${slug}:${hash(key)}`, slug, title: r.title, side, moves: r.moves, text: lineText(r.moves), fen: positionAfter(r.moves).fen() });
  });
  return out;
}

/** When a line comes back, from the day it is due ("2026-12-30"). */
export function reviewText(due: string, now: Date): string {
  const [y, m, d] = due.split('-').map(Number);
  const days = Math.round((new Date(y, m - 1, d).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000);
  return `Next review: ${days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}`;
}

/** Without an account only the first line of every opening can be trained; `all`: every one of them. */
export function lineOpen(lines: OpeningLine[], lineId: string, all: boolean): boolean {
  return all || lines[0]?.id === lineId;
}
