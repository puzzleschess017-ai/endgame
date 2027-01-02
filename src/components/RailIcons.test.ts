import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NAV_GROUPS, REVIEW_ITEM } from './menuItems.tsx';
import { Glyph, glyphColour, tilePaint } from './RailIcons.tsx';
import * as small from './icons.tsx';

test('every card has a tile with a sign and a colour', () => {
  for (const { icon } of [...NAV_GROUPS.flatMap((group) => group.items), REVIEW_ITEM]) {
    assert.match(renderToStaticMarkup(createElement(Glyph, { name: icon })), /class="tile".*<path[^>]* d="[Mm]/, icon);
    assert.notEqual(glyphColour(icon), '#ffffff', icon);
  }
});

test('the paint of a tile is a gradient of the colour itself', () => {
  assert.match(tilePaint('#60a5fa'), /^linear-gradient\(165deg, hsl\(213 /);
  assert.doesNotMatch(tilePaint('#808080'), /NaN/);
});

test('every small icon draws something and takes a class', () => {
  for (const [name, Icon] of Object.entries(small)) assert.match(renderToStaticMarkup(createElement(Icon, { className: 'w-4' })), /class="icon w-4"><path d="[Mm]/, name);
});

test('the site has one set of icons', () => {
  for (const file of readdirSync('src', { recursive: true }) as string[]) {
    if (/\.tsx$/.test(file)) assert.doesNotMatch(readFileSync(`src/${file}`, 'utf8'), /from 'lucide/, file);
  }
});
