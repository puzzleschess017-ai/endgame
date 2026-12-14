import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allUrls, dailyUrls, indexNowBody, INDEXNOW_KEY, isPublicSite, submitIndexNow } from './indexnow.ts';

const SITE = 'https://www.example.org';
const NOW = new Date('2026-12-14T00:05:00Z');

test('the key is 32 hex characters and the body names the host and where the key is', () => {
  assert.match(INDEXNOW_KEY, /^[0-9a-f]{32}$/);
  const body = indexNowBody(SITE, [`${SITE}/daily`]);
  assert.equal(body.host, 'www.example.org');
  assert.equal(body.keyLocation, `${SITE}/${INDEXNOW_KEY}.txt`);
});

test('all addresses come from the sitemap; the daily ones are today\'s page, the archive and yesterday', () => {
  const all = allUrls(SITE, NOW);
  assert.ok(all.length > 100 && all.includes(`${SITE}/woodpecker`));
  const daily = dailyUrls(SITE, NOW);
  assert.ok(daily.includes(`${SITE}/daily`));
  assert.ok(daily.includes(`${SITE}/daily/2026-12-13`));
  assert.ok(daily.length < 30);
});

test('only public https addresses are announced', () => {
  assert.ok(isPublicSite('https://www.chesstacticsguide.com'));
  assert.ok(!isPublicSite('http://localhost:3000'));
  assert.ok(!isPublicSite('https://app.onrender.com'));
});

test('a failed request never throws', async () => {
  const status = await submitIndexNow(SITE, [`${SITE}/`], (async () => {
    throw new Error('offline');
  }) as typeof fetch);
  assert.equal(status, null);
  let sent: unknown;
  const ok = await submitIndexNow(SITE, [`${SITE}/`], (async (_u: unknown, init?: RequestInit) => {
    sent = JSON.parse(String(init?.body));
    return new Response(null, { status: 202 });
  }) as typeof fetch);
  assert.equal(ok, 202);
  assert.deepEqual((sent as { urlList: string[] }).urlList, [`${SITE}/`]);
});
