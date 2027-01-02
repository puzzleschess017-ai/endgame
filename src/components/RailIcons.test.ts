import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NAV_GROUPS, REVIEW_ITEM } from './menuItems.tsx';
import { Glyph, glyphColour } from './RailIcons.tsx';
import * as small from './icons.tsx';

test('every card has an icon in the green of the logo, Premium in gold', () => {
  for (const { icon } of [...NAV_GROUPS.flatMap((group) => group.items), REVIEW_ITEM]) {
    assert.match(renderToStaticMarkup(createElement(Glyph, { name: icon })), /class="sign-soft[^>]* d="[Mm]/, icon);
    assert.equal(glyphColour(icon), '#39ff88', icon);
  }
  assert.equal(glyphColour('premium'), '#fbbf24');
  assert.match(renderToStaticMarkup(createElement(Glyph, { name: 'premium' })), /sign-gold/);
});

test('the gradients of the icons are in the page', () => {
  const page = readFileSync('index.html', 'utf8');
  for (const id of ['sign-green', 'sign-gold']) assert.ok(page.includes(`id="${id}"`), id);
});

test('every small icon draws something and takes a class', () => {
  for (const [name, Icon] of Object.entries(small)) assert.match(renderToStaticMarkup(createElement(Icon, { className: 'w-4' })), /class="icon w-4"><path d="[Mm]/, name);
});

test('the site has one set of icons', () => {
  for (const file of readdirSync('src', { recursive: true }) as string[]) {
    if (/\.tsx$/.test(file)) assert.doesNotMatch(readFileSync(`src/${file}`, 'utf8'), /from 'lucide/, file);
  }
});
