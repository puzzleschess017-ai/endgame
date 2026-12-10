import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { afterSignIn, nameFromEmail, showsSignupPrompt, signUpHref } from './signup.ts';

describe('showsSignupPrompt', () => {
  it('the training pages, the tools and the whole library', () => {
    for (const path of ['/woodpecker', '/streak', '/blindfold', '/blindfold/daily', '/daily', '/survival', '/coordinates', '/editor', '/analysis', '/endgames', '/openings', '/tactics', '/ebooks']) {
      assert.equal(showsSignupPrompt(path), true, path);
    }
  });
  it('a lesson is part of its library, and a slash at the end does not matter', () => {
    assert.equal(showsSignupPrompt('/endgames/lucena-position'), true);
    assert.equal(showsSignupPrompt('/openings/italian-game'), true);
    assert.equal(showsSignupPrompt('/tactics/fork/'), true);
    assert.equal(showsSignupPrompt('/streak/'), true);
  });
  it('not Home, Pricing, Statistics, the login and the legal pages', () => {
    for (const path of ['/', '/pricing', '/statistics', '/login', '/about', '/privacy', '/terms', '/refunds', '/contact']) {
      assert.equal(showsSignupPrompt(path), false, path);
    }
  });
  it('a path that only starts with the same letters is not the page', () => {
    assert.equal(showsSignupPrompt('/streaks'), false);
    assert.equal(showsSignupPrompt('/analysis-tools'), false);
  });
});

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
