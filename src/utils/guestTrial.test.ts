import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GUEST_BLINDFOLD_ROUND, parseTrialStore, signUpLink } from './guestTrial.ts';

describe('guest trial', () => {
  it('reads what was tried and ignores anything else', () => {
    assert.deepEqual(parseTrialStore(null), {});
    assert.deepEqual(parseTrialStore('not json'), {});
    assert.deepEqual(parseTrialStore('[true]'), {});
    assert.deepEqual(parseTrialStore('{"woodpecker":true,"blindfold":"yes","x":true}'), { woodpecker: true });
    assert.deepEqual(parseTrialStore('{"woodpecker":true,"blindfold":true}'), { woodpecker: true, blindfold: true });
  });
  it('a trial round is shorter than a real one', () => {
    assert.equal(GUEST_BLINDFOLD_ROUND, 5);
  });
  it('the sign-up link comes back to the page', () => {
    assert.equal(signUpLink('/woodpecker'), '/login?tab=signup&next=%2Fwoodpecker');
  });
});
