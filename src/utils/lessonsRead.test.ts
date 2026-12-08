import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeRead, nextUnread, parseRead } from './lessonsRead.ts';

test('read lessons: parse, merge and the next one', () => {
  assert.deepEqual(parseRead(['/tactics/fork', 'x', 5, '/tactics/fork']), ['/tactics/fork']);
  assert.deepEqual(mergeRead(['/a'], ['/b', '/a']).sort(), ['/a', '/b']);
  assert.equal(nextUnread(['/a', '/b', '/c'], new Set(['/a'])), '/b');
  assert.equal(nextUnread(['/a'], new Set(['/a'])), null);
});
