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
}

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function parseLine(pgn: string): LineMove[] {
  const chess = new Chess();
  chess.loadPgn(pgn);
  return chess.history({ verbose: true }).map((m) => ({ from: m.from, to: m.to, san: m.san, ...(m.promotion ? { promotion: m.promotion } : {}) }));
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
  if (lesson.practice.pgn) raw.push({ title: 'The full line', pgn: lesson.practice.pgn });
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
    out.push({ id: `${slug}:${hash(key)}`, slug, title: r.title, side, moves: r.moves, text: lineText(r.moves) });
  });
  return out;
}

/** Without Premium only the first line of every opening can be trained. */
export function lineOpen(lines: OpeningLine[], lineId: string, premium: boolean): boolean {
  return premium || lines[0]?.id === lineId;
}
