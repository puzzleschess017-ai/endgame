import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { UnlockLinks } from './locks.tsx';

const render = (tier: 'guest' | 'free' | 'premium') => renderToStaticMarkup(createElement(UnlockLinks, { tier }));

test('a guest is told that a free account unlocks some options, before the Premium link', () => {
  const html = render('guest');
  assert.match(html, /data-testid="create-account-link"/);
  assert.match(html, /href="\/login\?tab=signup&amp;next=%2F"/);
  assert.match(html, /Free account/);
  assert.match(html, /unlocks more options/);
  assert.match(html, /data-testid="get-premium-link"/);
  assert.ok(html.indexOf('create-account-link') < html.indexOf('get-premium-link'));
});

test('a page with its own create-account button can leave the account link out', () => {
  const html = renderToStaticMarkup(createElement(UnlockLinks, { tier: 'guest', accountLink: false }));
  assert.doesNotMatch(html, /create-account-link/);
  assert.match(html, /data-testid="get-premium-link"/);
});

test('a signed-in free account only sees the Premium link', () => {
  const html = render('free');
  assert.doesNotMatch(html, /create-account-link/);
  assert.match(html, /data-testid="get-premium-link"/);
});

test('where Premium adds only the endgames (Woodpecker), the link says that', () => {
  const link = (tier: 'guest' | 'free') => renderToStaticMarkup(createElement(UnlockLinks, { tier, endgames: true }));
  assert.match(link('free'), /Get Premium: unlock endgames/);
  assert.match(link('guest'), /unlocks endgames/);
  assert.doesNotMatch(link('free') + link('guest'), /every option/);
  assert.match(render('free'), /Get Premium: unlock every option/);
});

test('a Premium account sees no links', () => {
  assert.equal(render('premium'), '');
});
