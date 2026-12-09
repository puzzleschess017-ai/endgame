import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventCounter } from './track.ts';

function fake() {
  const calls: { url: string; body: unknown }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    return new Response(null, { status: 204 });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}

describe('createEventCounter', () => {
  it('sends a known kind with its source to count_event', async () => {
    const f = fake();
    const count = createEventCounter({ url: 'https://x.supabase.co/', key: 'K', fetchImpl: f.fetchImpl });
    assert.equal(await count({ e: 'visit', s: 'instagram' }, '1.2.3.4'), 'counted');
    assert.deepEqual(f.calls, [{ url: 'https://x.supabase.co/rest/v1/rpc/count_event', body: { p_event: 'visit', p_source: 'instagram' } }]);
  });
  it('ignores unknown kinds and files an unknown source under "other"', async () => {
    const f = fake();
    const count = createEventCounter({ url: 'https://x', key: 'K', fetchImpl: f.fetchImpl });
    assert.equal(await count({ e: 'drop table', s: 'instagram' }, 'a'), 'ignored');
    assert.equal(await count(null, 'a'), 'ignored');
    await count({ e: 'solved', s: 'evil' }, 'a');
    assert.deepEqual(f.calls.map((c) => c.body), [{ p_event: 'solved', p_source: 'other' }]);
  });
  it('limits one address per minute, then lets it count again', async () => {
    const f = fake();
    let t = 0;
    const count = createEventCounter({ url: 'https://x', key: 'K', fetchImpl: f.fetchImpl, now: () => t, perMinute: 2 });
    assert.equal(await count({ e: 'visit' }, 'a'), 'counted');
    assert.equal(await count({ e: 'open' }, 'a'), 'counted');
    assert.equal(await count({ e: 'solved' }, 'a'), 'limited');
    assert.equal(await count({ e: 'solved' }, 'b'), 'counted');
    t = 61_000;
    assert.equal(await count({ e: 'solved' }, 'a'), 'counted');
  });
});
