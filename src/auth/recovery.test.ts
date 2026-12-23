import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAuthClient } from './client.ts';
import { parseRecoveryHash } from './recovery.ts';

const session = { accessToken: 'token', refreshToken: 'refresh', expiresAt: 0, userId: 'u1', email: 'a@b.co' };

function client(answer: { status: number; body: unknown }) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const doFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(answer.body), { status: answer.status });
  }) as unknown as typeof fetch;
  return { calls, auth: createAuthClient({ url: 'https://x.supabase.co', key: 'k', fetch: doFetch }) };
}

test('the link of the reset email is told apart from a Google sign-in', () => {
  assert.deepEqual(parseRecoveryHash('#access_token=a&refresh_token=abc123xyz&type=recovery'), { refreshToken: 'abc123xyz' });
  assert.equal(parseRecoveryHash('#access_token=a&refresh_token=abc123xyz'), null);
  assert.equal(parseRecoveryHash(''), null);
  const expired = parseRecoveryHash('#error=access_denied&error_code=otp_expired&error_description=x');
  assert.ok(expired && 'error' in expired && /expired/.test(expired.error));
});

test('asking for a new password sends the email address and the way back', async () => {
  const { calls, auth } = client({ status: 200, body: {} });
  assert.deepEqual(await auth.requestPasswordReset(' a@b.co ', 'https://site.com/login'), { ok: true, value: true });
  assert.equal(calls[0].url, 'https://x.supabase.co/auth/v1/recover?redirect_to=https%3A%2F%2Fsite.com%2Flogin');
  assert.deepEqual(JSON.parse(String(calls[0].init.body)), { email: 'a@b.co' });
  assert.equal((await auth.requestPasswordReset('nonsense', 'x')).ok, false);
  assert.equal(calls.length, 1, 'nothing is sent for a broken address');
});

test('a new password is saved with the token of the person signed in', async () => {
  const { calls, auth } = client({ status: 200, body: {} });
  assert.equal((await auth.updatePassword(session, 'secret1')).ok, true);
  assert.equal(calls[0].init.method, 'PUT');
  assert.equal((calls[0].init.headers as Record<string, string>).Authorization, 'Bearer token');
  assert.equal((await auth.updatePassword(session, '123')).ok, false);
  const same = await client({ status: 422, body: { error_code: 'same_password' } }).auth.updatePassword(session, 'secret1');
  assert.ok(!same.ok && /different/.test(same.error));
});
