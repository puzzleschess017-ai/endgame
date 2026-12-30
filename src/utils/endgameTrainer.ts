// The Endgame Trainer (/endgame-trainer): the endgames everybody has to know, played out against Stockfish. "Win" ends with
// checkmate; "draw" ends with a draw on the board or after holding out long enough. Every position is checked with the Lichess
// tablebase (those with more than 7 pieces, such as "breakthrough" and the 4 vs 3 rook endgames, with Stockfish): the goal can be
// reached against the best play. endgameTrainer.test.ts keeps the rules of each position in order.
import { Chess } from 'chess.js';
import type { MateProgress } from '../matein2/progress.ts';

export type EndgameGroup = 'basic' | 'pawn' | 'queen' | 'rook' | 'minor';

export interface Endgame {
  id: string;
  group: EndgameGroup;
  title: string;
  fen: string;
  player: 'white' | 'black';
  goal: 'win' | 'draw';
  /** Won as soon as the player has a new queen that Black cannot take: what comes then is another endgame (queen vs rook). */
  until?: 'queen';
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

/** Chapter by chapter, in the order of the site owner. */
export const ENDGAME_LIST: Endgame[] = [
  { id: 'two-rooks', group: 'basic', title: 'Ladder checkmate with two rooks', fen: '8/8/8/3k4/8/8/8/RR4K1 w - - 0 1', player: 'white', goal: 'win', tip: 'One rook guards a rank, the other gives check on the next one, like on a ladder. When the king comes close to a rook, move it far away along the rank.', lesson: 'king-and-rook-vs-king' },
  { id: 'queen-mate', group: 'basic', title: 'Queen checkmate', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', player: 'white', goal: 'win', tip: 'Shrink the box with the queen, then bring your king. Watch out for stalemate.', lesson: 'king-and-queen-vs-king' },
  { id: 'rook-mate', group: 'basic', title: 'Rook checkmate', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', player: 'white', goal: 'win', tip: 'The rook cuts the king off. Your own king has to help.', lesson: 'king-and-rook-vs-king' },
  { id: 'two-bishops', group: 'basic', title: 'Two bishops checkmate', fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', player: 'white', goal: 'win', tip: 'The bishops make a wall side by side. Drive the king into a corner.', lesson: 'two-bishops-mate' },
  { id: 'bishop-knight', group: 'basic', title: 'Bishop and knight checkmate', fen: '7k/5K2/8/8/8/8/4B3/6N1 w - - 0 1', player: 'white', goal: 'win', tip: 'Mate is only possible in a corner of the bishop’s colour.', lesson: 'bishop-and-knight-mate' },
  { id: 'square-win', group: 'pawn', title: 'Rule of the square: win it', fen: '8/8/8/5k2/P7/8/8/7K w - - 0 1', player: 'white', goal: 'win', tip: 'Draw a square from the pawn to the last rank. If the black king cannot step into it, just push the pawn.', lesson: 'rule-of-the-square' },
  { id: 'square', group: 'pawn', title: 'Rule of the square: hold it', fen: '8/8/8/5k2/P7/8/8/7K b - - 0 1', player: 'black', goal: 'draw', tip: 'Draw a square from the pawn to the last rank. Step into it and you catch the pawn.', lesson: 'rule-of-the-square' },
  { id: 'direct-opposition', group: 'pawn', title: 'Direct opposition', fen: '8/8/3k4/8/4K3/3P4/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Put your king right opposite the black one, with one square between them. He has to step aside.', lesson: 'king-and-pawn-opposition' },
  { id: 'distant-opposition', group: 'pawn', title: 'Distant opposition', fen: '5k2/8/8/8/8/3P2K1/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Three squares between the kings on one file: that is the distant opposition. Take it with your first move. When the black king steps aside, walk past it.', lesson: 'king-and-pawn-opposition' },
  { id: 'diagonal-opposition', group: 'pawn', title: 'Diagonal opposition', fen: '8/4k3/8/8/2KP4/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'You cannot stand opposite the black king yet. Take the opposition on the diagonal first.', lesson: 'king-and-pawn-opposition' },
  { id: 'shouldering', group: 'pawn', title: 'Shouldering', fen: '8/p7/P3K3/8/8/2k5/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Go to the pawn, but on the way keep the black king out with your own king.' },
  { id: 'outflanking', group: 'pawn', title: 'Outflanking', fen: '8/8/5k2/8/3PK3/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The black king stands on one side. Go forward on the other side.', lesson: 'king-and-pawn-opposition' },
  { id: 'king-rook-pawn', group: 'pawn', title: 'King and rook pawn vs king', fen: '8/8/8/P2k4/1K6/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'With a pawn on the edge the corner saves you. Get in front of the pawn: White can never drive you out.', lesson: 'king-and-pawn-opposition' },
  { id: 'triangulation', group: 'pawn', title: 'Triangulation', fen: '2k5/8/p1P5/P2K4/8/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Lose a move: your king walks a triangle, the black king cannot do the same.', lesson: 'triangulation' },
  { id: 'trebuchet', group: 'pawn', title: 'Trebuchet zugzwang: win it', fen: '8/8/8/2K1p3/4P1k1/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Whoever comes to the pawns too early loses. Take the longer way and come second.' },
  { id: 'trebuchet-hold', group: 'pawn', title: 'Trebuchet opposition: hold it', fen: '8/8/8/1K2p3/4P1k1/8/8/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'The black king is faster to the pawns. Come back in time to guard your own.' },
  { id: 'breakthrough', group: 'pawn', title: 'Pawn breakthrough', fen: '8/ppp5/8/PPP5/6k1/8/8/6K1 w - - 0 1', player: 'white', goal: 'win', tip: 'Start with the pawn in the middle. Give up two pawns and the third one gets through.', lesson: 'pawn-breakthrough' },
  { id: 'doubled-pawns', group: 'pawn', title: 'Doubled pawns', fen: '8/4k3/8/4K3/4P3/8/4P3/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The second pawn gives you a spare move when you need the opposition.', lesson: 'king-and-pawn-opposition' },
  { id: 'two-pawns-king', group: 'pawn', title: 'King and two pawns vs king', fen: 'k7/P7/8/KP6/8/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Pawns on the edge are full of stalemate traps. Do not lock the black king in; at the right moment give up a pawn.', lesson: 'king-and-pawn-opposition' },
  { id: 'outside-pawn', group: 'pawn', title: 'Outside passed pawn', fen: '8/8/3k4/6p1/P2K2P1/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The far pawn draws the king away. Then your king takes the other pawn.' },
  { id: 'split-pawns', group: 'pawn', title: 'Two split pawns: win it', fen: '8/8/8/3k4/1P1P4/8/8/7K w - - 0 1', player: 'white', goal: 'win', tip: 'Your king is far away. Let the pawns guard each other: the black king can catch only one.' },
  { id: 'split-pawns-hold', group: 'pawn', title: 'Two split pawns: hold it', fen: '8/3k4/8/4P3/2P5/8/8/6K1 b - - 0 1', player: 'black', goal: 'draw', tip: 'Attack the pawn in front and stay in the square of the other one.' },
  { id: 'reti', group: 'pawn', title: 'Réti manoeuvre', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'Walk along the diagonal: your king chases one pawn and comes closer to the other at the same time.', lesson: 'reti-endgame' },
  { id: 'multitasking-king', group: 'pawn', title: 'Multitasking king', fen: '8/8/7p/1k1P4/3K4/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'One king, two jobs: help your pawn and stay close enough to stop the black one.' },
  { id: 'queen-bishop', group: 'queen', title: 'Queen vs bishop', fen: '8/8/4k3/4b3/8/8/3Q4/3K4 w - - 0 1', player: 'white', goal: 'win', tip: 'Bring your king closer and push the black king to the edge. Look for forks of king and bishop.' },
  { id: 'queen-knight', group: 'queen', title: 'Queen vs knight', fen: '8/8/3k4/3n4/8/8/8/3QK3 w - - 0 1', player: 'white', goal: 'win', tip: 'Your king has to help. Watch out for knight forks.' },
  { id: 'queen-rook', group: 'queen', title: 'Queen vs rook', fen: '1k6/1r6/2K5/Q7/8/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Lose a move with the queen: the rook has to leave its king, and then a fork wins it.', lesson: 'queen-vs-rook' },
  { id: 'queen-pawn', group: 'queen', title: 'Queen vs pawn on the seventh', fen: '8/8/7K/3Q4/8/8/3p4/2k5 w - - 0 1', player: 'white', goal: 'win', tip: 'Give checks until the king blocks its own pawn, then bring your king closer.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-rook-pawn', group: 'queen', title: 'Queen vs rook pawn', fen: '7K/8/8/8/8/1Q6/p7/1k6 b - - 0 1', player: 'black', goal: 'draw', tip: 'Stand in the corner in front of your pawn. When the queen shuts you in, it is stalemate.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-rook-pawn-win', group: 'queen', title: 'Queen vs rook pawn: close king', fen: '4Q3/8/8/8/4K3/8/p7/1k6 w - - 0 1', player: 'white', goal: 'win', tip: 'With your king this close it is a win. Give a few checks, bring the king closer, and give mate even if the pawn queens.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-bishop-pawn', group: 'queen', title: 'Queen vs bishop pawn', fen: '7K/8/8/8/8/1Q6/2p5/1k6 b - - 0 1', player: 'black', goal: 'draw', tip: 'Go into the corner: if the queen takes the pawn, it is stalemate.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-bishop-pawn-win', group: 'queen', title: 'Queen vs bishop pawn: close king', fen: '4Q3/8/8/1K6/8/8/2pk4/8 w - - 0 1', player: 'white', goal: 'win', tip: 'The corner trick does not save Black here, because your king is close. Come nearer with checks and look for mate.', lesson: 'queen-vs-pawn-on-the-seventh' },
  { id: 'queen-queen-pawn', group: 'queen', title: 'Queen vs queen and pawn', fen: '8/5k2/8/4KP2/8/8/2q5/Q7 b - - 0 1', player: 'black', goal: 'draw', tip: 'Keep your king in front of the pawn and give checks. Do not let White trade queens in a lost pawn endgame.' },
  { id: 'rook-pawn-win', group: 'rook', title: 'Rook vs pawn: win it', fen: 'K7/8/5k2/6p1/8/8/8/R7 w - - 0 1', player: 'white', goal: 'win', tip: 'Put the rook on the fifth rank: the black king cannot step over it to help its pawn. Then bring your own king.' },
  { id: 'rook-pawn-hold', group: 'rook', title: 'Rook vs pawn: hold it', fen: '8/8/8/4P3/4K3/2k5/8/7r w - - 0 1', player: 'white', goal: 'draw', tip: 'Go forward with your pawn, but on the way keep the black king out with your own king.' },
  { id: 'two-pawns-rook', group: 'rook', title: 'Two connected pawns vs rook', fen: '8/8/1PP5/8/5k2/8/2r5/6K1 w - - 0 1', player: 'white', goal: 'win', until: 'queen', tip: 'Two pawns side by side on the sixth rank beat a rook. Push the one that has no rook behind it, walk away from the checks and get a new queen.' },
  { id: 'rook-bishop', group: 'rook', title: 'Rook vs bishop', fen: '7k/1R6/6K1/8/2b5/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Stay in the corner that is not of your bishop’s colour.', lesson: 'rook-vs-bishop' },
  { id: 'rook-knight', group: 'rook', title: 'Rook vs knight', fen: '3k4/8/3K4/4n3/8/8/8/R7 b - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the knight close to your king.' },
  { id: 'rook-knight-rook', group: 'rook', title: 'Rook and knight vs rook', fen: '4k3/7R/4K3/8/4N3/8/8/5r2 b - - 0 1', player: 'black', goal: 'draw', tip: 'Bring the king away from the edge and keep the rook active with checks.' },
  { id: 'rook-bishop-rook', group: 'rook', title: 'Rook and bishop vs rook', fen: '4kr2/1R6/8/4K3/8/4B3/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Offer a trade of rooks. When your king is in danger, give checks.', lesson: 'rook-and-bishop-vs-rook' },
  { id: 'rook-behind', group: 'rook', title: 'Rook behind passed pawns', fen: '8/r4k2/8/P7/8/4K3/8/R7 w - - 0 1', player: 'white', goal: 'win', tip: 'Your rook pushes the pawn from behind, the black rook is stuck in front of it. Bring your king.' },
  { id: 'lucena', group: 'rook', title: 'Lucena position', fen: '3K4/3P1k2/8/8/8/8/r7/4R3 w - - 0 1', player: 'white', goal: 'win', tip: 'Build a bridge: the rook goes to the fourth rank.', lesson: 'lucena-position' },
  { id: 'philidor', group: 'rook', title: 'Philidor position', fen: '4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the rook on the sixth rank. When the pawn moves there, check from behind.', lesson: 'philidor-position' },
  { id: 'back-rank', group: 'rook', title: 'Back-rank defence', fen: '1r4k1/R7/6K1/6P1/8/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Waiting on the back rank is a draw only against a, b, g and h pawns: White has no room on the other side of the pawn. Against c, d, e and f pawns it loses.', lesson: 'philidor-position' },
  { id: 'safe-squares', group: 'rook', title: 'Safe squares', fen: 'R7/P5k1/8/8/8/4K3/8/r7 b - - 0 1', player: 'black', goal: 'draw', tip: 'Your king is safe only on g7 and h7. Keep the rook behind the pawn and check when the white king comes near.' },
  { id: 'king-before-pawn', group: 'rook', title: 'King in front of its rook pawn', fen: 'K7/P4k2/8/8/8/8/1r6/7R w - - 0 1', player: 'white', goal: 'win', tip: 'Your own king blocks the pawn. Bring the rook to b8, and the king gets out of the corner.' },
  { id: 'vancura', group: 'rook', title: 'Vancura position', fen: 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Attack the pawn from the side. When the white king comes to guard it, give checks from the side.', lesson: 'vancura-position' },
  { id: 'kling-horwitz', group: 'rook', title: 'Kling and Horwitz defence', fen: '4k3/R7/4K3/4P3/8/8/8/4r3 b - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the rook behind the pawn and go with the king to the short side.', lesson: 'philidor-position' },
  { id: 'long-side', group: 'rook', title: 'Long side defence', fen: '8/1R1K2k1/4P3/8/8/8/8/r7 b - - 0 1', player: 'black', goal: 'draw', tip: 'The king stays on the short side. The rook works from the long side, far from the white king.', lesson: 'philidor-position' },
  { id: 'frontal-defence', group: 'rook', title: 'Frontal defence', fen: '3r4/8/5k2/8/2KP4/8/8/4R3 b - - 0 1', player: 'black', goal: 'draw', tip: 'The pawn is not over the middle yet. Give checks from the front, from far away: whenever the white king leaves the pawn, attack it.', lesson: 'philidor-position' },
  { id: 'three-vs-two', group: 'rook', title: '3 vs 2 on the same side', fen: '8/1R5p/5kp1/8/5P2/6PP/6K1/r7 b - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the rook active behind the white pawns. Every trade of pawns helps you.' },
  { id: 'four-vs-three', group: 'rook', title: '4 vs 3 on the same side', fen: '8/1R3pk1/6p1/7p/4P2P/6P1/r4PK1/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Your pawns already stand well on f7, g6 and h5. Keep the rook active and wait.' },
  { id: 'four-vs-three-active', group: 'rook', title: '4 vs 3 with a rook pawn: active rook', fen: '8/r4pk1/6p1/P6p/7P/6P1/R4PK1/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Your rook stands behind your pawn, the black one is stuck in front of it. Walk with your king to the queenside.' },
  { id: 'four-vs-three-passive', group: 'rook', title: '4 vs 3 with a rook pawn: passive rook', fen: 'R7/5pk1/P5p1/7p/7P/6P1/r4PK1/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'The white rook is stuck in front of its own pawn. Keep your rook behind it and attack f2, so the white king cannot leave freely.' },
  { id: 'rook-stalemate', group: 'rook', title: 'Rook and two pawns vs rook: stalemate trick', fen: '7k/5K2/6P1/8/7P/8/3r4/5R2 b - - 0 1', player: 'black', goal: 'draw', tip: 'Your king has no moves. Give away the rook, and if White takes it, it is stalemate.' },
  { id: 'bishop-vs-pawn', group: 'minor', title: 'Bishop vs pawn', fen: '8/8/8/8/5k2/8/1B4p1/2K5 w - - 0 1', player: 'white', goal: 'draw', tip: 'Find the diagonal that covers the square where the pawn wants to promote.' },
  { id: 'bishop-pawn', group: 'minor', title: 'Same-colour bishops and pawn', fen: '3K4/3P4/8/Bk6/5b2/8/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Drive the black bishop off the diagonal that stops the pawn.' },
  { id: 'same-bishops-two-pawns', group: 'minor', title: 'Same-colour bishops and two pawns', fen: 'b7/2k5/8/3P4/4P3/3B1K2/8/8 w - - 0 1', player: 'white', goal: 'win', tip: 'Keep the pawns next to each other and lead them with the king.' },
  { id: 'opposite-bishops-pawn', group: 'minor', title: 'Opposite-colour bishops and pawn', fen: '8/1k6/3PK3/8/8/4B3/8/7b b - - 0 1', player: 'black', goal: 'draw', tip: 'Your bishop guards a square in front of the pawn. The white bishop can never chase it away.', lesson: 'opposite-colored-bishops' },
  { id: 'opposite-bishops', group: 'minor', title: 'Opposite-colour bishops and two pawns', fen: '8/4kb2/8/3PP3/4KB2/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Block the pawns on a square that the white bishop cannot attack.', lesson: 'opposite-colored-bishops' },
  { id: 'wrong-bishop', group: 'minor', title: 'Wrong-colour bishop', fen: '6k1/8/6K1/7P/8/8/8/5B2 b - - 0 1', player: 'black', goal: 'draw', tip: 'The bishop does not cover h8. Your king belongs in that corner.', lesson: 'wrong-colored-bishop' },
  { id: 'knight-pawn', group: 'minor', title: 'Knight vs pawn', fen: '8/K7/5N2/8/8/2k5/3p4/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'A check wins the time you need to stop the pawn.' },
  { id: 'knight-rook-pawn', group: 'minor', title: 'Knight vs rook pawn', fen: '8/8/6K1/8/k2N4/p7/8/8 w - - 0 1', player: 'white', goal: 'draw', tip: 'A knight is at its worst against a rook pawn. Look for the fork that saves you.' },
  { id: 'knight-mate', group: 'minor', title: 'Knight vs rook pawn: checkmate', fen: '8/3N4/8/8/8/p7/k7/3K4 w - - 0 1', player: 'white', goal: 'win', tip: 'Lock the black king in the corner in front of its own pawn. When the pawn has to move, the knight gives mate.' },
  { id: 'knight-tempo', group: 'minor', title: 'Knight and rook pawn: hold it', fen: '7K/4k2P/8/8/8/8/1N6/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'A knight cannot lose a move. Step to f7 or f8: the one that has the same colour as the square of the knight.' },
  { id: 'knight-knight-pawn', group: 'minor', title: 'Knight vs knight and pawn', fen: '8/4K1k1/4P3/8/1N2n3/8/8/8 b - - 0 1', player: 'black', goal: 'draw', tip: 'Keep the knight close to the pawn. You may give it up for the pawn: a knight alone cannot mate.' },
];

/** Holding a draw for this many of your own moves is enough. */
export const HOLD_MOVES = 20;
export const ENDGAME_XP = 30;
/** Reached with the hint. */
export const ENDGAME_HINT_XP = 15;
export const ENDGAME_STORAGE_KEY = 'ctg_endgames_v1';

export type EndgameState = 'playing' | 'done' | 'failed';

/**
 * How the game stands for the player. `moves`: how many moves the player has made. `lost`: the position is lost with best play,
 * so holding out long enough is no draw.
 */
export function endgameState(chess: Chess, endgame: Pick<Endgame, 'player' | 'goal' | 'until'>, moves: number, lost = false): EndgameState {
  if (chess.isCheckmate()) {
    const winner = chess.turn() === 'w' ? 'black' : 'white';
    return winner === endgame.player ? 'done' : 'failed';
  }
  if (chess.isDraw()) return endgame.goal === 'draw' ? 'done' : 'failed';
  const side = endgame.player === 'white' ? 'w' : 'b';
  if (endgame.until === 'queen' && chess.turn() === side && chess.findPiece({ type: 'q', color: side }).length > 0) return lost ? 'playing' : 'done';
  if (endgame.goal === 'draw' && moves >= HOLD_MOVES) return lost ? 'failed' : 'done';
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
