import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountAge, arrivalOf, saveArrival } from './arrival.ts';
import { packArrival, unpackArrival } from './arrivalWord.ts';

const visit = (referrer: string, extra: Partial<Parameters<typeof arrivalOf>[0]> = {}) =>
  arrivalOf({ referrer, search: '', path: '/woodpecker', host: 'www.chesstacticsguide.com', userAgent: 'Mozilla/5.0', ...extra });

test('the site with the link is the source, under one name for all its addresses', () => {
  assert.deepEqual(visit('https://lichess.org/@/someone'), { from: 'lichess.org', page: '/woodpecker' });
  for (const host of ['l.instagram.com', 'www.instagram.com', 'instagram.com']) assert.equal(visit(`https://${host}/`).from, 'instagram.com');
  for (const host of ['m.facebook.com', 'l.facebook.com', 'lm.facebook.com', 'fb.me']) assert.equal(visit(`https://${host}/x`).from, 'facebook.com');
  for (const host of ['www.google.com', 'www.google.rs', 'www.google.co.uk']) assert.equal(visit(`https://${host}/`).from, 'google.com');
  assert.equal(visit('android-app://com.google.android.gm/').from, 'gmail');
  assert.equal(visit('https://chatgpt.com/').from, 'chatgpt.com');
});

test('utm_source comes first; an app without a referrer is known by its browser; else the visit is direct', () => {
  assert.equal(visit('https://l.instagram.com/', { search: '?utm_source=ig&utm_medium=social' }).from, 'ig');
  assert.equal(visit('', { search: '?utm_source=<b>Bio Link</b>' }).from, 'bbiolinkb');
  assert.equal(visit('', { userAgent: 'Mozilla/5.0 (iPhone) Instagram 300.0' }).from, 'instagram.com');
  assert.equal(visit('').from, 'direct');
});

test('a page loaded again, or a return from a sign-in, is not a source', () => {
  for (const referrer of ['https://www.chesstacticsguide.com/', 'https://accounts.google.com/', 'https://nn.supabase.co/']) assert.equal(visit(referrer).from, 'unknown');
});

test('through another site and back in one word, and nothing else is taken from the address', () => {
  const arrival = visit('https://lichess.org/');
  assert.deepEqual(unpackArrival(packArrival(arrival)), arrival);
  for (const bad of [null, '', 'lichess.org', 'a b~/x', 'x~//evil.com?a=1', 'x~javascript:1', `${'x'.repeat(61)}~/`]) assert.equal(unpackArrival(bad), null, String(bad));
});

const token = (iat: number) => `h.${Buffer.from(JSON.stringify({ iat })).toString('base64url')}.s`;
const at = Date.parse('2026-12-28T12:00:00Z') / 1000;

test('only a new account gets it, once', async () => {
  assert.equal(accountAge(token(at + 5), '2026-12-28T12:00:00+00:00'), 5);
  assert.equal(accountAge('nonsense', '2026-12-28T12:00:00+00:00'), null);
  const run = async (iat: number, status = 200) => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fake = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return init?.method === 'POST' ? new Response(null, { status: 201 }) : Response.json([{ created_at: '2026-12-28T12:00:00+00:00' }], { status });
    }) as unknown as typeof fetch;
    const session = { accessToken: token(iat), refreshToken: 'r', expiresAt: 0, userId: 'u-1', email: '' };
    const saved = await saveArrival(session, 'google', { url: 'https://x.supabase.co/', key: 'k' }, fake, { from: 'lichess.org', page: '/' });
    return { saved, calls };
  };
  const fresh = await run(at + 3);
  assert.equal(fresh.saved, true);
  assert.equal(fresh.calls[1].url, 'https://x.supabase.co/rest/v1/user_data?on_conflict=user_id,key');
  assert.match(String((fresh.calls[1].init!.headers as Record<string, string>).Prefer), /ignore-duplicates/);
  assert.deepEqual(JSON.parse(String(fresh.calls[1].init!.body)), [{ user_id: 'u-1', key: 'ctg_arrival_v1', value: { from: 'lichess.org', page: '/', by: 'google' } }]);
  assert.deepEqual([(await run(at + 86_400)).saved, (await run(at + 86_400)).calls.length], [false, 1], 'an old account');
  assert.equal((await run(at + 3, 500)).saved, false);
});
