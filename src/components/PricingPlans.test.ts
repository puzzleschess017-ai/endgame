import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PricingPlans from './PricingPlans.tsx';

test('Yearly is the featured plan, priced per month and billed once a year', () => {
  const html = renderToStaticMarkup(createElement(PricingPlans, { action: () => null }));
  const card = (id: string) => html.split(`data-testid="plan-${id}"`)[1].split('</section>')[0];
  const monthly = card('monthly');
  const yearly = card('yearly');
  // The two paid plans open the same: Yearly lists it all, Monthly says so instead of repeating the list.
  assert.match(yearly, /up to 500 puzzles, 9 cycles/);
  assert.match(yearly, /Save \$22\.89 a year/);
  assert.match(monthly, /the same as Yearly/);
  assert.doesNotMatch(monthly, /up to 500 puzzles/);
  assert.match(yearly, /\$2\.08/);
  assert.match(yearly, /Billed yearly at \$24\.99/);
  assert.match(yearly, /Best value/);
  assert.match(yearly, /the last 100, every chance to train/);
  assert.match(card('free'), /Your own games: 10 a week, every chance to solve/);
  assert.match(card('free'), /Mate in 2: the first 200 puzzles/);
  assert.match(yearly, /Mate in 2: all 972 puzzles/);
  // The button stands under the price, before the list of what the plan holds.
  const withButton = renderToStaticMarkup(createElement(PricingPlans, { action: (plan) => `BUY-${plan}` }));
  assert.ok(withButton.indexOf('BUY-yearly') < withButton.indexOf('every chance to train'));
  // The featured (biggest) card is Yearly, until another one is clicked.
  assert.equal(html.split('data-picked="true"').length, 2);
  assert.match(yearly, /^ data-picked="true"/);
});
