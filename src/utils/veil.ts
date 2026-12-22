// Blindfold: how the pieces look once they are "hidden" (easier steps before the empty board), and a tapped move.
import { Chess, type Square } from 'chess.js';

export type Veil = 'hidden' | 'faded' | 'discs';
export const VEIL_OPTIONS: Veil[] = ['hidden', 'faded', 'discs'];
export const VEIL_LABEL: Record<Veil, string> = { hidden: 'Empty board', faded: 'Faded', discs: 'Discs' };

export function isVeil(value: unknown): value is Veil {
  return value === 'hidden' || value === 'faded' || value === 'discs';
}

/** The move from one square to another: its notation, "promotion" when a piece must be chosen, or null when not legal. */
export function tappedMove(fen: string, from: string, to: string, promotion?: string): { san: string } | 'promotion' | null {
  const chess = new Chess(fen);
  const legal = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to);
  if (legal.length === 0) return null;
  if (legal[0].promotion && !promotion) return 'promotion';
  const move = legal.find((m) => !m.promotion || m.promotion === promotion);
  return move ? { san: move.san } : null;
}
