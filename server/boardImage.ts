// A chess position as a PNG, for the reminder email (server/reminders.ts): mail programs show neither SVG nor a web page.
// The board is put together from ready squares (server/board-tiles.png, made by scripts/make-board-tiles.py) with nothing but zlib.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { Chess } from 'chess.js';

const TILE = 64;
const ACROSS = 13;
const PIECES = ' KQRBNPkqrbnp';
const PIXEL = 3;

/** The rows of a PNG written without row filters, 8 bits a colour, no alpha: the only kind there is here. */
function readTiles(file: Buffer): Buffer {
  const parts: Buffer[] = [];
  for (let at = 8; at < file.length; ) {
    const length = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + length));
    at += length + 12;
  }
  const raw = zlib.inflateSync(Buffer.concat(parts));
  const row = ACROSS * TILE * PIXEL;
  const pixels = Buffer.alloc(4 * TILE * row);
  for (let y = 0; y < 4 * TILE; y++) raw.copy(pixels, y * row, y * (row + 1) + 1, (y + 1) * (row + 1));
  return pixels;
}

let tiles: Buffer | null = null;

function chunk(kind: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(kind, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(zlib.crc32(body) >>> 0, body.length + 4);
  return out;
}

export interface BoardPicture {
  /** The position, FEN. */
  fen: string;
  /** The squares of the last move ("g3f5"). */
  last?: string;
  /** Black at the bottom. */
  flipped?: boolean;
}

/** Reads the query of /api/board.png; null when it does not say a position. */
export function parseBoardPicture(query: Record<string, unknown>): BoardPicture | null {
  const { fen, last, side } = query;
  if (typeof fen !== 'string' || fen.length > 100) return null;
  if (last !== undefined && (typeof last !== 'string' || !/^([a-h][1-8]){2}$/.test(last))) return null;
  try {
    new Chess(fen);
  } catch {
    return null;
  }
  return { fen, ...(last ? { last } : {}), flipped: side === 'black' };
}

/** The address of the picture, as parseBoardPicture reads it. */
export function boardPictureUrl(siteUrl: string, { fen, last, flipped }: BoardPicture): string {
  return `${siteUrl}/api/board.png?${new URLSearchParams({ fen, ...(last ? { last } : {}), ...(flipped ? { side: 'black' } : {}) })}`;
}

export function boardPng({ fen, last = '', flipped = false }: BoardPicture): Buffer {
  tiles ??= readTiles(fs.readFileSync(new URL('./board-tiles.png', import.meta.url)));
  const size = 8 * TILE;
  const row = size * PIXEL;
  // Every row begins with a byte that says how it is filtered: 0, not at all.
  const raw = Buffer.alloc(size * (row + 1));
  const squares = fen.split(' ')[0].replace(/\d/g, (n) => ' '.repeat(Number(n))).split('/').join('');
  const marked = new Set([last.slice(0, 2), last.slice(2, 4)]);
  for (let i = 0; i < 64; i++) {
    const across = i % 8;
    const down = Math.floor(i / 8);
    const kind = ((across + down) % 2) + (marked.has('abcdefgh'[across] + (8 - down)) ? 2 : 0);
    const from = (kind * TILE * ACROSS + PIECES.indexOf(squares[i])) * TILE * PIXEL;
    const [x, y] = flipped ? [7 - across, 7 - down] : [across, down];
    for (let line = 0; line < TILE; line++) {
      const start = from + line * ACROSS * TILE * PIXEL;
      tiles.copy(raw, (y * TILE + line) * (row + 1) + 1 + x * TILE * PIXEL, start, start + TILE * PIXEL);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
