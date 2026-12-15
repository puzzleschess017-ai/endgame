// "Guess the move" in a legend's game: at a key moment the board stops before the move and offers three moves,
// the one that was played and two other real moves from the position. The same position always gets the same choices.
import { Chess } from 'chess.js';

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/**
 * Three moves in a fixed, shuffled order: the move played and two others. Checks and captures are picked first,
 * because they look tempting; quiet moves fill in when there are not enough.
 */
export function guessOptions(fenBefore: string, played: string): string[] {
  const board = new Chess(fenBefore);
  const legal = board.moves({ verbose: true }).filter((m) => m.san !== played);
  const seed = hash(fenBefore + played);
  const score = (san: string, i: number) => (san.includes('+') || san.includes('#') ? 0 : san.includes('x') ? 1 : 2) * 1000 + ((hash(san) ^ seed) % 997);
  const others = legal
    .map((m, i) => ({ san: m.san, s: score(m.san, i) }))
    .sort((a, b) => a.s - b.s)
    .slice(0, 2)
    .map((m) => m.san);
  const all = [played, ...others];
  return all.map((san) => ({ san, k: hash(san + seed) })).sort((a, b) => a.k - b.k).map((x) => x.san);
}

/** The from and to squares of a move in a position, for an arrow; null when the move is not legal there. */
export function moveSquares(fenBefore: string, san: string): [string, string] | null {
  try {
    const move = new Chess(fenBefore).move(san);
    return [move.from, move.to];
  } catch {
    return null;
  }
}
