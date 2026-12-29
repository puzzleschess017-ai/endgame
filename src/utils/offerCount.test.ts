import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cameFrom, offerKey, saveOffer } from './offerCount.ts';

const session = { accessToken: 'token', refreshToken: 'r', expiresAt: 0, userId: 'u-1', email: 'a@b.c' };

test('what is noted is one row of the account, and the first time stays', async () => {
  assert.deepEqual([offerKey('seen', 'home'), offerKey('checkout', 'yearly')], ['ctg_offer_seen_home', 'ctg_offer_checkout_yearly']);
  assert.deepEqual([cameFrom('?from=mate2-line'), cameFrom(''), cameFrom('?from=<b>')], ['mate2-line', 'menu', 'menu']);
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const doFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(null, { status: 201 });
  }) as unknown as typeof fetch;
  assert.equal(await saveOffer(session, 'ctg_offer_pricing_home', { url: 'https://db.test/', key: 'public' }, doFetch), true);
  assert.equal(calls[0].url, 'https://db.test/rest/v1/user_data?on_conflict=user_id,key');
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers.Authorization, 'Bearer token');
  assert.match(headers.Prefer, /ignore-duplicates/);
  assert.equal(calls[0].init.keepalive, true, 'also when the page is left at that moment');
  const [row] = JSON.parse(String(calls[0].init.body)) as Array<{ user_id: string; key: string; value: { at: string } }>;
  assert.deepEqual([row.user_id, row.key, Object.keys(row.value)], ['u-1', 'ctg_offer_pricing_home', ['at']]);
});

test('when it can not be saved nothing happens', async () => {
  const broken = (async () => {
    throw new Error('offline');
  }) as unknown as typeof fetch;
  assert.equal(await saveOffer(session, 'ctg_offer_pricing_home', { url: 'https://db.test', key: 'public' }, broken), false);
});
