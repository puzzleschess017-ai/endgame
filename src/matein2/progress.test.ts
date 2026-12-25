import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MATE_POSITIONS } from './positions.ts';
import { isLocked, mergeMateProgress } from './progress.ts';
import { mergeData, SYNCED_KEYS } from '../sync/data.ts';

test('the mate in 2 marks are kept on the account, and solved on either device stays solved', () => {
  assert.ok(SYNCED_KEYS.includes('ctg_mate2_v1'));
  assert.deepEqual(mergeMateProgress({ a: 'shown', b: 'solved' }, { a: 'solved', c: 'shown', d: 7 }), { a: 'solved', b: 'solved', c: 'shown' });
  assert.deepEqual(mergeData('mate2', null, { a: 'solved' }, 'reconcile'), { a: 'solved' });
  assert.deepEqual(mergeMateProgress('nonsense', null), {});
});

test('the puzzle of a YouTube Short is open to a guest, wherever it stands in the list', () => {
  const shorts = MATE_POSITIONS.map((position, index) => ({ ...position, index })).filter((position) => position.short);
  assert.ok(shorts.length > 0);
  assert.equal(new Set(shorts.map((position) => position.short)).size, shorts.length, 'one puzzle for each Short');
  for (const { index, short } of shorts) {
    assert.match(short!, /^[\w-]{11}$/);
    assert.equal(isLocked(index, 'guest', short), false);
  }
  assert.equal(isLocked(19, 'guest'), false);
  assert.equal(isLocked(20, 'guest'), true);
});
