import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addMotifResult, mergeMotifStats, motifRows, parseMotifStats } from './motifStats.ts';

describe('motif stats', () => {
  it('counts each known motif of a puzzle once', () => {
    let s = addMotifResult({}, ['fork', 'middlegame', 'fork', 'short'], true);
    s = addMotifResult(s, ['fork', 'pin'], false);
    assert.deepEqual(s, { fork: { c: 1, w: 1 }, pin: { c: 0, w: 1 } });
  });
  it('drops unknown motifs and bad numbers when reading', () => {
    assert.deepEqual(parseMotifStats({ fork: { c: 2, w: -1 }, nope: { c: 1, w: 1 }, pin: 'x', skewer: { c: 0, w: 0 } }), { fork: { c: 2, w: 0 } });
    assert.deepEqual(parseMotifStats(null), {});
  });
  it('combines by adding and reconciles by taking the larger count', () => {
    const a = { fork: { c: 3, w: 1 } };
    const b = { fork: { c: 1, w: 2 }, pin: { c: 1, w: 0 } };
    assert.deepEqual(mergeMotifStats(a, b, 'combine'), { fork: { c: 4, w: 3 }, pin: { c: 1, w: 0 } });
    assert.deepEqual(mergeMotifStats(a, b, 'reconcile'), { fork: { c: 3, w: 2 }, pin: { c: 1, w: 0 } });
    const once = mergeMotifStats(a, b, 'reconcile');
    assert.deepEqual(mergeMotifStats(once, b, 'reconcile'), once);
  });
  it('lists the weakest motifs first, once played enough', () => {
    const rows = motifRows({ fork: { c: 8, w: 2 }, pin: { c: 2, w: 3 }, skewer: { c: 1, w: 0 } });
    assert.deepEqual(rows.map((r) => [r.motif, r.accuracy]), [['pin', 40], ['fork', 80]]);
  });
});
