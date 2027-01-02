import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NAV_GROUPS, REVIEW_ITEM } from './menuItems.tsx';
import { Glyph, glyphColour } from './RailIcons.tsx';
import * as small from './icons.tsx';

test('every card has an icon in a colour of its own, and the amber is Premium alone', () => {
  for (const { icon } of [...NAV_GROUPS.flatMap((group) => group.items), REVIEW_ITEM]) {
    const markup = renderToStaticMarkup(createElement(Glyph, { name: icon }));
    assert.match(markup, /class="sign-(?:soft|line)[^>]* d="[Mm]/, icon);
    assert.ok(markup.includes(`--sign:${glyphColour(icon)}`), icon);
    assert.notEqual(glyphColour(icon), glyphColour('premium'), icon);
  }
});

test('every small icon draws something and takes a class', () => {
  for (const [name, Icon] of Object.entries(small)) assert.match(renderToStaticMarkup(createElement(Icon, { className: 'w-4' })), /class="icon w-4"><path d="[Mm]/, name);
});

test('the site has one set of icons', () => {
  for (const file of readdirSync('src', { recursive: true }) as string[]) {
    if (/\.tsx$/.test(file)) assert.doesNotMatch(readFileSync(`src/${file}`, 'utf8'), /from 'lucide/, file);
  }
});
