// The openings of the opening trainer with their lines, as they stand in openingLines.ts (trainerOpeningsSource.ts says where they
// come from).
import { OPENING_LESSONS, openingPath } from '../theory/openings.ts';
import { OPENING_ROWS } from './openingLines.ts';
import { lineText, type LineMove, type OpeningLine } from './openingTrainer.ts';

export interface TrainerOpening {
  slug: string;
  /** The lesson title. */
  title: string;
  /** "Italian Game" for "The Italian Game: Quick Development and Attack". */
  name: string;
  /** One of the groups of the opening lessons (OPENINGS.groups). */
  group: string;
  side: 'white' | 'black';
  lines: OpeningLine[];
  /** The moves the opening is known by: its picture is the position after them. */
  start: LineMove[];
  startFen: string;
  /** The lesson page, when there is one. */
  lessonPath?: string;
}

const unpack = (text: string): LineMove[] =>
  text.split(' ').map((move) => {
    const [uci, san] = move.split(':');
    return { from: uci.slice(0, 2), to: uci.slice(2, 4), san, ...(uci[4] ? { promotion: uci[4] } : {}) };
  });

const ROWS = OPENING_ROWS.trim()
  .split('\n')
  .map((row) => row.split('|'));

/** Every opening of the trainer: the opening lessons, in their order. */
export const TRAINER_OPENINGS: TrainerOpening[] = OPENING_LESSONS.map((lesson) => {
  const side = lesson.kind === 'Defence' ? ('black' as const) : ('white' as const);
  const [, , startFen, start] = ROWS.find(([id]) => id === lesson.slug)!;
  return {
    slug: lesson.slug,
    title: lesson.title,
    name: lesson.title.split(':')[0].replace(/^The /, ''),
    group: lesson.group,
    side,
    lines: ROWS.filter(([id]) => id.startsWith(`${lesson.slug}:`)).map(([id, title, fen, moves]) => {
      const list = unpack(moves);
      return { id, slug: lesson.slug, title, side, moves: list, text: lineText(list), fen };
    }),
    start: unpack(start),
    startFen,
    lessonPath: openingPath(lesson.slug),
  };
});

/** All the lines, one opening after another. */
export const TRAINER_LINES: OpeningLine[] = TRAINER_OPENINGS.flatMap((opening) => opening.lines);

export function trainerOpening(slug: string): TrainerOpening | undefined {
  return TRAINER_OPENINGS.find((o) => o.slug === slug);
}

/** What is open on the page of the trainer. Nothing: all the openings; an opening: its lines; a line: that one is on the board. */
export interface OpeningPlace {
  opening?: TrainerOpening;
  line?: OpeningLine;
}

/** The place in the part of an address after the "?": "opening=italian-game" (the lessons link to it) or "opening=italian-game&line=1k2j3h". */
export function openingPlace(query: string): OpeningPlace {
  const asked = new URLSearchParams(query);
  const opening = trainerOpening(asked.get('opening') ?? '');
  return { opening, line: opening?.lines.find((line) => line.id === `${opening.slug}:${asked.get('line')}`) };
}

export function openingQuery({ opening, line }: OpeningPlace): string {
  if (line) return `opening=${line.id.replace(':', '&line=')}`;
  return opening ? `opening=${opening.slug}` : '';
}
