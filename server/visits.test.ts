import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVisitCounter, isBot, parseHit, pathOf, sourceOf, supabaseVisitWriter, zoneOf, type VisitRow } from './visits.ts';

const HOST = 'chesstacticsguide.com';

test('sourceOf: social sites, search engines, our own site and utm_source', () => {
  assert.equal(sourceOf('https://l.instagram.com/?u=x', undefined, HOST), 'instagram');
  assert.equal(sourceOf('https://www.instagram.com/', undefined, HOST), 'instagram');
  assert.equal(sourceOf('https://m.youtube.com/shorts/abc', undefined, HOST), 'youtube');
  assert.equal(sourceOf('https://www.google.rs/', undefined, HOST), 'google');
  assert.equal(sourceOf('https://www.chesstacticsguide.com/streak', undefined, HOST), 'direct');
  assert.equal(sourceOf('', undefined, HOST), 'direct');
  assert.equal(sourceOf('not a url', undefined, HOST), 'direct');
  assert.equal(sourceOf('https://someblog.net/post', undefined, HOST), 'someblog.net');
  assert.equal(sourceOf('', 'ig', HOST), 'instagram');
  assert.equal(sourceOf('https://google.com', 'Newsletter', HOST), 'newsletter');
  assert.equal(sourceOf('', '<script>', HOST), 'direct');
});

test('zoneOf and pathOf accept only plain values', () => {
  assert.equal(zoneOf('Europe/Budapest'), 'Europe/Budapest');
  assert.equal(zoneOf('America/Argentina/Buenos_Aires'), 'America/Argentina/Buenos_Aires');
  assert.equal(zoneOf('UTC'), 'UTC');
  assert.equal(zoneOf('<b>'), 'unknown');
  assert.equal(zoneOf(42), 'unknown');
  assert.equal(pathOf('/daily?utm_source=ig'), '/daily');
  assert.equal(pathOf('/endgames/lucena-position/'), '/endgames/lucena-position');
  assert.equal(pathOf('/'), '/');
  assert.equal(pathOf('/<x>'), '/other');
});

test('parseHit: the first page of a visit keeps its source, later pages are internal', () => {
  assert.deepEqual(parseHit(JSON.stringify({ path: '/daily', ref: 'https://l.instagram.com/', zone: 'Europe/Belgrade', entry: true }), HOST), {
    path: '/daily',
    source: 'instagram',
    zone: 'Europe/Belgrade',
    entry: true,
  });
  assert.equal(parseHit({ path: '/streak', ref: 'https://l.instagram.com/', zone: 'Europe/Belgrade' }, HOST)?.source, 'internal');
  assert.equal(parseHit('{bad json', HOST), undefined);
  assert.equal(parseHit(null, HOST), undefined);
});

test('bots are not counted', () => {
  assert.ok(isBot('Mozilla/5.0 (compatible; Googlebot/2.1)'));
  assert.ok(isBot(undefined));
  assert.ok(!isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Instagram 350.0'));
});

test('the counter adds hits up per day, page, source and zone and writes the totals once', async () => {
  const written: VisitRow[][] = [];
  const counter = createVisitCounter({ write: async (rows) => void written.push(rows), now: () => new Date('2026-12-01T10:00:00Z'), intervalMs: 1e9 });
  const hit = { path: '/daily', source: 'instagram', zone: 'Europe/Budapest', entry: true };
  counter.add(hit);
  counter.add(hit);
  counter.add({ ...hit, path: '/streak', source: 'internal', entry: false });
  await counter.flush();
  await counter.flush();
  counter.stop();
  assert.equal(written.length, 1);
  assert.deepEqual(
    written[0].sort((a, b) => a.path.localeCompare(b.path)),
    [
      { day: '2026-12-01', path: '/daily', source: 'instagram', zone: 'Europe/Budapest', views: 2, entries: 2 },
      { day: '2026-12-01', path: '/streak', source: 'internal', zone: 'Europe/Budapest', views: 1, entries: 0 },
    ],
  );
});

test('a flood of different values is capped, and a failed write does not throw', async () => {
  const counter = createVisitCounter({ write: async () => { throw new Error('down'); }, intervalMs: 1e9, maxKeys: 3 });
  for (let i = 0; i < 10; i++) counter.add({ path: `/p${i}`, source: 'direct', zone: 'UTC', entry: true });
  assert.equal(counter.pendingRows().length, 3);
  await counter.flush();
  counter.stop();
});

test('the Supabase writer calls add_site_visits with the service key', async () => {
  let seen: { url: string; init: RequestInit } | undefined;
  const write = supabaseVisitWriter({
    url: 'https://x.supabase.co/',
    serviceKey: 'sb_secret_abc',
    fetchImpl: (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch,
  });
  await write([{ day: '2026-12-01', path: '/', source: 'direct', zone: 'UTC', views: 1, entries: 1 }]);
  assert.equal(seen?.url, 'https://x.supabase.co/rest/v1/rpc/add_site_visits');
  assert.equal((seen?.init.headers as Record<string, string>).apikey, 'sb_secret_abc');
  assert.match(String(seen?.init.body), /"rows":\[/);
});
