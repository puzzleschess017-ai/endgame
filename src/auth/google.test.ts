import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { googleStartHref, isInAppBrowser, parseOAuthHash } from './google.ts';

describe('googleStartHref', () => {
  it('goes to Supabase and comes back to the login page with the next page', () => {
    const href = googleStartHref('https://x.supabase.co/', 'https://site.com', '/daily');
    assert.equal(href, 'https://x.supabase.co/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent('https://site.com/login?next=%2Fdaily'));
  });
  it('leaves out next for the home page', () => {
    assert.ok(googleStartHref('https://x.supabase.co', 'https://site.com', '/').endsWith(encodeURIComponent('https://site.com/login')));
    const noted = new URL(new URL(googleStartHref('https://x.supabase.co', 'https://site.com', '/streak', 'lichess.org~/')).searchParams.get('redirect_to')!);
    assert.deepEqual([noted.pathname, noted.searchParams.get('next'), noted.searchParams.get('from')], ['/login', '/streak', 'lichess.org~/']);
  });
});

describe('parseOAuthHash', () => {
  it('reads the refresh token', () => {
    assert.deepEqual(parseOAuthHash('#access_token=abc.def.ghi&expires_in=3600&refresh_token=r3fr3sh_tok&token_type=bearer'), { refreshToken: 'r3fr3sh_tok' });
  });
  it('reads a cancelled sign-in', () => {
    assert.deepEqual(parseOAuthHash('#error=access_denied&error_description=x'), { error: 'Google sign-in was cancelled.' });
  });
  it('ignores other fragments', () => {
    assert.equal(parseOAuthHash('#lichess=abcdefgh&next=/'), null);
    assert.equal(parseOAuthHash(''), null);
  });
});

describe('isInAppBrowser', () => {
  it('spots Instagram and Facebook', () => {
    assert.ok(isInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101'));
    assert.ok(isInAppBrowser('Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 [FBAN/EMA;FBLC/en_US]'));
  });
  it('lets Safari and Chrome through', () => {
    assert.equal(isInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), false);
    assert.equal(isInAppBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'), false);
    assert.equal(isInAppBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'), false);
  });
});
