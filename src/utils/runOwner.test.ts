import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STORAGE_KEY } from './chessHelpers.ts';
import { IN_PROGRESS_KEYS, sameRun } from './runOwner.ts';
import { STREAK_RUN_STORAGE_KEY } from './streak.ts';

// Who gets an unfinished run after a sign-out and a sign-in is tested in src/sync/sync.test.ts.
describe('unfinished runs', () => {
  it('the keys are the ones the pages use', () => {
    assert.deepEqual([...IN_PROGRESS_KEYS].sort(), [STORAGE_KEY, STREAK_RUN_STORAGE_KEY].sort());
  });
  it('two copies of one run are told from two runs', () => {
    const set = (id: string, at: number) => JSON.stringify({ id, currentPuzzleIndex: at });
    assert.equal(sameRun(set('a', 3), set('a', 9)), true);
    assert.equal(sameRun(set('a', 3), set('b', 3)), false);
    assert.equal(sameRun('{"seed":5,"streak":1}', '{"seed":5,"streak":4}'), true);
    assert.equal(sameRun('{"seed":5}', '{"seed":6}'), false);
    // Saved before there were seeds, damaged, or nothing: not known to be the same.
    assert.equal(sameRun('{"streak":1}', '{"streak":1}'), false);
    assert.equal(sameRun('{{', '{{'), false);
    assert.equal(sameRun('null', 'null'), false);
  });
});
