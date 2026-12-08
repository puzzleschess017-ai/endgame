import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isTrainingPath, showsSignupPrompt, signUpHref } from './signup.ts';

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

describe('isTrainingPath', () => {
  it('every training mode, where the level shows from the start', () => {
    for (const path of ['/woodpecker', '/streak', '/survival', '/coordinates', '/blindfold', '/blindfold/daily', '/daily', '/streak/']) {
      assert.equal(isTrainingPath(path), true, path);
    }
  });
  it('not the other pages', () => {
    for (const path of ['/', '/statistics', '/pricing', '/endgames', '/streaks', '/levels']) {
      assert.equal(isTrainingPath(path), false, path);
    }
  });
});

describe('signUpHref', () => {
  it('opens the sign-up tab and comes back to the page', () => {
    assert.equal(signUpHref('/streak'), '/login?tab=signup&next=%2Fstreak');
    assert.equal(signUpHref('/endgames/lucena-position'), '/login?tab=signup&next=%2Fendgames%2Flucena-position');
  });
});
