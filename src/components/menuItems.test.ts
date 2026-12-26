import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { groupById, isHere, MENU } from './menuItems.tsx';
import { RailIcon } from './RailIcons.tsx';

test('the order of the menu, with Woodpecker as an entry of its own and not a card of Puzzles', () => {
  assert.deepEqual(MENU.map((entry) => entry.id), ['mate', 'woodpecker', 'training', 'puzzles', 'games', 'tools', 'library', 'premium']);
  assert.deepEqual(groupById('puzzles').items.map((item) => item.id), ['streak', 'survival', 'sprint']);
  for (const { icon } of MENU) assert.match(renderToStaticMarkup(createElement(RailIcon, { name: icon, size: 36 })), /<svg/, icon);
});

test('one entry of the menu is marked on every page of the menu', () => {
  const marked = (path: string) => MENU.filter((entry) => isHere(entry, path)).map((entry) => entry.id);
  assert.deepEqual(marked('/woodpecker'), ['woodpecker']);
  assert.deepEqual(marked('/puzzles'), ['puzzles']);
  assert.deepEqual(marked('/streak'), ['puzzles']);
  for (const entry of MENU) for (const { href } of [entry, ...(entry.items ?? [])]) assert.deepEqual(marked(href), [entry.id], href);
});

test('the cards on top: the drills and the tactics in Blindfold, the two trainers in Tools', () => {
  assert.deepEqual(groupById('training').items.map((item) => item.id), ['blindfold-drills', 'blindfold', 'coordinates', 'blindfold-play']);
  assert.deepEqual(groupById('tools').items.map((item) => item.id), ['opening-trainer', 'endgame-trainer', 'analysis', 'editor']);
});
