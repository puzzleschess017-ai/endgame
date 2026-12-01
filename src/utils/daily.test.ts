import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDailyStore, sideToPlay } from './daily.ts';

test('parseDailyStore keeps only well-formed days and results', () => {
  assert.deepEqual(parseDailyStore(null), {});
  assert.deepEqual(parseDailyStore('not json'), {});
  assert.deepEqual(parseDailyStore('[1,2]'), {});
  assert.deepEqual(
    parseDailyStore(JSON.stringify({ '2026-12-01': 'solved', '2026-12-02': 'failed', x: 'solved', '2026-12-03': 'maybe' })),
    { '2026-12-01': 'solved', '2026-12-02': 'failed' },
  );
});

test('the player moves for the side that does not make the setup move', () => {
  assert.equal(sideToPlay('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), 'Black');
  assert.equal(sideToPlay('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'), 'White');
});
