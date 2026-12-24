import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeMateProgress } from './progress.ts';
import { mergeData, SYNCED_KEYS } from '../sync/data.ts';

test('the mate in 2 marks are kept on the account, and solved on either device stays solved', () => {
  assert.ok(SYNCED_KEYS.includes('ctg_mate2_v1'));
  assert.deepEqual(mergeMateProgress({ a: 'shown', b: 'solved' }, { a: 'solved', c: 'shown', d: 7 }), { a: 'solved', b: 'solved', c: 'shown' });
  assert.deepEqual(mergeData('mate2', null, { a: 'solved' }, 'reconcile'), { a: 'solved' });
  assert.deepEqual(mergeMateProgress('nonsense', null), {});
});
