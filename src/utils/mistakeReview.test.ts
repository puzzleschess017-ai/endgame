import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { activeCount, addMistake, dayKey, dueItems, isLearned, mergeReview, nextDue, parseReview, reviewResult, REVIEW_LIMIT } from './mistakeReview.ts';

const P = { puzzleId: 'abc', fen: '8/8/8/8/8/8/8/8 w - - 0 1', moves: ['e2e4', 'e7e5'], rating: 1500, themes: ['fork'] };
const day = (d: number) => new Date(2026, 11, d, 10);

describe('review queue', () => {
  it('a miss is due tomorrow', () => {
    const q = addMistake({}, P, day(10));
    assert.equal(q.abc.due, '2026-12-11');
    assert.equal(dueItems(q, day(10)).length, 0);
    assert.equal(dueItems(q, day(11)).length, 1);
    assert.equal(nextDue(q, day(10)), '2026-12-11');
  });
  it('solved in review: 3 days, then 7, then learned', () => {
    let q = addMistake({}, P, day(10));
    q = reviewResult(q, 'abc', true, day(11));
    assert.deepEqual([q.abc.box, q.abc.due], [1, '2026-12-14']);
    q = reviewResult(q, 'abc', true, day(14));
    assert.deepEqual([q.abc.box, q.abc.due], [2, '2026-12-21']);
    q = reviewResult(q, 'abc', true, day(21));
    assert.equal(isLearned(q.abc), true);
    assert.equal(dueItems(q, day(400)).length, 0);
    assert.equal(nextDue(q, day(21)), null);
    assert.equal(activeCount(q), 0);
  });
  it('a learned puzzle does not come back when an older synced copy is merged in', () => {
    const old = addMistake({}, P, day(10));
    let q = reviewResult(old, 'abc', true, day(11));
    q = reviewResult(q, 'abc', true, day(14));
    q = reviewResult(q, 'abc', true, day(21));
    const merged = mergeReview(q, old);
    assert.equal(dueItems(merged, day(22)).length, 0);
    assert.deepEqual(parseReview(JSON.parse(JSON.stringify(merged))), merged);
  });
  it('a reviewed puzzle (solved or missed) leaves today\'s count even after merging the older copy', () => {
    const old = addMistake({}, P, day(10));
    for (const solved of [true, false]) {
      const q = reviewResult(old, 'abc', solved, day(11));
      assert.equal(dueItems(mergeReview(q, old), day(11)).length, 0);
      assert.equal(dueItems(mergeReview(old, q), day(11)).length, 0);
    }
  });
  it('missed in review starts again from tomorrow', () => {
    let q = reviewResult(addMistake({}, P, day(10)), 'abc', true, day(11));
    q = reviewResult(q, 'abc', false, day(14));
    assert.deepEqual([q.abc.box, q.abc.due], [0, '2026-12-15']);
  });
  it('merges by the newer copy, twice the same', () => {
    const a = addMistake({}, P, day(10));
    const b = reviewResult(a, 'abc', true, day(11));
    const m = mergeReview(a, b);
    assert.equal(m.abc.box, 1);
    assert.deepEqual(mergeReview(m, b), m);
    assert.deepEqual(mergeReview(b, a), m);
  });
  it('drops broken entries and keeps the queue bounded', () => {
    assert.deepEqual(parseReview({ x: { puzzle: { puzzleId: 'y' } } }), {});
    let q = {};
    for (let i = 0; i < REVIEW_LIMIT + 5; i++) q = addMistake(q, { ...P, puzzleId: `p${i}` }, new Date(2026, 0, 1, 0, 0, i));
    assert.equal(Object.keys(q).length, REVIEW_LIMIT);
    assert.equal(Object.prototype.hasOwnProperty.call(q, 'p0'), false);
  });
  it('dayKey is the local day', () => {
    assert.equal(dayKey(new Date(2026, 0, 31, 23, 59), 1), '2026-02-01');
  });
});
