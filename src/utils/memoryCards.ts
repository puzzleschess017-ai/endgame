// Memory Cards (/memory-cards): the chess pieces on cards, face down, every one of them twice. Two are turned over at a time, and the same two
// stay open. Level 1 has two pairs, every level one more, up to all twelve pieces. A level allows only so many misses. No React.
export const CARD_PIECES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'] as const;
export type CardPiece = (typeof CARD_PIECES)[number];

export const CARD_LEVELS = CARD_PIECES.length - 1;
/** The highest level cleared. */
export const CARDS_BEST_KEY = 'ctg_memory_cards_best_v1';

export const pairsOf = (level: number): number => Math.min(level + 1, CARD_PIECES.length);
/** Whoever forgets nothing misses at most one time less than there are pairs, however the cards lie: no level depends on luck. */
export const missesOf = (level: number): number => pairsOf(level) + 2;
/** XP for a level: one for every pair in it. */
export const cardsXp = (level: number): number => pairsOf(level);

export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The cards of a level, in the order they lie. */
export function dealCards(level: number, random: () => number = Math.random): CardPiece[] {
  const pieces = shuffled(CARD_PIECES, random).slice(0, pairsOf(level));
  return shuffled([...pieces, ...pieces], random);
}

/** How many cards lie in each row, so that they fill a square place evenly. */
const ROWS: Record<number, number[]> = {
  4: [2, 2],
  6: [3, 3],
  8: [3, 2, 3],
  10: [3, 4, 3],
  12: [4, 4, 4],
  14: [4, 3, 3, 4],
  16: [4, 4, 4, 4],
  18: [5, 4, 4, 5],
  20: [5, 5, 5, 5],
  22: [5, 4, 4, 4, 5],
  24: [5, 5, 4, 5, 5],
};
export const cardRows = (cards: number): number[] => ROWS[cards] ?? [cards];

export function loadCardsBest(): number {
  try {
    const value = Number(localStorage.getItem(CARDS_BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.min(CARD_LEVELS, Math.floor(value)) : 0;
  } catch {
    return 0;
  }
}

export function saveCardsBest(level: number): void {
  if (level <= loadCardsBest()) return;
  try {
    localStorage.setItem(CARDS_BEST_KEY, String(level));
  } catch {
    // storage unavailable: the level still counts for this visit
  }
}

/** The level to go on with: the first one not cleared yet, or the first of all when all are. */
export const nextLevel = (best: number): number => (best >= CARD_LEVELS ? 1 : best + 1);
