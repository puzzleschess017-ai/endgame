import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hitBody } from './visits.ts';

test('the first page carries the referrer and utm_source, later pages only the path and zone', () => {
  const env = { referrer: 'https://l.instagram.com/', search: '?utm_source=ig&x=1', zone: 'Europe/Budapest' };
  assert.deepEqual(hitBody('/daily', true, env), {
    path: '/daily',
    zone: 'Europe/Budapest',
    entry: true,
    ref: 'https://l.instagram.com/',
    utm: 'ig',
  });
  assert.deepEqual(hitBody('/streak', false, env), { path: '/streak', zone: 'Europe/Budapest', entry: false });
  assert.deepEqual(hitBody('/', true, { referrer: '', search: '', zone: '' }), { path: '/', zone: '', entry: true });
});
