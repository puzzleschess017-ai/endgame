import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { puzzleDay } from './daily.ts';
import { activeCount, addMistake, dayKey, dueItems, isLearned, mergeReview, nextDue, openReview, parseReview, reviewResult, REVIEW_KEPT, storedReview, type ReviewQueue } from './mistakeReview.ts';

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
    let q: ReviewQueue = {};
    for (let i = 0; i < REVIEW_KEPT + 5; i++) q = { ...q, ...addMistake({}, { ...P, puzzleId: `p${i}` }, new Date(2026, 0, 1, 0, 0, i)) };
    q = mergeReview(q, {});
    assert.equal(Object.keys(q).length, REVIEW_KEPT);
    assert.equal(Object.prototype.hasOwnProperty.call(q, 'p0'), false);
  });
  it('a free account has the newest ones open; the next one opens when one is learned, and Premium has all', () => {
    let q: ReviewQueue = {};
    for (let i = 1; i <= 53; i++) q = addMistake(q, { ...P, puzzleId: `p${i}` }, new Date(2026, 0, i, 10));
    const ids = (queue: ReviewQueue) => Object.keys(queue).length;
    assert.equal(activeCount(openReview(q, 50)), 50);
    assert.equal(ids(openReview(q, Infinity)), 53);
    for (const old of ['p1', 'p2', 'p3']) assert.ok(!openReview(q, 50)[old]);
    for (const at of [60, 64, 72]) q = reviewResult(q, 'p53', true, new Date(2026, 0, at, 10));
    assert.ok(isLearned(q.p53));
    assert.ok(openReview(q, 50).p3 && !openReview(q, 50).p2);
    assert.equal(activeCount(q), 52, 'nothing is deleted');
  });
  it('is written down short and read back the same, also from the older way of writing', () => {
    let q = addMistake({}, P, day(10));
    q = addMistake(q, { ...P, puzzleId: 'mate2-7', moves: ['e2e4'].concat('e7e5', 'g1f3'), themes: [] }, day(11));
    const lines = storedReview(q);
    assert.equal(lines.length, 2);
    assert.deepEqual(parseReview(JSON.parse(JSON.stringify(lines))), q);
    assert.deepEqual(parseReview(JSON.parse(JSON.stringify(q))), q);
    assert.deepEqual(parseReview(['', 'x|y', 7, null, 'a|8/8/8/8/8/8/8/8 w - - 0 1|e2e4 e7e5|x||0|soon|1']), {});
  });
  it('other right last moves are kept, also by a page that does not know them yet', () => {
    const q = addMistake({}, { ...P, alternatives: ['e7e6', 'd7d5'] }, day(10));
    const lines = storedReview(q);
    assert.equal(lines[0].split('|').length, 8);
    assert.deepEqual(parseReview(lines), q);
    assert.deepEqual(parseReview(JSON.parse(JSON.stringify(q))), q);
    assert.equal('alternatives' in addMistake({}, P, day(10)).abc.puzzle, false);
  });
  it('only the themes that are counted are kept', () => {
    assert.deepEqual(addMistake({}, { ...P, themes: ['crushing', 'fork', 'middlegame'] }, day(10)).abc.puzzle.themes, ['fork']);
  });
  it('a full queue fits on the account (200 kB for each kind of result)', () => {
    const long = { fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/2PP4/1PN1PN2/PB2BPPP/R2Q1RK1 b - c3 10 18', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6'], rating: 2150, themes: ['sacrifice', 'attraction', 'kingsideAttack', 'mateIn3'] };
    const q: ReviewQueue = {};
    for (let i = 0; i < REVIEW_KEPT; i++) Object.assign(q, addMistake({}, { ...long, puzzleId: `lichess-aBcD${1000 + i}` }, new Date(2026, 0, 1, 0, 0, i)));
    const lines = storedReview(q);
    assert.ok(lines.length > 800 && JSON.stringify(lines).length < 190_000, `${lines.length} lines, ${JSON.stringify(lines).length} characters`);
    assert.ok(lines[0].startsWith(`lichess-aBcD${1000 + REVIEW_KEPT - 1}|`), 'the newest stay');
  });
  it('a review is due at the moment the new daily puzzle comes, wherever the player is', () => {
    assert.equal(dayKey(new Date('2026-01-31T23:59:00Z'), 1), '2026-02-01');
    const q = addMistake({}, P, new Date('2026-12-28T22:30:00Z'));
    for (const at of ['2026-12-28T23:59:59Z', '2026-12-29T00:00:00Z']) {
      assert.equal(dueItems(q, new Date(at)).length === 1, puzzleDay(new Date(at)) === '2026-12-29', at);
    }
  });
});
