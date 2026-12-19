// The openings of the opening trainer: every opening lesson (src/theory/openings.ts), with its lines, and more
// openings that have no lesson yet, only lines to train. Each line is checked by chess.js when it is built.
import { OPENING_LESSONS, openingPath } from '../theory/openings.ts';
import { linesFromPgns, linesOf, type OpeningLine } from './openingTrainer.ts';

export interface TrainerOpening {
  slug: string;
  /** The lesson title, or the name of an opening without a lesson. */
  title: string;
  /** One of the groups of the opening lessons (OPENINGS.groups). */
  group: string;
  side: 'white' | 'black';
  lines: OpeningLine[];
  /** The lesson page, when there is one. */
  lessonPath?: string;
}

const OPEN = 'Open games: 1.e4 e5';
const E4 = 'Answers to 1.e4';
const D4 = '1.d4 and flank openings';

/** Openings without a lesson: a name, the side you play and two lines each. */
const MORE: Array<{ slug: string; title: string; group: string; side: 'white' | 'black'; lines: Array<{ title: string; pgn: string }> }> = [
  {
    slug: 'vienna-game',
    title: 'Vienna Game',
    group: OPEN,
    side: 'white',
    lines: [
      { title: 'Vienna Gambit', pgn: '1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Nf3 Be7 6. d4 O-O 7. Bd3' },
      { title: 'Quiet line', pgn: '1. e4 e5 2. Nc3 Nf6 3. Bc4 Bc5 4. d3 d6 5. f4 Nc6 6. Nf3' },
    ],
  },
  {
    slug: 'kings-gambit',
    title: "King's Gambit",
    group: OPEN,
    side: 'white',
    lines: [
      { title: "King's Gambit Accepted", pgn: '1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 g4 5. Ne5 Nf6 6. Bc4 d5 7. exd5 Bd6 8. d4' },
      { title: "King's Gambit Declined", pgn: '1. e4 e5 2. f4 Bc5 3. Nf3 d6 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2' },
    ],
  },
  {
    slug: 'evans-gambit',
    title: 'Evans Gambit',
    group: OPEN,
    side: 'white',
    lines: [
      { title: 'Evans Gambit Accepted', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O' },
      { title: 'Evans Gambit Declined', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bb6 5. a4 a6 6. Nc3 Nf6 7. Nd5' },
    ],
  },
  {
    slug: 'petrov-defense',
    title: 'Petrov Defence',
    group: OPEN,
    side: 'black',
    lines: [
      { title: 'Main line', pgn: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 Nc6 7. O-O Be7' },
      { title: 'Steinitz line', pgn: '1. e4 e5 2. Nf3 Nf6 3. d4 Nxe4 4. Bd3 d5 5. Nxe5 Nd7 6. Nxd7 Bxd7 7. O-O Bd6' },
    ],
  },
  {
    slug: 'pirc-defense',
    title: 'Pirc Defence',
    group: E4,
    side: 'black',
    lines: [
      { title: 'Austrian Attack', pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 5. Nf3 O-O 6. Bd3 Na6' },
      { title: 'Classical line', pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Nf3 Bg7 5. Be2 O-O 6. O-O c6' },
    ],
  },
  {
    slug: 'alekhine-defense',
    title: 'Alekhine Defence',
    group: E4,
    side: 'black',
    lines: [
      { title: 'Modern line', pgn: '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. Nf3 Bg4 5. Be2 e6 6. O-O Be7' },
      { title: 'Exchange line', pgn: '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. c4 Nb6 5. exd6 cxd6 6. Nc3 g6' },
    ],
  },
  {
    slug: 'slav-defense',
    title: 'Slav Defence',
    group: D4,
    side: 'black',
    lines: [
      { title: 'Main line', pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4' },
      { title: 'Exchange line', pgn: '1. d4 d5 2. c4 c6 3. cxd5 cxd5 4. Nc3 Nf6 5. Bf4 Nc6 6. e3 Bf5' },
    ],
  },
  {
    slug: 'grunfeld-defense',
    title: 'Grünfeld Defence',
    group: D4,
    side: 'black',
    lines: [
      { title: 'Exchange line', pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 c5' },
      { title: 'Quiet line', pgn: '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Bf4 O-O 6. e3 c5' },
    ],
  },
  {
    slug: 'queens-indian-defense',
    title: "Queen's Indian Defence",
    group: D4,
    side: 'black',
    lines: [
      { title: 'Main line', pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Ba6 5. b3 Bb4+ 6. Bd2 Be7' },
      { title: 'Classical line', pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Be7 6. O-O O-O 7. Nc3 Ne4' },
    ],
  },
  {
    slug: 'dutch-defense',
    title: 'Dutch Defence',
    group: D4,
    side: 'black',
    lines: [
      { title: 'Leningrad', pgn: '1. d4 f5 2. g3 Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6' },
      { title: 'Stonewall', pgn: '1. d4 f5 2. c4 Nf6 3. g3 e6 4. Bg2 d5 5. Nf3 c6 6. O-O Bd6' },
    ],
  },
  {
    slug: 'catalan-opening',
    title: 'Catalan Opening',
    group: D4,
    side: 'white',
    lines: [
      { title: 'Closed Catalan', pgn: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O dxc4 7. Qc2 a6 8. Qxc4 b5 9. Qc2 Bb7' },
      { title: 'Open Catalan', pgn: '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 dxc4 5. Nf3 c5 6. O-O Nc6 7. Qa4' },
    ],
  },
  {
    slug: 'reti-opening',
    title: 'Réti Opening',
    group: D4,
    side: 'white',
    lines: [
      { title: 'Quiet line', pgn: '1. Nf3 d5 2. c4 e6 3. g3 Nf6 4. Bg2 Be7 5. O-O O-O 6. b3 c5 7. Bb2 Nc6' },
      { title: 'Advance line', pgn: '1. Nf3 d5 2. c4 d4 3. e3 Nc6 4. exd4 Nxd4 5. Nxd4 Qxd4 6. Nc3' },
    ],
  },
];

/** Every opening of the trainer: the lessons first, then the openings without a lesson, in the order of the groups. */
export const TRAINER_OPENINGS: TrainerOpening[] = [
  ...OPENING_LESSONS.map((lesson) => ({
    slug: lesson.slug,
    title: lesson.title,
    group: lesson.group,
    side: (lesson.kind === 'Defence' ? 'black' : 'white') as 'white' | 'black',
    lines: linesOf(lesson),
    lessonPath: openingPath(lesson.slug),
  })),
  ...MORE.map((o) => ({ slug: o.slug, title: o.title, group: o.group, side: o.side, lines: linesFromPgns(o.slug, o.side, o.lines) })),
];

export function trainerOpening(slug: string): TrainerOpening | undefined {
  return TRAINER_OPENINGS.find((o) => o.slug === slug);
}
