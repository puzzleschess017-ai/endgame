// The Endgame Trainer (/endgame-trainer): the endgames everybody has to know, played out against Stockfish. "Win" ends with
// checkmate; "draw" ends with a draw on the board or after holding out long enough. Every position is checked with the Lichess
// tablebase (the two with more than 7 pieces, "breakthrough" and "distant-opposition", with Stockfish): the goal can be reached
// against the best play. endgameTrainer.test.ts keeps the rules of each position in order.
import { Chess } from 'chess.js';
import type { MateProgress } from '../matein2/progress.ts';

export type EndgameGroup = 'basic' | 'pawn' | 'queen' | 'rook' | 'minor';

export interface Endgame {
  id: string;
  group: EndgameGroup;
  /** The part of a chapter that has parts (the rook endgames). */
  part?: string;
  title: string;
  fen: string;
  player: 'white' | 'black';
  goal: 'win' | 'draw';
  /** One line of help before the start. */
  tip: string;
  /** The lesson about it in Endgame Theory (/endgames/<slug>), where there is one. */
  lesson?: string;
}

/** The chapters of the list. */
export const ENDGAME_GROUPS: ReadonlyArray<{ id: EndgameGroup; label: string }> = [
  { id: 'basic', label: 'Basic checkmates' },
  { id: 'pawn', label: 'Pawn endgames' },
  { id: 'queen', label: 'Queen endgames' },
  { id: 'rook', label: 'Rook endgames' },
  { id: 'minor', label: 'Minor piece endgames' },
];

