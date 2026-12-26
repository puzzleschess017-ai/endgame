import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createAuthClient, RESET_LINK_EXPIRED, type AuthSession } from './client.ts';
import { askForReset, parseResetHash, resetIsOn } from './reset.ts';
import { AUTH_STORAGE_KEY, createAuthStore } from './store.ts';

type Answer = { status?: number; body?: unknown };
const session = { access_token: 'AT', refresh_token: 'RT', expires_in: 3600, user: { id: 'u1', email: 'ana@example.com' } };

/** The sign-in of the page against a Supabase that answers what `route` says. */
function setup(route: (path: string, body: Record<string, unknown>) => Answer) {
  const calls: { path: string; method: string; body: Record<string, unknown>; token: string }[] = [];
  const impl = (async (url: string, init: RequestInit = {}) => {
    const path = String(url).replace('https://x.supabase.co', '');
    const body = init.body ? JSON.parse(String(init.body)) : {};
    calls.push({ path, method: init.method ?? 'GET', body, token: (init.headers as Record<string, string>).Authorization });
    const { status = 200, body: answer = null } = route(path, body);
    return { ok: status < 300, status, json: async () => answer } as Response;
  }) as typeof fetch;
  const saved = new Map<string, string>();
  const store = createAuthStore({
    client: createAuthClient({ url: 'https://x.supabase.co', key: 'PUB', fetch: impl }, () => 1000),
    storage: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => void saved.set(k, v), removeItem: (k) => void saved.delete(k) },
    now: () => 1000,
    setTimer: () => 0,
    clearTimer: () => {},
  });
  return { store, calls, saved };
}

describe('the link of the "Forgot password?" email', () => {
  it('is read from the address, and only a token is taken', () => {
    assert.equal(parseResetHash('#reset=abcDEF_123-456'), 'abcDEF_123-456');
    for (const none of ['', '#', '#lichess=abcDEF_123-456', '#reset=', '#reset=short', '#reset=a b c d e f g h', '#reset=<script>alert(1)</script>']) assert.equal(parseResetHash(none), null, none);
  });

  it('gives a session that signs nobody in before the new password is saved', async () => {
    const { store, calls, saved } = setup((path) => (path === '/auth/v1/verify' ? { body: session } : path === '/auth/v1/user' ? { body: { id: 'u1' } } : { body: [{ name: 'Ana', tier: 'premium' }] }));
    const opened = await store.openResetLink('abcDEF_123-456');
    assert.ok(opened.ok);
    assert.deepEqual(calls[0].body, { type: 'recovery', token_hash: 'abcDEF_123-456' });
    assert.equal(store.getState().tier, 'guest');
    assert.equal(saved.has(AUTH_STORAGE_KEY), false);

    assert.deepEqual(await store.finishReset(opened.value, 'new-pass'), { ok: true, value: true });
    assert.deepEqual([calls[1].path, calls[1].method, calls[1].body, calls[1].token], ['/auth/v1/user', 'PUT', { password: 'new-pass' }, 'Bearer AT']);
    assert.deepEqual([store.getState().tier, store.getState().name], ['premium', 'Ana']);
    assert.ok(saved.has(AUTH_STORAGE_KEY));
  });

  it('says when it does not work any more, and keeps trying apart from that', async () => {
    const used = await setup(() => ({ status: 403, body: { error_code: 'otp_expired' } })).store.openResetLink('abcDEF_123-456');
    assert.deepEqual([used.ok, !used.ok && used.error, !used.ok && used.rejected], [false, RESET_LINK_EXPIRED, true]);
    // A server that is busy says nothing about the link: it can be opened again.
    const busy = await setup(() => ({ status: 503 })).store.openResetLink('abcDEF_123-456');
    assert.deepEqual([busy.ok, !busy.ok && busy.rejected], [false, undefined]);
  });

  it('a password that is refused can be typed again; the one the account has already is fine', async () => {
    const given: AuthSession = { accessToken: 'AT', refreshToken: 'RT', expiresAt: 4600, userId: 'u1', email: 'ana@example.com' };
    const { store, calls } = setup((path, body) => {
      if (path !== '/auth/v1/user') return { body: [] };
      return body.password === 'weak-one' ? { status: 422, body: { error_code: 'weak_password' } } : { status: 422, body: { error_code: 'same_password' } };
    });
    const short = await store.finishReset(given, 'abc');
    assert.deepEqual([short.ok, calls.length], [false, 0]);
    const weak = await store.finishReset(given, 'weak-one');
    assert.deepEqual([weak.ok, !weak.ok && weak.rejected, store.getState().tier], [false, false, 'guest']);
    assert.equal((await store.finishReset(given, 'the-old-one')).ok, true);
    assert.equal(store.getState().tier, 'free');
  });
});

describe('asking for the email', () => {
  const answer = async (reply: () => Response | Promise<Response>, run: () => Promise<unknown>) => {
    const real = globalThis.fetch;
    const asked: RequestInit[] = [];
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      asked.push(init);
      return reply();
    }) as typeof fetch;
    try {
      return { result: await run(), asked };
    } finally {
      globalThis.fetch = real;
    }
  };

  it('is offered only when the server can send it', async () => {
    assert.equal((await answer(() => Response.json({ on: true }), resetIsOn)).result, true);
    assert.equal((await answer(() => Response.json({ on: false }), resetIsOn)).result, false);
    assert.equal((await answer(() => new Response('<html>', { status: 200 }), resetIsOn)).result, false);
    assert.equal((await answer(() => Promise.reject(new TypeError('offline')), resetIsOn)).result, false);
  });

  it('sends the address and the language, and says what went wrong', async () => {
    const fine = await answer(() => Response.json({ ok: true }), () => askForReset(' ana@example.com ', 'sr'));
    assert.equal(fine.result, null);
    assert.deepEqual(JSON.parse(String(fine.asked[0].body)), { email: 'ana@example.com', lang: 'sr' });
    assert.equal((await answer(() => Response.json({ error: 'Too many attempts. Please wait a while and try again.' }, { status: 429 }), () => askForReset('a@b.com', 'en'))).result, 'Too many attempts. Please wait a while and try again.');
    assert.match(String((await answer(() => new Response('', { status: 502 }), () => askForReset('a@b.com', 'en'))).result), /could not be sent/);
    assert.match(String((await answer(() => Promise.reject(new TypeError('offline')), () => askForReset('a@b.com', 'en'))).result), /Could not reach the server/);
  });
});
