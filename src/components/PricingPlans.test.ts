import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PricingPlans from './PricingPlans.tsx';

test('two cards, Free and Premium: Yearly is chosen at first, priced per month and billed once a year', () => {
  const html = renderToStaticMarkup(createElement(PricingPlans, { action: () => null }));
  const card = (id: string) => html.split(`data-testid="plan-${id}"`)[1].split('</section>')[0];
  const premium = card('premium');
  assert.match(premium, /^ data-billing="yearly"/);
  assert.match(premium, /aria-pressed="true" data-testid="billing-yearly"/);
  assert.match(premium, /aria-pressed="false" data-testid="billing-monthly"/);
  assert.match(premium, /Yearly, save 48%/);
  assert.match(premium, /\$2\.08/);
  assert.match(premium, /Billed yearly at \$24\.99/);
  assert.match(premium, /Endgame Trainer: all 100 endgames/);
  assert.match(premium, /Woodpecker: endgames, the Mixed level, up to 1000 puzzles, and unlimited saved sets/);
  assert.match(premium, /the last 100, every chance to train/);
  assert.match(premium, /Mate in 2: all 2142 puzzles/);
  assert.match(card('free'), /Your own games: 10 a week, every chance to solve/);
  assert.match(card('free'), /Mate in 2: 10 new puzzles a day/);
  assert.match(card('free'), /Endgame Trainer: 10 endgames/);
  assert.match(card('free'), /up to 300 puzzles, 9 cycles/);
});

test('one buy button in the Premium card, for the chosen plan, under the price and before the list', () => {
  const html = renderToStaticMarkup(createElement(PricingPlans, { action: (plan) => `BUY-${plan}`, trialDays: 7 }));
  assert.match(html, /Free for 7 days, then billed yearly at \$24\.99/);
  assert.ok(html.includes('BUY-free') && html.includes('BUY-yearly') && !html.includes('BUY-monthly'));
  assert.ok(html.indexOf('BUY-yearly') > html.indexOf('$2.08'));
  assert.ok(html.indexOf('BUY-yearly') < html.indexOf('every chance to train'));
});
