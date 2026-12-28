// Which tactic an engine line is, for the puzzles from the player's own games: only these become puzzles, so a quiet move that is
// "just better" never does. A tactic wins a piece or the exchange, and a fork or a pin is named when the line has one. (Mates are
// found by the engine's own count, see findMissed.) Read from the moves alone, no engine.
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

/** 'mate': a mate that several first moves give, see findMissed; tacticOf never says it. */
export type TacticKind = 'mate' | 'fork' | 'pin' | 'piece' | 'exchange';
export const TACTIC_KINDS: TacticKind[] = ['mate', 'fork', 'pin', 'piece', 'exchange'];

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
/** How many half-moves of the line are read. */
const READ = 10;

const other = (color: Color): Color => (color === 'w' ? 'b' : 'w');
const parts = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });

/** The enemy pieces (no pawns) that the piece on `at` attacks. */
function attackedBy(chess: Chess, at: Square, me: Color) {
  return chess
    .board()
    .flat()
    .filter((sq): sq is NonNullable<typeof sq> => !!sq && sq.color !== me && sq.type !== 'p')
    .filter((sq) => chess.attackers(sq.square, me).includes(at));
}

/** After `move`: it attacks two pieces at once, each worth taking (the king, a dearer piece, or one that nobody guards). */
function isFork(chess: Chess, move: Move): boolean {
  const enemy = other(move.color);
  const worth = attackedBy(chess, move.to as Square, move.color).filter(
    (t) => t.type === 'k' || VALUE[t.type] > VALUE[move.promotion ?? move.piece] || !chess.isAttacked(t.square, enemy),
  );
  return worth.length >= 2;
}

/** The piece that stands pinned on the line from the bishop, rook or queen on `from` through `front`, to the king or to a dearer piece. */
function pinsPiece(chess: Chess, from: Square, front: Square, me: Color): boolean {
  const piece = chess.get(from);
  const pinned = chess.get(front);
  if (!piece || !pinned || !['b', 'r', 'q'].includes(piece.type) || pinned.type === 'k') return false;
  const step = [front.charCodeAt(0) - from.charCodeAt(0), Number(front[1]) - Number(from[1])].map(Math.sign);
  let file = front.charCodeAt(0) + step[0];
  let rank = Number(front[1]) + step[1];
  while (file >= 97 && file <= 104 && rank >= 1 && rank <= 8) {
    const behind = chess.get(`${String.fromCharCode(file)}${rank}` as Square);
    if (behind) return behind.color !== me && (behind.type === 'k' || VALUE[behind.type] > VALUE[pinned.type]);
    file += step[0];
    rank += step[1];
  }
  return false;
}

/** `move` took a piece that an enemy piece seems to guard, but that guard is pinned to its king and may not take back. */
function guardWasPinned(chess: Chess, move: Move): boolean {
  if (!move.captured || move.captured === 'p') return false;
  const guards = chess.attackers(move.to as Square, other(move.color)).filter((sq) => chess.get(sq)?.type !== 'k');
  return guards.length > 0 && !chess.moves({ verbose: true }).some((m) => m.to === move.to);
}

/**
 * The tactic in the engine's line `pv` (UCI, the player's move first), or null when it wins no piece and no exchange, counted from
 * `fen`, the position to solve. The count is read only when the opponent has no capture going on: in the middle of a trade it means
 * nothing.
 */
export function tacticOf(fen: string, pv: string[]): TacticKind | null {
  const chess = new Chess(fen);
  const me = chess.turn();
  const made: Move[] = [];
  /** What each side has lost so far, in pawns, without what a promotion brings. */
  const lost = { w: 0, b: 0 };
  /** Whether a piece (no pawn), and whether a rook, of the enemy was taken. */
  let took = false;
  let tookRook = false;
  let won = 0;
  /** The same when nothing hangs in the air; `gave`: what the player had lost by then. */
  let sure = { won: 0, took: false, tookRook: false, gave: 0 };
  /** The first piece falls soon enough to be seen: on the second move, or on the third after a check or a capture. */
  let soon = false;
  let fork = false;
  let pin = false;
  /** Pieces that a move of the player pinned: to be taken later in the line. */
  const pinned = new Set<string>();
  try {
    pv.slice(0, READ).forEach((uci, i) => {
      const move = chess.move(parts(uci));
      made.push(move);
      if (move.captured) lost[other(move.color)] += VALUE[move.captured];
      won = lost[other(me)] - lost[me];
      if (move.color === me) {
        if (move.captured && move.captured !== 'p') {
          took = true;
          if (i <= 2 || (i <= 4 && (made[0].captured || /[+#]/.test(made[0].san)))) soon = true;
        }
        if (move.captured === 'r') tookRook = true;
        if (pinned.has(move.to)) pin = true;
        // The idea is in the first two moves: a fork at the end of a long line is not what had to be seen.
        if (i <= 2) {
          if (isFork(chess, move)) fork = true;
          if (guardWasPinned(chess, move)) pin = true;
          for (const t of attackedBy(chess, move.to as Square, me)) if (pinsPiece(chess, move.to as Square, t.square, me)) pinned.add(t.square);
        }
      } else {
        pinned.delete(move.from);
        if (!move.captured) sure = { won, took, tookRook, gave: lost[me] };
      }
    });
  } catch {
    // a line that breaks off counts as far as it goes
  }
  // A line that ends with the player's own quiet move is settled too.
  const last = made.at(-1);
  if (last && last.color === me && !last.captured) sure = { won, took, tookRook, gave: lost[me] };
  // A rook for a knight or a bishop, with a pawn or not.
  const exchange = sure.tookRook && sure.gave >= 3 && (sure.won === 2 || sure.won === 3);
  if (!soon || (!exchange && !(sure.won >= 3 && sure.took))) return null;
  if (fork) return 'fork';
  if (pin) return 'pin';
  return exchange ? 'exchange' : 'piece';
}
