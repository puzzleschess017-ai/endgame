// The known openings, to tell a book move in Board Analysis: every position of about 3,800 openings and variations (openingBookData.ts).
// Loaded only when the engine is switched on.
import { BOOK_DATA } from './openingBookData.ts';

export interface OpeningBook {
  /** Whether a position (positionKey of moveRating.ts) is one of a known opening. */
  has(key: string): boolean;
}

/** A position as a number of 32 bits. Two of them share one so seldom (one in half a million looks) that the book can be this small. */
export function positionHash(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619) >>> 0;
  // The last characters are often the same ("KQkq -"): mixed once more, so that they do not decide.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 2246822507) >>> 0;
  return (hash ^ (hash >>> 13)) >>> 0;
}

let book: OpeningBook | null = null;

export function openingBook(): OpeningBook {
  if (book) return book;
  const text = atob(BOOK_DATA);
  const view = new DataView(new ArrayBuffer(text.length));
  for (let i = 0; i < text.length; i++) view.setUint8(i, text.charCodeAt(i));
  const positions = new Set<number>();
  for (let i = 0; i < text.length; i += 4) positions.add(view.getUint32(i, true));
  book = { has: (key) => positions.has(positionHash(key)) };
  return book;
}
