// The positions of the lines of the Opening Trainer, to tell a book move in Board Analysis. Loaded only when the engine is switched on.
import { Chess } from 'chess.js';
import { positionKey } from './moveRating.ts';
import { OPENING_ROWS } from './openingLines.ts';

let positions: ReadonlySet<string> | null = null;

export function bookPositions(): ReadonlySet<string> {
  if (positions) return positions;
  const found = new Set<string>();
  for (const row of OPENING_ROWS.trim().split('\n')) {
    const chess = new Chess();
    for (const move of (row.split('|')[3] ?? '').split(' ')) {
      const san = move.split(':')[1];
      if (!san) break;
      chess.move(san);
      found.add(positionKey(chess.fen()));
    }
  }
  positions = found;
  return found;
}
