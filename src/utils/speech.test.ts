import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sanToWords } from './speech.ts';

describe('sanToWords', () => {
  it('reads pieces, captures, checks and mates', () => {
    assert.equal(sanToWords('Nxf3+'), 'Knight takes f 3, check');
    assert.equal(sanToWords('e4'), 'e 4');
    assert.equal(sanToWords('exd5'), 'e takes d 5');
    assert.equal(sanToWords('Qh7#'), 'Queen h 7, checkmate');
    assert.equal(sanToWords('Rae1'), 'Rook a e 1');
    assert.equal(sanToWords('N5xd4'), 'Knight 5 takes d 4');
    assert.equal(sanToWords('Qh4xe1'), 'Queen h 4 takes e 1');
  });
  it('reads castling and promotion', () => {
    assert.equal(sanToWords('O-O'), 'castles short');
    assert.equal(sanToWords('O-O-O+'), 'castles long, check');
    assert.equal(sanToWords('exd8=Q#'), 'e takes d 8, promotes to Queen, checkmate');
  });
  it('speaks the language of the site', () => {
    assert.equal(sanToWords('Nxf3+', 'sr'), 'skakač uzima f 3, šah');
    assert.equal(sanToWords('Qh7#', 'de'), 'Dame h 7, Schachmatt');
    assert.equal(sanToWords('O-O', 'xx'), 'castles short');
  });
});
