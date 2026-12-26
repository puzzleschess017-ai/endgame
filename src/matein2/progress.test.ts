import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MATE_POSITIONS } from './positions.ts';
import { isLocked, mergeMateProgress, parseMissed } from './progress.ts';
import { mergeData, SYNCED_KEYS } from '../sync/data.ts';

test('the mate in 2 marks are kept on the account, and solved on either device stays solved', () => {
  assert.ok(SYNCED_KEYS.includes('ctg_mate2_v1'));
  assert.deepEqual(mergeMateProgress({ a: 'shown', b: 'solved' }, { a: 'solved', c: 'shown', d: 7 }), { a: 'solved', b: 'solved', c: 'shown' });
  assert.deepEqual(mergeData('mate2', null, { a: 'solved' }, 'reconcile'), { a: 'solved' });
  assert.deepEqual(mergeMateProgress('nonsense', null), {});
});

test('the puzzle of a YouTube Short is open to a free account, wherever it stands in the list', () => {
  const shorts = MATE_POSITIONS.map((position, index) => ({ ...position, index })).filter((position) => position.short);
  assert.ok(shorts.length > 0);
  assert.equal(new Set(shorts.map((position) => position.short)).size, shorts.length, 'one puzzle for each Short');
  for (const { index, ...position } of shorts) {
    assert.match(position.short!, /^[\w-]{11}$/);
    assert.equal(isLocked('free', index, position, new Set()), false);
  }
});

test('what a guest missed is a list of puzzles, and a broken save is an empty one', () => {
  assert.deepEqual(parseMissed('["a","b",7]'), ['a', 'b']);
  assert.deepEqual([parseMissed(null), parseMissed('nonsense'), parseMissed('{"a":1}')], [[], [], []]);
});
