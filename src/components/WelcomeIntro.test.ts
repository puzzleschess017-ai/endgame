import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RailIcon } from './RailIcons.tsx';
import { MenuIcon } from './menuItems.tsx';
import WelcomeIntro from './WelcomeIntro.tsx';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

test('the Start training button shines, and the welcome card has no Login button (it is at the top right)', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: null }));
  const tag = (testId: string) => html.match(new RegExp(`<a [^>]*data-testid="${testId}"[^>]*>`))![0];
  assert.match(tag('welcome-start'), /class="[^"]*\bbtn-shine\b/);
  assert.doesNotMatch(tag('welcome-start'), /btn-shine-late/);
  assert.doesNotMatch(html, /welcome-signin/);
});

test('the hero has Start training and, quieter, Try blindfold, and both start at once: Log in and Sign up are in the top bar', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: null }));
  assert.doesNotMatch(html, /data-testid="welcome-signup"/);
  assert.match(html, /href="\/woodpecker\?start=1" data-testid="welcome-start"/);
  assert.match(html, /href="\/blindfold\/tactics\?start=1" data-testid="welcome-try-blindfold"/);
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
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: null }));
  assert.ok(html.indexOf('data-testid="welcome-premium"') > html.indexOf('data-testid="welcome-start"'));
  assert.match(html, /\$24\.99/);
  assert.doesNotMatch(renderToStaticMarkup(createElement(WelcomeIntro, { premium: true, heroAside: null })), /welcome-premium/);
});

test('the small board of the blindfold steps is a mate in one, and the move shown is that mate', async () => {
  const { Chess } = await import('chess.js');
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: null }));
  const chess = new Chess('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
  assert.deepEqual(chess.moves().filter((move) => move.endsWith('#')), ['Qxf7#']);
  assert.match(html, /Qxf7#/);
});

test('beside the introduction: the daily puzzle', () => {
  const aside = createElement('div', { 'data-testid': 'aside-probe' });
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: aside }));
  assert.ok(html.indexOf('aside-probe') > html.indexOf('welcome-start') && html.indexOf('aside-probe') < html.indexOf('welcome-trainings'));
});

test('the sections come in order: start, the two trainings, more ways to train, prices', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: null }));
  const order = ['welcome-start', 'welcome-aside', 'home-games', 'welcome-trainings', 'welcome-more', 'welcome-premium'];
  const at = order.map((id) => html.indexOf(`data-testid="${id}"`));
  at.forEach((pos, i) => assert.ok(pos > -1, `${order[i]} is on the page`));
  for (let i = 1; i < at.length; i++) assert.ok(at[i - 1] < at[i], `${order[i - 1]} comes before ${order[i]}`);
  assert.doesNotMatch(html, /\/ebooks|\be-?books\b/i);
  // Expert puzzles are open with a free account.
  assert.match(html, /Easy to Expert/);
});

test('the times of the cycles are marked as an example', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: null }));
  assert.match(html, /Example: the same 50 puzzles, 4 cycles/);
});

test('the visitor\'s own games come right under the introduction, and the game against the computer is not on the page', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: false, heroAside: null }));
  assert.ok(html.indexOf('data-testid="home-games"') > html.indexOf('data-testid="welcome-aside"'));
  assert.ok(html.indexOf('data-testid="home-games"') < html.indexOf('data-testid="welcome-trainings"'));
  assert.match(html, /no account needed to look/);
  assert.ok(html.includes('href="/opening-trainer"') && !html.includes('href="/play"'));
});

test('the cards of the other trainings fill their rows, and have a picture of the game and the icons of the menu', () => {
  const html = renderToStaticMarkup(createElement(WelcomeIntro, { premium: true, heroAside: null }));
  const section = html.slice(html.indexOf('data-testid="welcome-more"')).split('</section>')[0];
  const cards = section.split(/<li[ >]/).slice(1);
  assert.equal(cards.length, 9, 'three rows of three');
  assert.equal([...section.matchAll(/<li(?: [^>]*)?>/g)].filter(([li]) => !li.includes('max-sm:hidden')).length, 8, 'four rows of two on a phone');
  cards.forEach((card) => assert.match(card, /<svg /));
  for (const card of cards) assert.match(card, /data-testid="scene-[a-z0-9-]+"[^>]*>\s*<(canvas|span)/, 'a picture of the game');
  const card = (href: string) => cards.find((c) => c.includes(`href="${href}"`))!;
  for (const [id, href] of [['mate-in-2', '/mate-in-2'], ['survival', '/survival'], ['streak', '/streak'], ['opening-trainer', '/opening-trainer'], ['endgame-trainer', '/endgame-trainer']]) {
    assert.ok(card(href).includes(renderToStaticMarkup(createElement(MenuIcon, { id }))), id);
  }
  assert.ok(card('/mate-in-2').includes(renderToStaticMarkup(createElement(RailIcon, { name: 'mate', size: 30 }))));
});

test('the positions on the pictures are real ones: a mate in 2 and an endgame of the site', async () => {
  const source = readFileSync(new URL('./WelcomeIntro.tsx', import.meta.url), 'utf8');
  const strip = (id: string) => source.match(new RegExp(`case '${id}':\\s*return <Strip fen="([^"]+)"`))![1];
  const { ENDGAME_LIST } = await import('../utils/endgameTrainer.ts');
  assert.ok(ENDGAME_LIST.some((e) => e.fen.startsWith(`${strip('endgame-trainer')}/8/8/8/8 `)));
  assert.ok(readFileSync(new URL('../matein2/positions.ts', import.meta.url), 'utf8').includes(`'${strip('mate-in-2')}/8/8/8/8'`));
});
