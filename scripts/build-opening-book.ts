// Writes src/utils/openingBookData.ts: every position of the openings of github.com/lichess-org/chess-openings (public domain, CC0) and
// of the Opening Trainer, as numbers (positionHash). Run again when either changes:
//   npx tsx scripts/build-opening-book.ts <folder with a.tsv ... e.tsv>
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Chess } from 'chess.js';
import { positionKey } from '../src/utils/moveRating.ts';
import { positionHash } from '../src/utils/openingBook.ts';
import { OPENING_ROWS } from '../src/utils/openingLines.ts';

const folder = process.argv[2];
const lines: string[][] = [];
for (const file of ['a', 'b', 'c', 'd', 'e']) {
  for (const row of readFileSync(path.join(folder, `${file}.tsv`), 'utf8').trim().split('\n').slice(1)) lines.push(row.split('\t')[2].replace(/\d+\.+/g, ' ').trim().split(/\s+/));
}
for (const row of OPENING_ROWS.trim().split('\n')) {
  lines.push((row.split('|')[3] ?? '').split(' ').map((move) => move.split(':')[1]).filter(Boolean));
}
const found = new Set<number>();
for (const sans of lines) {
  const chess = new Chess();
  for (const san of sans) {
    chess.move(san);
    found.add(positionHash(positionKey(chess.fen())));
  }
}
const bytes = Buffer.from(Uint32Array.from([...found].sort((a, b) => a - b)).buffer);
writeFileSync(
  new URL('../src/utils/openingBookData.ts', import.meta.url),
  `// Made by scripts/build-opening-book.ts: ${found.size} positions of ${lines.length} openings and variations. Do not edit.\nexport const BOOK_DATA =\n  '${bytes.toString('base64')}';\n`,
);
console.log(lines.length, 'lines', found.size, 'positions', bytes.length, 'bytes');
