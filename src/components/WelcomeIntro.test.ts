import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import WelcomeIntro from './WelcomeIntro.tsx';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

test('the Start training button shines, and the welcome card has no Login button (it is at the top right)', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const tag = (testId: string) => html.match(new RegExp(`<a [^>]*data-testid="${testId}"[^>]*>`))![0];
  assert.match(tag('welcome-start'), /class="[^"]*\bbtn-shine\b/);
  assert.doesNotMatch(tag('welcome-start'), /btn-shine-late/);
  assert.doesNotMatch(html, /welcome-signin/);
});

test('the hero has one button, Start training: Log in and Sign up are in the top bar', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  assert.doesNotMatch(html, /data-testid="welcome-signup"/);
  assert.match(html, /data-testid="welcome-start"/);
});

test('the shine is switched off for people who ask for less motion, and on a disabled or "still" button', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.btn-shine,\s*\.btn-shine::after \{ animation: none; \}\s*\}/);
  assert.match(css, /@keyframes btn-sweep/);
  // The glow stays still: a shadow animation repaints the whole page on every frame.
  assert.doesNotMatch(css, /@keyframes btn-glow/);
  assert.match(css, /\.btn-still,\s*\.btn-shine:disabled,\s*\.btn-shine\[aria-disabled='true'\] \{ animation: none; \}/);
  assert.match(css, /@layer components \{\s*\.btn-shine \{/);
});


test('the prices come last, and not for someone who has Premium', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  assert.ok(html.indexOf('data-testid="welcome-premium"') > html.indexOf('data-testid="welcome-start"'));
  assert.match(html, /\$3\.99/);
  assert.doesNotMatch(renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: true, premium: true })), /welcome-premium/);
});

test('the small board of the blindfold steps is a mate in one, and the move shown is that mate', async () => {
  const { Chess } = await import('chess.js');
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const chess = new Chess('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
  assert.deepEqual(chess.moves().filter((move) => move.endsWith('#')), ['Qxf7#']);
  assert.match(html, /Qxf7#/);
  assert.doesNotMatch(html, /for example Qxf7#/);
});

test('beside the introduction: the given aside (the daily puzzle), else two phone screenshots', () => {
  const plain = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const hero = plain.slice(0, plain.indexOf('data-testid="welcome-stats"'));
  assert.equal((hero.match(/<img [^>]*src="\/welcome\/phone-[a-z]+\.webp"/g) ?? []).length, 2);
  const aside = createElement('div', { 'data-testid': 'aside-probe' });
  const withAside = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false, heroAside: aside }));
  const heroWithAside = withAside.slice(0, withAside.indexOf('data-testid="welcome-stats"'));
  assert.match(heroWithAside, /data-testid="aside-probe"/);
  assert.doesNotMatch(heroWithAside, /<img [^>]*\/welcome\/phone-/);
});

test('the sections come in order: numbers, screenshots, the method, blindfold, account, prices', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const order = ['welcome-start', 'welcome-stats', 'welcome-screens', 'welcome-method', 'welcome-blindfold', 'why-account', 'welcome-premium'];
  const at = order.map((id) => html.indexOf(`data-testid="${id}"`));
  at.forEach((pos, i) => assert.ok(pos > -1, `${order[i]} is on the page`));
  for (let i = 1; i < at.length; i++) assert.ok(at[i - 1] < at[i], `${order[i - 1]} comes before ${order[i]}`);
  // The phone screenshots of the overview, and the blindfold steps. No e-books on the home page.
  assert.equal((html.match(/<img [^>]*src="\/welcome\/phone-[a-z]+\.webp"/g) ?? []).length, 4);
  assert.match(html, /data-testid="blindfold-steps"/);
  assert.doesNotMatch(html, /\/covers\/|\/ebooks|\be-?books\b/i);
  // Expert puzzles are in Premium only: the free start does not promise them.
  assert.doesNotMatch(html, /Easy to Expert/);
});

test('the closing "free account" section is for a guest only', () => {
  const signedIn = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: true, premium: false }));
  assert.match(signedIn, /welcome-method/);
  assert.doesNotMatch(signedIn, /why-account/);
});
