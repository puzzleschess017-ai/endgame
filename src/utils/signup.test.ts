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
