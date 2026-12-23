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
  assert.match(monthly, /sets of up to 500 puzzles/);
  assert.match(yearly, /\$2\.08/);
  assert.match(yearly, /Billed yearly at \$24\.99/);
  assert.match(yearly, /Best value/);
  assert.match(yearly, /Save \$22\.89 a year, about 6 months free/);
  assert.match(yearly, /up to 100 games/);
  assert.match(card('free'), /the 3 best to solve/);
  // The button stands under the price, before the list of what the plan holds.
  const withButton = renderToStaticMarkup(createElement(PricingPlans, { action: (plan) => `BUY-${plan}` }));
  assert.ok(withButton.indexOf('BUY-yearly') < withButton.indexOf('A weekly report'));
  // The featured (biggest) card is Yearly.
  assert.match(html.split('data-testid="plan-yearly"')[0], /md:-my-10|ring-1/);
});
