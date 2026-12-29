import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MATE_POSITIONS } from './positions.ts';
import { isLocked, mergeMateProgress, mergeToday, nextIndex, parseMissed, playedOn, withPlayed } from './progress.ts';
import { mergeData, SYNCED_KEYS } from '../sync/data.ts';

test('the mate in 2 marks are kept on the account, and solved on either device stays solved', () => {
  assert.ok(SYNCED_KEYS.includes('ctg_mate2_v1'));
  assert.deepEqual(mergeMateProgress({ a: 'shown', b: 'solved' }, { a: 'solved', c: 'shown', d: 7 }), { a: 'solved', b: 'solved', c: 'shown' });
  assert.deepEqual(mergeData('mate2', null, { a: 'solved' }, 'reconcile'), { a: 'solved' });
  assert.deepEqual(mergeMateProgress('nonsense', null), {});
});

test('the next puzzle is the next one without a mark, and after the last one the search starts again', () => {
  const setups = ['a', 'b', 'c', 'd'];
  assert.equal(nextIndex(0, setups, {}), 1);
  assert.equal(nextIndex(0, setups, { a: 'solved', b: 'solved', c: 'shown' }), 3);
  assert.equal(nextIndex(3, setups, { a: 'solved', d: 'solved' }), 1);
  assert.equal(nextIndex(3, setups, { a: 'solved', b: 'solved', c: 'solved', d: 'solved' }), 0, 'all have one: simply the next');
});

test('the puzzle of a YouTube Short is open to a free account, wherever it stands in the list', () => {
  const shorts = MATE_POSITIONS.filter((position) => position.short);
  assert.ok(shorts.length > 0);
  assert.equal(new Set(shorts.map((position) => position.short)).size, shorts.length, 'one puzzle for each Short');
  const today = new Set(MATE_POSITIONS.filter((position) => !position.short).slice(0, 10).map((position) => position.setup));
  for (const position of shorts) {
    assert.match(position.short!, /^[\w-]{11}$/);
    assert.equal(isLocked('free', position, { ever: new Set(), today }), false);
  }
  assert.equal(isLocked('free', MATE_POSITIONS[500], { ever: new Set(), today }), true, 'the ten of today are played');
});

test('what a guest missed is a list of puzzles, and a broken save is an empty one', () => {
  assert.deepEqual(parseMissed('["a","b",7]'), ['a', 'b']);
  assert.deepEqual([parseMissed(null), parseMissed('nonsense'), parseMissed('{"a":1}')], [[], [], []]);
});

test('the puzzles of the day are counted once each, and start again with the next day', () => {
  let today = withPlayed(null, '2026-12-29', 'b');
  today = withPlayed(withPlayed(today, '2026-12-29', 'a'), '2026-12-29', 'b');
  assert.deepEqual(today, { day: '2026-12-29', played: ['a', 'b'] });
  assert.equal(playedOn('2026-12-29', today).size, 2);
  assert.equal(playedOn('2026-12-30', today).size, 0);
  assert.deepEqual(withPlayed(today, '2026-12-30', 'c'), { day: '2026-12-30', played: ['c'] });
});

test('the puzzles of the day are the same on every device of an account', () => {
  assert.ok(SYNCED_KEYS.includes('ctg_mate2_today_v1'));
  const now = new Date('2026-12-29T10:00:00Z');
  const phone = { day: '2026-12-29', played: ['c', 'a'] };
  const laptop = { day: '2026-12-29', played: ['b', 'a'] };
  const both = { day: '2026-12-29', played: ['a', 'b', 'c'] };
  assert.deepEqual(mergeToday(phone, laptop, now), both);
  assert.deepEqual(mergeToday(laptop, phone, now), both);
  assert.deepEqual(mergeToday(both, both, now), both);
  // The later day; and a day that has not come yet, from a device with a wrong clock, does not count.
  assert.deepEqual(mergeToday({ day: '2026-12-28', played: ['x'] }, phone, now)?.played, ['a', 'c']);
  assert.deepEqual(mergeToday({ day: '2031-01-01', played: ['x'] }, phone, now)?.played, ['a', 'c']);
  assert.equal(mergeToday({ day: '2031-01-01', played: ['x'] }, null, now), null);
  assert.equal(mergeToday('nonsense', { day: 7, played: [] }, now), null);
});
