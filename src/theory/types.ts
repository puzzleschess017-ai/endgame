// What a theory lesson is made of. Endgame lessons (src/theory/endgames.ts) and opening lessons
// (src/theory/openings.ts) share it, and one page component (src/pages/theory/TheoryPage.tsx) shows both.

export interface Diagram {
  fen: string;
  caption: string;
  /** Arrows drawn on the board, as [from, to] squares. */
  arrows?: Array<[string, string]>;
  /** The moves that lead to the position (opening lessons), for the opening trainer. */
  pgn?: string;
}

export interface Section {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  diagram?: Diagram;
}

export type LessonKind = 'Win' | 'Draw' | 'Technique' | 'Opening' | 'Defence' | 'Principles' | 'Tactic';

export interface Lesson {
  slug: string;
  /** Page heading and link text. */
  title: string;
  /** One or two sentences for the index card. */
  summary: string;
  /** The heading of the group of cards it is shown under on the index page (one of the collection's `groups`). */
  group: string;
  /** What the lesson is about: a result to know, a technique to carry out, or an opening to play. */
  kind: LessonKind;
  intro: string[];
  sections: Section[];
  /**
   * What the "practise this" button opens in Board Analysis: a position, or (with `pgn`) a line of moves that
   * can be stepped through. The position is where the line ends. `line`: the name of these moves in the Opening Trainer, where
   * no diagram of the lesson has them too.
   */
  practice: { fen: string; label: string; pgn?: string; line?: string };
  /** The endgame of the Endgame Trainer (its id in src/utils/endgameTrainer.ts) that plays this lesson out against Stockfish. */
  trainer?: string;
  /** Overrides the collection's training links and practice text for this lesson. */
  training?: { links: Array<{ href: string; label: string }>; text: string };
  /** Slugs of lessons to read next (of the same collection). */
  related: string[];
}

/** A set of lessons with one index page: /endgames, /openings or /tactics. */
export interface TheoryCollection {
  base: string;
  /** "Endgame theory": the first words of the breadcrumb and the link back to the index. */
  name: string;
  /** "All endgame lessons" */
  allLabel: string;
  lessons: Lesson[];
  /** The groups of the index page, in the order they are shown. */
  groups: string[];
  bySlug: (slug: string) => Lesson | undefined;
  forPath: (pathname: string) => Lesson | undefined;
  pathFor: (slug: string) => string;
  index: { title: string; heading: string; intro: string };
  /** The text above the "practise this" buttons. */
  practiceText: string;
  /** Endgame lessons also point to the Woodpecker endgame puzzles. */
  woodpecker: boolean;
  /** Training pages the "practise this" box links to besides Board Analysis (tactics: the puzzle modes). */
  training?: Array<{ href: string; label: string }>;
  /** Hide the Board Analysis button: the page sends readers straight to the training links. */
  trainingOnly?: boolean;
}
