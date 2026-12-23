// Chess legends: a short biography of a great player and their most beautiful games, each with a board to step
// through the moves and notes at the key moments. The data (src/legends/<player>.ts) is shared by the page
// (src/pages/LegendsPage.tsx), the text the server writes for search engines (server/prerender.ts) and the page
// titles (server/seo.ts).

export interface LegendSection {
  heading: string;
  paragraphs: string[];
}

/** A note shown when the board reaches a move. `ply` counts the moves of both sides from 0 (White's first move). */
export interface GameNote {
  ply: number;
  /** The move at that ply, as in `moves` (a test checks it, so a note can never point at the wrong move). */
  san: string;
  text: string;
  /** One of the moments the game is famous for: marked in the move list. */
  key?: boolean;
}

export interface LegendGame {
  slug: string;
  white: string;
  black: string;
  /** "Bled 1959": where and when, for titles. */
  place: string;
  year: number;
  event: string;
  result: '1-0' | '0-1' | '1/2-1/2';
  opening: string;
  /** One line for cards and the page title: what the game is famous for. */
  headline: string;
  /** What tells this game apart in the page title, when the same two players have two games of one year without a number. */
  titleNote?: string;
  /** Search-result description (about 150 characters). */
  description: string;
  intro: string[];
  /** The moves in SAN, both sides, from the start position. */
  moves: string[];
  notes: GameNote[];
  /** The move whose position stands for the game on cards (usually the famous one). */
  featuredPly: number;
}

export interface Legend {
  slug: string;
  name: string;
  /** "Mikhail Tal (1936–1992)" style years. */
  born: string;
  died?: string;
  /** ISO dates for structured data. */
  birthDate: string;
  deathDate?: string;
  nickname?: string;
  /**
   * A portrait (a file in public/assets/legends/: not public/legends, which the server would take for the /legends page). Only a photo we may use: public domain or a free licence, with the
   * credit the licence asks for. Without one, the page shows the player's initials.
   */
  photo?: { src: string; credit: string };
  /**
   * The years as world champion (FIDE or classical title), first and last year of each reign, for the timeline of the
   * index page. Left out for a player who never held the title.
   */
  reign?: Array<[number, number]>;
  /** One or two sentences for the index card and the top of the page. */
  summary: string;
  description: string;
  facts: Array<{ label: string; value: string }>;
  sections: LegendSection[];
  games: LegendGame[];
}
