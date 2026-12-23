import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cancelQuestion, formatLongDate, parseSubscription, subscriptionSentence } from './subscription.ts';

describe('parseSubscription', () => {
  it('reads what the server sends', () => {
    assert.deepEqual(parseSubscription({ managed: true, nextBillingDate: '2026-12-27T10:00:00.000Z', cancelScheduled: false, inTrial: true }), {
      managed: true,
      nextBillingDate: '2026-12-27T10:00:00.000Z',
      cancelScheduled: false,
      inTrial: true,
    });
    assert.equal(parseSubscription({ managed: true, nextBillingDate: null, cancelScheduled: true }).cancelScheduled, true);
  });
  it('anything else means there is nothing to manage', () => {
    const nothing = { managed: false, nextBillingDate: null, cancelScheduled: false, inTrial: false };
    for (const body of [null, undefined, 'x', 7, [], {}, { managed: 'yes' }, { error: 'down' }]) assert.deepEqual(parseSubscription(body), nothing);
    assert.equal(parseSubscription({ managed: true, nextBillingDate: 'soon' }).nextBillingDate, null, 'a date that is not a date is dropped');
  });
});

describe('subscriptionSentence', () => {
  it('says when it renews, and what a cancel means', () => {
    assert.match(subscriptionSentence({ managed: true, nextBillingDate: '2026-12-27T12:00:00.000Z', cancelScheduled: false, inTrial: false }), /^Your subscription renews on December 2[67], 2026\.$/);
    const cancelled = subscriptionSentence({ managed: true, nextBillingDate: '2026-12-27T12:00:00.000Z', cancelScheduled: true, inTrial: false });
    assert.match(cancelled, /cancelled\. You keep Premium until December 2[67], 2026/);
    assert.match(cancelled, /not be charged again/);
  });
  it('during the free days: when the first payment comes, and that a cancel costs nothing', () => {
    const trial = { managed: true, nextBillingDate: '2026-12-30T12:00:00.000Z', cancelScheduled: false, inTrial: true };
    assert.match(subscriptionSentence(trial), /^Your free days end on December (29|30|31), 2026\. The first payment comes that day; cancel before it and you pay nothing\.$/);
    assert.match(subscriptionSentence({ ...trial, cancelScheduled: true }), /cancelled\. You keep Premium until December (29|30|31), 2026, and you will not be charged\.$/);
    assert.match(subscriptionSentence({ ...trial, nextBillingDate: null }), /you pay nothing/);
  });
  it('still makes sense when Dodo gave no date', () => {
    assert.equal(subscriptionSentence({ managed: true, nextBillingDate: null, cancelScheduled: false, inTrial: false }), 'Your subscription renews automatically.');
    assert.match(subscriptionSentence({ managed: true, nextBillingDate: null, cancelScheduled: true, inTrial: false }), /until the end of the period you have paid for/);
  });
});

describe('cancelQuestion', () => {
  it('says what a cancel costs and how long Premium stays', () => {
    const info = { managed: true, nextBillingDate: '2026-12-30T12:00:00.000Z', cancelScheduled: false, inTrial: true };
    assert.match(cancelQuestion(info), /^Cancel your subscription\? You will not be charged, and you keep Premium until December (29|30|31), 2026\. After that your account goes back to Free; your results and settings stay\.$/);
    assert.match(cancelQuestion({ ...info, inTrial: false }), /You will not be charged again, and you keep Premium until December/);
    assert.match(cancelQuestion({ ...info, nextBillingDate: null }), /until the end of the period that has started\. After that/);
  });
});

describe('formatLongDate', () => {
  it('is a long English date', () => {
    assert.match(formatLongDate('2026-03-05T12:00:00.000Z'), /^March [45], 2026$/);
  });
});
