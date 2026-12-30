import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { afterSignIn, nameFromEmail, signUpHref } from './signup.ts';

describe('signUpHref', () => {
  it('opens the sign-up tab and comes back to the page', () => {
    assert.equal(signUpHref('/streak'), '/login?tab=signup&next=%2Fstreak');
    assert.equal(signUpHref('/endgames/lucena-position'), '/login?tab=signup&next=%2Fendgames%2Flucena-position');
  });
  it('sends a new account from the daily puzzle to the Dashboard', () => {
    assert.equal(signUpHref('/daily'), '/login?tab=signup&next=%2F');
    assert.equal(afterSignIn('/daily/'), '/');
    assert.equal(afterSignIn('/daily/archive'), '/daily/archive');
    assert.equal(afterSignIn('/streak'), '/streak');
  });
});

describe('nameFromEmail', () => {
  it('takes the words before the @', () => {
    assert.equal(nameFromEmail('ana.petrovic92@example.com'), 'Ana Petrovic');
    assert.equal(nameFromEmail(' MARKO_k@x.rs '), 'Marko K');
  });
  it('falls back when nothing is left', () => {
    assert.equal(nameFromEmail('1234@x.com'), 'Chess player');
    assert.equal(nameFromEmail(''), 'Chess player');
  });
  it('keeps the name short', () => {
    assert.ok(nameFromEmail(`${'a'.repeat(60)}@x.com`).length <= 32);
  });
});

it('every link to the login page tells Google not to follow it: each lesson and language would give one more address to read', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const root = new URL('../', import.meta.url);
  const files = (readdirSync(root, { recursive: true }) as string[]).filter((name) => name.endsWith('.tsx'));
  let links = 0;
  for (const name of files) {
    const code = readFileSync(new URL(name.replaceAll('\\', '/'), root), 'utf8');
    for (const [link] of code.matchAll(/href=\{?(?:["'`]\/login|(?:signUpHref|signInHref|signUpLink)\().*/g)) {
      links += 1;
      assert.match(link, / rel="nofollow"/, `${name}: ${link}`);
    }
  }
  assert.ok(links > 10);
});
