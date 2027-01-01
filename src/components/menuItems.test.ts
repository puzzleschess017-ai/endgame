import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { lookup, type Dict } from '../i18n/lookup.ts';
import { ABOUT_PARAGRAPHS } from '../utils/aboutText.ts';
import { groupById, isHere, MENU, MenuIcon, SITE_PARTS } from './menuItems.tsx';
import { RailIcon } from './RailIcons.tsx';

test('the order of the menu, with Woodpecker as an entry of its own and not a card of Challenges', () => {
  assert.deepEqual(MENU.map((entry) => entry.id), ['woodpecker', 'mate', 'analyze', 'endgames', 'openings', 'training', 'puzzles', 'tools', 'premium']);
  assert.deepEqual(groupById('puzzles').items.map((item) => item.id), ['rated-puzzles', 'streak', 'survival', 'sprint', 'spot-the-blunder', 'chess-eval', 'pawn-memory', 'memory-cards', 'knights-tour', 'eight-queens']);
  for (const { icon } of MENU) assert.match(renderToStaticMarkup(createElement(RailIcon, { name: icon, size: 36 })), /<svg/, icon);
});

test('one entry of the menu is marked on every page of the menu', () => {
  const marked = (path: string) => MENU.filter((entry) => isHere(entry, path)).map((entry) => entry.id);
  assert.deepEqual(marked('/woodpecker'), ['woodpecker']);
  assert.deepEqual(marked('/puzzles'), ['puzzles']);
  assert.deepEqual(marked('/streak'), ['puzzles']);
  for (const entry of MENU) for (const { href } of [entry, ...(entry.items ?? [])]) assert.deepEqual(marked(href), [entry.id], href);
});

test('the cards on top: the drills and the tactics in Blindfold, Your Games with Analyze and not in Tools, the theory of the openings and the endgames not there but with their trainers', () => {
  assert.deepEqual(groupById('training').items.map((item) => item.id), ['blindfold-drills', 'blindfold', 'coordinates', 'blindfold-play']);
  const tools = groupById('tools');
  assert.deepEqual(tools.items.map((item) => item.id), ['editor', 'clock', 'tactics', 'legends']);
  for (const [path, entry] of [['/games', 'analyze'], ['/analysis', 'analyze'], ['/endgames/lucena-position', 'endgames'], ['/openings', 'openings'], ['/opening-trainer', 'openings']]) {
    assert.deepEqual(MENU.filter((e) => isHere(e, path)).map((e) => e.id), [entry], path);
  }
});

test('the About page has every page of the menu, each with its icon, and says it in every language', () => {
  const pages = MENU.filter((entry) => entry.id !== 'premium').flatMap((entry) => [entry.href, ...(entry.items ?? []).map((item) => item.href)]);
  const shown = SITE_PARTS.flatMap((part) => [part.href, ...part.items.map((item) => item.href)]);
  assert.deepEqual(shown, [...pages, '/review']);
  for (const part of SITE_PARTS) assert.match(renderToStaticMarkup(createElement(MenuIcon, { id: part.id })), /<svg/, part.id);
  const texts = [...Object.values(ABOUT_PARAGRAPHS), ...SITE_PARTS.map((part) => part.text)];
  const dir = new URL('../i18n/lang/', import.meta.url);
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    const dict = JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as Dict;
    for (const text of texts) assert.ok(lookup(dict, file.slice(0, -5), text), `${file}: ${text}`);
  }
});
