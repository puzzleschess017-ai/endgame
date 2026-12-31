// The position on the board before a run starts. Each mode has one of its own that always stays the same, and the
// six differ, so Woodpecker, Puzzle Streak, Puzzle Survival, Puzzle Sprint, the daily puzzle and Review do not look alike. (Blindfold starts with an empty board.)
// All are ordinary positions that are not over: both kings, the side to move is not in check.
export type PreviewMode = 'woodpecker' | 'streak' | 'survival' | 'sprint' | 'daily' | 'review' | 'rated';

export const PREVIEW_BY_MODE: Readonly<Record<PreviewMode, string>> = {
  // a rook ending, the kind of position Woodpecker trains
  woodpecker: '2r3k1/5pp1/p3p2p/1p6/1P2P3/P4P2/5KPP/3R4 w - - 0 1',
  // an open Sicilian middlegame
  streak: 'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5',
  // the Italian game
  // the Scotch game, before a Puzzle Sprint
  survival: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
  sprint: 'r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4',
  // the Ruy Lopez, while the daily puzzle loads
  daily: 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
  // the Caro-Kann, before Rated Puzzles
  rated: 'rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3',
  // the Queen's Gambit Declined, while the review waits to start
  review: 'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4',
};

/** The position the board of a mode shows while it waits for a run to start. */
export function previewFen(mode: PreviewMode): string {
  return PREVIEW_BY_MODE[mode];
}
