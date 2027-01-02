import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enginesFor } from './useMoveRatings.ts';

test('a game is shared among up to four engines, and the page keeps a processor', () => {
  assert.equal(enginesFor(100, 8), 4);
  assert.equal(enginesFor(100, 4), 3);
  assert.equal(enginesFor(100, 2), 1);
  assert.equal(enginesFor(100, 1), 1);
  assert.equal(enginesFor(100, undefined), 1);
  assert.equal(enginesFor(2, 8), 2, 'a move played by hand needs no four');
});