/** Chapter by chapter, and in each one the easy ones first. */
export const ENDGAME_LIST: Endgame[] = [
  { id: 'queen-mate', group: 'basic', title: 'Queen and king vs king', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', player: 'white', goal: 'win', tip: 'Shrink the box with the queen, then bring your king. Watch out for stalemate.', lesson: 'king-and-queen-vs-king' },
  { id: 'two-rooks-mate', group: 'basic', title: 'Two rooks mate', fen: '8/8/8/4k3/8/8/8/R3K2R w - - 0 1', player: 'white', goal: 'win', tip: 'One rook guards a rank, the other gives check. Step by step the king goes to the edge.' },
  { id: 'queen-rook-mate', group: 'basic', title: 'Queen and rook mate', fen: '8/8/8/4k3/8/8/8/R2QK3 w - - 0 1', player: 'white', goal: 'win', tip: 'The same ladder as with two rooks, only faster. Watch out for stalemate.' },
  { id: 'rook-mate', group: 'basic', title: 'Rook and king vs king', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', player: 'white', goal: 'win', tip: 'The rook cuts the king off. Your own king has to help.', lesson: 'king-and-rook-vs-king' },
  { id: 'two-rooks-rook', group: 'basic', title: 'Two rooks vs rook', fen: '8/8/8/4k3/8/8/3r4/R5KR w - - 0 1', player: 'white', goal: 'win', tip: 'Offer a trade: one rook against none is a simple win.' },
  { id: 'two-bishops', group: 'basic', title: 'Two bishops mate', fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', player: 'white', goal: 'win', tip: 'The bishops make a wall side by side. Drive the king into a corner.', lesson: 'two-bishops-mate' },
  { id: 'bishop-knight', group: 'basic', title: 'Bishop and knight mate', fen: '7k/5K2/8/8/8/8/4B3/6N1 w - - 0 1', player: 'white', goal: 'win', tip: 'Mate is only possible in a corner of the bishop’s colour.', lesson: 'bishop-and-knight-mate' },
  { id: 'pawn-win', group: 'pawn', title: 'King and pawn: win it', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Lead the pawn with your king, then promote and give mate.', lesson: 'king-and-pawn-opposition' },
  { id: 'pawn-draw', group: 'pawn', title: 'King and pawn: hold it', fen: '8/8/8/4k3/4P3/4K3/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Stay in front of the pawn and take the opposition.', lesson: 'king-and-pawn-opposition' },
  { id: 'square', group: 'pawn', title: 'Rule of the square: hold it', fen: '8/8/8/5k2/P7/8/8/7K b - - 0 1', player: 'black', goal: 'draw', tip: 'Draw a square from the pawn to the last rank. Step into it and you catch the pawn.', lesson: 'rule-of-the-square' },
  { id: 'square-win', group: 'pawn', title: 'Rule of the square: win it', fen: '8/8/8/4p3/3k3P/8/8/6K1 w - - 0 1', player: 'white', goal: 'win', tip: 'The black king would catch the pawn, but its own pawn stands in the way.', lesson: 'rule-of-the-square' },
  { id: 'breakthrough', group: 'pawn', title: 'Pawn breakthrough', fen: '8/ppp5/8/PPP5/6k1/8/8/6K1 w - - 0 1', player: 'white', goal: 'win', tip: 'Start with the pawn in the middle. Give up two pawns and the third one gets through.' },
  { id: 'doubled-pawns', group: 'pawn', title: 'Doubled pawns', fen: '8/4k3/8/4K3/4P3/8/4P3/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The second pawn gives you a spare move when you need the opposition.', lesson: 'king-and-pawn-opposition' },
  { id: 'outside-pawn', group: 'pawn', title: 'The outside passed pawn', fen: '8/8/3k4/6p1/P2K2P1/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The far pawn draws the king away. Then your king takes the other pawn.' },
  { id: 'trebuchet', group: 'pawn', title: 'Trebuchet: win the pawn', fen: '8/8/8/2K1p3/4P1k1/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Whoever comes to the pawns too early loses. Take the longer way and come second.' },
  { id: 'trebuchet-hold', group: 'pawn', title: 'Trebuchet: hold it', fen: '8/8/8/1K2p3/4P1k1/8/8/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'The black king is faster to the pawns. Come back in time to guard your own.' },
  { id: 'active-king', group: 'pawn', title: 'The active king', fen: '6k1/8/8/3p4/3P1K2/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The king decides the game. Go to the pawn that cannot run away.', lesson: 'king-and-pawn-opposition' },
  { id: 'triangulation', group: 'pawn', title: 'Triangulation', fen: '8/2k5/p1P5/P2K4/8/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Lose a move: your king walks a triangle, the black king cannot do the same.' },
  { id: 'reti', group: 'pawn', title: 'The Réti manoeuvre', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'Walk along the diagonal: your king chases one pawn and comes closer to the other at the same time.', lesson: 'rule-of-the-square' },
  { id: 'keep-out', group: 'pawn', title: 'Keep the king out', fen: '8/p7/8/2K5/6k1/8/P7/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Take the pawn by the shortest way, then step out before the black king shuts you in.' },
  { id: 'split-pawns', group: 'pawn', title: 'Two split pawns: win', fen: '8/8/4k3/8/5P2/7P/1K6/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Your king is far away. Let the pawns guard each other: the black king can catch only one.' },
  { id: 'split-pawns-hold', group: 'pawn', title: 'Two split pawns: hold', fen: '8/3k4/8/4P3/2P5/8/8/6K1 b - - 0 1', player: 'black', goal: 'draw', tip: 'Attack the pawn in front and stay in the square of the other one.' },
  { id: 'distant-opposition', group: 'pawn', title: 'Distant opposition', fen: '8/k7/3p4/p2P1p2/P2P1P2/8/8/K7 w - - 0 1', player: 'white', goal: 'win', tip: 'The pawns are locked and only the kings move. Of your first steps, only one wins.', lesson: 'king-and-pawn-opposition' },
  { id: 'queen-pawn', group: 'queen', title: 'Queen vs pawn on the seventh', fen: '8/8/7K/3Q4/8/8/3p4/2k5 w - - 0 1', player: 'white', goal: 'win', tip: 'Give checks until the king blocks its own pawn, then bring your king closer.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-rook-pawn', group: 'queen', title: 'Queen vs rook pawn: hold it', fen: '7K/8/8/8/8/1Q6/p7/1k6 b - - 0 1', player: 'black', goal: 'draw', tip: 'Stand in the corner in front of your pawn. When the queen shuts you in, it is stalemate.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-bishop-pawn', group: 'queen', title: 'Queen vs bishop pawn: hold it', fen: '7K/8/8/8/8/1Q6/2p5/1k6 b - - 0 1', player: 'black', goal: 'draw', tip: 'Go into the corner: if the queen takes the pawn, it is stalemate.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-rook', group: 'queen', title: 'Queen vs rook', fen: '1k6/1r6/2K5/Q7/8/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Lose a move with the queen: the rook has to leave its king, and then a fork wins it.' },
  { id: 'lucena', group: 'rook', part: 'Rook and pawn', title: 'Lucena: win with the rook', fen: '3K4/3P1k2/8/8/8/8/r7/4R3 w - - 0 1', player: 'white', goal: 'win', tip: 'Build a bridge: the rook goes to the fourth rank.', lesson: 'lucena-position' },
  { id: 'philidor', group: 'rook', part: 'Rook and pawn', title: 'Philidor: hold with the rook', fen: '4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the rook on the sixth rank. When the pawn moves there, check from behind.', lesson: 'philidor-position' },
  { id: 'rook-behind', group: 'rook', part: 'Rook and pawn', title: 'Rook behind the passed pawn', fen: '8/r4k2/8/P7/8/4K3/8/R7 w - - 0 1', player: 'white', goal: 'win', tip: 'Your rook pushes the pawn from behind, the black rook is stuck in front of it. Bring your king.' },
  { id: 'frontal', group: 'rook', part: 'Rook and pawn', title: 'Frontal defence', fen: '3r4/8/5k2/8/2KP4/8/8/4R3 b - - 0 1', player: 'black', goal: 'draw', tip: 'The pawn is still far from the end, so the rook has room to check from the front.', lesson: 'philidor-position' },
  { id: 'back-rank', group: 'rook', part: 'Rook and pawn', title: 'Back-rank defence', fen: '1r4k1/R7/6K1/6P1/8/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Against a knight pawn the rook can wait on the back rank. Keep your king in front of the pawn.', lesson: 'philidor-position' },
  { id: 'kling-horwitz', group: 'rook', part: 'Rook and pawn', title: 'Kling and Horwitz defence', fen: '4k3/R7/4K3/4P3/8/8/8/4r3 b - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the rook behind the pawn and go with the king to the short side.', lesson: 'philidor-position' },
  { id: 'long-side', group: 'rook', part: 'Rook and pawn', title: 'Long side defence', fen: '8/1R1K2k1/4P3/8/8/8/8/r7 b - - 0 1', player: 'black', goal: 'draw', tip: 'The king stays on the short side. The rook works from the long side, far from the white king.', lesson: 'philidor-position' },
  { id: 'vancura', group: 'rook', part: 'Rook and pawn', title: 'Vancura defence', fen: 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Attack the pawn from the side. When the white king comes to guard it, give checks from the side.' },
  { id: 'rook-bishop-win', group: 'rook', part: 'Rook vs minor piece', title: 'Rook vs bishop: win it', fen: '8/5R2/8/8/8/3b2K1/8/6k1 w - - 0 1', player: 'white', goal: 'win', tip: 'The black king stands by the corner of its bishop’s colour. Threaten mate and the bishop runs out of squares.' },
  { id: 'rook-bishop', group: 'rook', part: 'Rook vs minor piece', title: 'Rook vs bishop: hold it', fen: '7k/1R6/6K1/8/2b5/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Stay in the corner that is not of your bishop’s colour.' },
  { id: 'rook-knight-win', group: 'rook', part: 'Rook vs minor piece', title: 'Rook vs knight: win it', fen: '3k4/8/8/8/4K2n/8/5R2/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The knight is far from its king. Keep them apart and close in on it.' },
  { id: 'rook-knight', group: 'rook', part: 'Rook vs minor piece', title: 'Rook vs knight: hold it', fen: '3k4/8/3K4/4n3/8/8/8/R7 b - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the knight close to your king.' },
  { id: 'rook-bishop-rook-win', group: 'rook', part: 'Rook and minor piece vs rook', title: 'Rook and bishop vs rook: win it', fen: '3k4/5R2/3K4/3B4/8/8/4r3/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The kings face each other. Threaten mate on both sides until the black rook has no good square.' },
  { id: 'rook-bishop-rook', group: 'rook', part: 'Rook and minor piece vs rook', title: 'Rook and bishop vs rook: hold it', fen: '4kr2/1R6/8/4K3/8/4B3/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Offer a trade of rooks. When your king is in danger, give checks.' },
  { id: 'rook-knight-rook', group: 'rook', part: 'Rook and minor piece vs rook', title: 'Rook and knight vs rook: hold it', fen: '4k3/7R/4K3/8/4N3/8/8/5r2 b - - 0 1', player: 'black', goal: 'draw', tip: 'Bring the king away from the edge and keep the rook active with checks.' },
  { id: 'knight-pawn', group: 'minor', title: 'Knight vs pawn: hold it', fen: '8/K7/5N2/8/8/2k5/3p4/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'A check wins the time you need to stop the pawn.' },
  { id: 'knight-rook-pawn', group: 'minor', title: 'Knight vs rook pawn: hold it', fen: '8/8/6K1/8/k2N4/p7/8/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'A knight is at its worst against a rook pawn. Look for the fork that saves you.' },
  { id: 'wrong-bishop', group: 'minor', title: 'The wrong bishop', fen: '6k1/8/6K1/7P/8/8/8/5B2 b - - 0 1', player: 'black', goal: 'draw', tip: 'The bishop does not cover h8. Your king belongs in that corner.', lesson: 'wrong-colored-bishop' },
  { id: 'bishop-pawn', group: 'minor', title: 'Bishop and pawn vs bishop', fen: '3K4/3P4/8/Bk6/5b2/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Drive the black bishop off the diagonal that stops the pawn.' },
  { id: 'bishop-vs-knight', group: 'minor', title: 'Bishop vs knight', fen: '8/n5k1/8/3KP3/4B3/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'A knight at the edge has few squares. Take them away with the bishop.' },
  { id: 'opposite-bishops', group: 'minor', title: 'Bishops of opposite colours', fen: '8/4kb2/8/3PP3/4KB2/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Block the pawns on a square that the white bishop cannot attack.' },
];

/** Holding a draw for this many of your own moves is enough. */
export const HOLD_MOVES = 20;
export const ENDGAME_XP = 30;
export const ENDGAME_STORAGE_KEY = 'ctg_endgames_v1';

export type EndgameState = 'playing' | 'done' | 'failed';

/** How the game stands for the player. `moves`: how many moves the player has made. */
export function endgameState(chess: Chess, endgame: Pick<Endgame, 'player' | 'goal'>, moves: number): EndgameState {
  if (chess.isCheckmate()) {
    const winner = chess.turn() === 'w' ? 'black' : 'white';
    return winner === endgame.player ? 'done' : 'failed';
  }
  if (chess.isDraw()) return endgame.goal === 'draw' ? 'done' : 'failed';
  if (endgame.goal === 'draw' && moves >= HOLD_MOVES) return 'done';
  return 'playing';
}

export function loadEndgames(): MateProgress {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(ENDGAME_STORAGE_KEY) ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as MateProgress) : {};
  } catch {
    return {};
  }
}

/** Marks an endgame as done; true when it is the first time. */
export function saveEndgame(id: string): boolean {
  const saved = loadEndgames();
  if (saved[id] === 'solved') return false;
  try {
    localStorage.setItem(ENDGAME_STORAGE_KEY, JSON.stringify({ ...saved, [id]: 'solved' }));
  } catch {
    // storage unavailable: it counts for this visit only
  }
  return true;
}
