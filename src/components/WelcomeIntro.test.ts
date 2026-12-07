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

test('the outlined "Create account" button does not shine', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  assert.doesNotMatch(html.match(/<a [^>]*data-testid="welcome-signup"[^>]*>/)![0], /btn-shine/);
});

test('the shine is switched off for people who ask for less motion, and on a disabled or "still" button', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.btn-shine,\s*\.btn-shine::after \{ animation: none; \}\s*\}/);
  assert.match(css, /@keyframes btn-sweep/);
  // The glow stays still: a shadow animation repaints the whole page on every frame.
  assert.doesNotMatch(css, /@keyframes btn-glow/);
  assert.match(css, /\.btn-still,\s*\.btn-shine:disabled,\s*\.btn-shine\[aria-disabled='true'\] \{ animation: none; \}/);
  assert.match(css, /@layer components \{\s*\.btn-shine \{/);
});

test('Create account lifts a little on hover, and not for people who ask for less motion', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const tag = html.match(/<a [^>]*data-testid="welcome-signup"[^>]*>/)![0];
  assert.match(tag, /\bhover:-translate-y-0\.5\b/);
  assert.match(tag, /\bmotion-reduce:hover:translate-y-0\b/);
});

test('without anything beside the introduction it shows two whole phone screenshots', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  assert.equal((html.match(/<img [^>]*src="\/welcome\/phone-[a-z]+\.webp"/g) ?? []).length, 2);
});

test('what is given beside the introduction (the daily puzzle) takes the place of the phones', () => {
  const aside = createElement('div', { 'data-testid': 'aside-probe' });
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false, heroAside: aside }));
  assert.match(html, /data-testid="aside-probe"/);
  assert.doesNotMatch(html, /\/welcome\/phone-/);
  assert.ok(html.indexOf('data-testid="aside-probe"') < html.indexOf('data-testid="welcome-guides"'));
});

test('the prices come last, and not for someone who has Premium', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  assert.ok(html.indexOf('data-testid="welcome-premium"') > html.indexOf('data-testid="welcome-start"'));
  assert.match(html, /\$4\.99/);
  assert.doesNotMatch(renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: true, premium: true })), /welcome-premium/);
});

test('between the introduction and the prices come the Woodpecker, Blindfold and eBooks texts', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const at = (needle: string) => html.indexOf(needle);
  assert.ok(at('data-testid="welcome-start"') < at('data-testid="welcome-guides"'));
  assert.ok(at('data-testid="welcome-guides"') < at('data-testid="welcome-premium"'));
  for (const text of ['The Woodpecker Method', 'Blindfold training', 'Chess eBooks with Premium']) assert.match(html, new RegExp(text));
  // Someone with Premium has no prices to see, but still reads about the training.
  assert.match(renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: true, premium: true })), /welcome-guides/);
});

test('each of the three guides is its own row with something extra under it: the cycles, the steps, the covers', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  assert.match(html, /data-testid="cycle-example"/);
  assert.match(html, /data-testid="blindfold-steps"/);
  assert.equal((html.match(/<img [^>]*src="\/covers\/[a-z-]+\.webp"/g) ?? []).length, 7);
});

test('the small board of the blindfold steps is a mate in one, and the move shown is that mate', async () => {
  const { Chess } = await import('chess.js');
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const chess = new Chess('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
  assert.deepEqual(chess.moves().filter((move) => move.endsWith('#')), ['Qxf7#']);
  assert.match(html, /Qxf7#/);
  assert.doesNotMatch(html, /for example Qxf7#/);
});

test('the Woodpecker and Blindfold guides give their reasons, and a guest then reads why to make an account', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: false, premium: false }));
  const at = (needle: string) => html.indexOf(needle);
  assert.ok(at('data-testid="welcome-guides"') < at('data-testid="why-woodpecker"'));
  assert.ok(at('data-testid="why-woodpecker"') < at('data-testid="why-blindfold"'));
  assert.ok(at('data-testid="why-blindfold"') < at('data-testid="why-account"'));
  assert.ok(at('data-testid="why-account"') < at('data-testid="welcome-premium"'));
  // Each reason is said once on the page.
  for (const text of ['Patterns become automatic', 'Calculate deeper lines', 'Your training is saved']) {
    assert.equal(html.split(text).length - 1, 1);
  }
  const signedIn = renderToStaticMarkup(createElement(WelcomeIntro, { signedIn: true, premium: false }));
  assert.match(signedIn, /why-blindfold/);
  assert.doesNotMatch(signedIn, /why-account/);
});
