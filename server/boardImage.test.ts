import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import zlib from 'node:zlib';
import { boardPictureUrl, boardPng, parseBoardPicture } from './boardImage.ts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const SIZE = 512;

/** The colours of the squares as they are in the picture, read in their upper left corner, where no piece is. */
function corners(png: Buffer): string[][] {
  const at = png.indexOf('IDAT', 0, 'latin1');
  const raw = zlib.inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)));
  return Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) => raw.subarray((y * 64 + 1) * (SIZE * 3 + 1) + 1 + (x * 64 + 1) * 3).subarray(0, 3).toString('hex')));
}

/** How many different colours a square has: an empty one has one. */
function colours(png: Buffer, x: number, y: number): number {
  const at = png.indexOf('IDAT', 0, 'latin1');
  const raw = zlib.inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)));
  const seen = new Set<string>();
  for (let line = 0; line < 64; line++) for (let dot = 0; dot < 64; dot++) seen.add(raw.subarray((y * 64 + line) * (SIZE * 3 + 1) + 1 + (x * 64 + dot) * 3).subarray(0, 3).toString('hex'));
  return seen.size;
}

describe('the picture of a position', () => {
  it('is a PNG of 512 by 512 whose parts are whole', () => {
    const png = boardPng({ fen: START });
    assert.equal(png.subarray(0, 8).toString('latin1'), '\x89PNG\r\n\x1a\n');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [SIZE, SIZE]);
    const kinds: string[] = [];
    for (let at = 8; at < png.length; ) {
      const length = png.readUInt32BE(at);
      kinds.push(png.toString('latin1', at + 4, at + 8));
      assert.equal(png.readUInt32BE(at + 8 + length), zlib.crc32(png.subarray(at + 4, at + 8 + length)) >>> 0);
      at += length + 12;
    }
    assert.deepEqual(kinds, ['IHDR', 'IDAT', 'IEND']);
  });

  it('has a light square in the corner on the right, the pieces on their squares, and the last move marked', () => {
    const plain = corners(boardPng({ fen: START }));
    assert.equal(plain[7][7], plain[0][0]);
    assert.notEqual(plain[7][7], plain[7][0]);
    // One white knight on g5, that came from e4.
    const fen = '4k3/8/8/6N1/8/8/8/4K3 b - - 1 1';
    for (const [flipped, [x, y], [fromX, fromY]] of [[false, [6, 3], [4, 4]], [true, [1, 4], [3, 3]]] as const) {
      const png = boardPng({ fen, last: 'e4g5', flipped });
      assert.ok(colours(png, x, y) > 5);
      assert.equal(colours(png, fromX, fromY), 1);
      const marked = corners(png);
      const unmarked = corners(boardPng({ fen, flipped }));
      const changed = marked.flatMap((row, down) => row.flatMap((colour, across) => (colour === unmarked[down][across] ? [] : [`${across}${down}`])));
      assert.deepEqual(changed.sort(), [`${x}${y}`, `${fromX}${fromY}`].sort());
    }
  });

  it('reads its own address again, and nothing that is not a position', () => {
    for (const picture of [{ fen: START, flipped: false }, { fen: START, last: 'e2e4', flipped: true }]) {
      const url = new URL(boardPictureUrl('https://www.chesstacticsguide.com', picture));
      assert.equal(url.pathname, '/api/board.png');
      assert.deepEqual(parseBoardPicture(Object.fromEntries(url.searchParams)), picture);
    }
    for (const query of [{}, { fen: 'x' }, { fen: [START] }, { fen: START, last: 'e9e4' }, { fen: START, last: ['e2e4'] }, { fen: `${START}${' '.repeat(90)}` }, { fen: '8/8/8/8/8/8/8/8 w - - 0 1' }]) {
      assert.equal(parseBoardPicture(query), null, JSON.stringify(query));
    }
  });
});
