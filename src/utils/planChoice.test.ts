import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseBuying } from './planChoice.ts';

test('what a guest wanted to buy is known for half an hour, and only when it is whole', () => {
  const wish = JSON.stringify({ plan: 'monthly', trialDays: 7, at: 1000 });
  assert.deepEqual(parseBuying(wish, 1000), { plan: 'monthly', trialDays: 7 });
  assert.deepEqual(parseBuying(wish, 1000 + 29 * 60_000), { plan: 'monthly', trialDays: 7 });
  assert.equal(parseBuying(wish, 1000 + 31 * 60_000), null);
  for (const raw of [null, 'nonsense', '{}', '{"plan":"weekly","trialDays":7,"at":1000}', '{"plan":"yearly","at":1000}']) assert.equal(parseBuying(raw, 1000), null, String(raw));
});
