import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { promoRunning } from './promo.ts';

describe('promoRunning', () => {
  const promo = { active: true, endsAt: '2026-12-11T23:59:59+01:00' };
  it('runs until the end time', () => {
    assert.equal(promoRunning(new Date('2026-12-04T16:00:00+01:00'), promo), true);
    assert.equal(promoRunning(new Date('2026-12-11T23:59:59+01:00'), promo), true);
  });
  it('stops after the end time', () => {
    assert.equal(promoRunning(new Date('2026-12-12T00:00:00+01:00'), promo), false);
  });
  it('stops when switched off', () => {
    assert.equal(promoRunning(new Date('2026-12-04T16:00:00+01:00'), { ...promo, active: false }), false);
  });
  it('a broken end time never shows the banner', () => {
    assert.equal(promoRunning(new Date('2026-12-04T16:00:00+01:00'), { ...promo, endsAt: 'soon' }), false);
  });
});
