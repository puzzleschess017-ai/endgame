// Where the lines of the opening trainer come from: the diagrams of every opening lesson (src/theory/openings.ts), and more lines for
// some of them. chess.js plays every one of them, which took a phone more than a second, so the page does not do it: the
// script scripts/build-opening-lines.ts writes the result into openingLines.ts. Run it after a change here or in the lessons
// (npx tsx scripts/build-opening-lines.ts); a test says when it was forgotten.
import { OPENING_LESSONS } from '../theory/openings.ts';
import type { Lesson } from '../theory/types';
import { lessonLineItems, linesFromPgns, parseLine, positionAfter, type LineMove, type OpeningLine } from './openingTrainer.ts';


/** Up to here the first picture of a lesson shows the opening itself, and not one of its lines. */
const FIRST_MOVES = 8;

/** The moves of the first picture of the lesson or, when that one is far into a line, the moves all the lines begin with. */
function startOf(lesson: Lesson, lines: OpeningLine[]): LineMove[] {
  const pgn = lesson.sections.find((s) => s.diagram?.pgn)?.diagram?.pgn;
  const first = pgn ? parseLine(pgn) : [];
  if (first.length > 0 && first.length <= FIRST_MOVES) return first;
  const { moves } = lines[0];
  const until = moves.findIndex((m, i) => lines.some((line) => line.moves[i]?.san !== m.san));
  return until < 0 ? moves : moves.slice(0, until);
}

/**
 * More lines for every opening, after its own ones (so the first, free line stays the same). None of them is the start
 * of a line already there, so no line a player has trained disappears.
 */
const MORE_LINES: Record<string, Array<{ title: string; pgn: string }>> = {
  'italian-game': [
    { title: 'Quiet line', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Be7 5. O-O O-O 6. Re1 d6 7. c3' },
    { title: 'Central break', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3' },
  ],
  'ruy-lopez': [
    { title: 'Exchange line', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6 5. O-O f6 6. d4 exd4 7. Nxd4 c5 8. Nb3' },
    { title: 'Marshall Attack', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O 8. c3 d5 9. exd5 Nxd5 10. Nxe5 Nxe5 11. Rxe5 c6 12. d4' },
  ],
  'sicilian-defense': [
    { title: 'Najdorf Variation', pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bg5 e6 7. f4 Be7' },
    { title: 'Alapin Variation', pgn: '1. e4 c5 2. c3 Nf6 3. e5 Nd5 4. d4 cxd4 5. Nf3 Nc6 6. cxd4 d6' },
  ],
  'french-defense': [
    { title: 'Tarrasch Variation', pgn: '1. e4 e6 2. d4 d5 3. Nd2 c5 4. exd5 Qxd5 5. Ngf3 cxd4 6. Bc4 Qd6 7. O-O Nf6' },
    { title: 'Exchange line', pgn: '1. e4 e6 2. d4 d5 3. exd5 exd5 4. Bd3 Bd6 5. Nf3 Nf6 6. O-O O-O' },
  ],
  'caro-kann-defense': [
    { title: 'Exchange line', pgn: '1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6 6. Bf4 Bg4' },
    { title: 'Panov Attack', pgn: '1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nf6 5. Nc3 e6 6. Nf3 Be7' },
  ],
  'queens-gambit': [
    { title: 'Exchange line', pgn: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 Be7 6. e3 c6 7. Bd3' },
    { title: 'Albin Countergambit', pgn: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. Nf3 Nc6 5. g3 Be6 6. Nbd2' },
  ],
  'scotch-game': [
    { title: 'Scotch Gambit', pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4 Nf6 5. e5 d5 6. Bb5 Ne4 7. Nxd4' },
  ],
  'scandinavian-defense': [
    { title: 'Modern line', pgn: '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd6 4. d4 Nf6 5. Nf3 a6 6. g3 Bg4' },
    { title: 'Portuguese Gambit', pgn: '1. e4 d5 2. exd5 Nf6 3. d4 Bg4 4. f3 Bf5 5. Bb5+ Nbd7 6. c4 e6' },
  ],
  'london-system': [
    { title: 'Against the fianchetto', pgn: '1. d4 Nf6 2. Bf4 g6 3. e3 Bg7 4. Nf3 O-O 5. Be2 d6 6. h3' },
  ],
  'kings-indian-defense': [
    { title: 'Sämisch Variation', pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. f3 O-O 6. Be3 e5 7. d5 c6' },
    { title: 'Fianchetto line', pgn: '1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nbd7 7. Nc3 e5' },
    { title: 'Four Pawns Attack', pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. f4 O-O 6. Nf3 c5 7. d5 e6' },
  ],
  'nimzo-indian-defense': [
    { title: 'Sämisch Variation', pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. a3 Bxc3+ 5. bxc3 c5 6. f3 d5 7. cxd5 Nxd5' },
    { title: 'Queenside fianchetto', pgn: '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 b6 5. Bd3 Bb7 6. Nf3 O-O 7. O-O d5' },
  ],
  'english-opening': [
    { title: 'Four Knights', pgn: '1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 Bb4 5. Bg2 O-O 6. O-O e4 7. Ng5' },
    { title: 'Mikenas Attack', pgn: '1. c4 Nf6 2. Nc3 e6 3. e4 d5 4. e5 d4 5. exf6 dxc3 6. bxc3 Qxf6 7. d4' },
  ],
};

/** "e2e4:e4 e7e5:e5" */
const pack = (moves: LineMove[]) => moves.map((m) => `${m.from}${m.to}${m.promotion ?? ''}:${m.san}`).join(' ');

/** The text of openingLines.ts. */
export function openingLinesFile(): string {
  const rows = OPENING_LESSONS.flatMap((lesson) => {
    const lines = linesFromPgns(lesson.slug, lesson.kind === 'Defence' ? 'black' : 'white', [...lessonLineItems(lesson), ...(MORE_LINES[lesson.slug] ?? [])]);
    const start = startOf(lesson, lines);
    return [[lesson.slug, '', positionAfter(start).fen(), pack(start)], ...lines.map((line) => [line.id, line.title, line.fen, pack(line.moves)])].map((row) => row.join('|'));
  });
  if (rows.some((row) => row.split('|').length !== 4 || /[`$\\]/.test(row))) throw new Error('A title that does not fit in the file');
  return [
    '// Written by scripts/build-opening-lines.ts from trainerOpeningsSource.ts: do not change it by hand.',
    '// First the opening with the moves of its picture, then its lines: the id, the title, the last position, the moves.',
    'export const OPENING_ROWS = `',
    ...rows,
    '`;',
    '',
  ].join('\n');
}
