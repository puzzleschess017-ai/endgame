import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import BarChart from './BarChart.tsx';
import { MenuIcon, MODE_ITEMS } from './menuItems.tsx';

const chart = (days: number) =>
  renderToStaticMarkup(
    createElement(BarChart, {
      id: 'x', title: 'T', subtitle: 'S', color: '#fff', unit: 'u', emptyText: '-',
      data: Array.from({ length: days }, (_, i) => ({ key: `d${i}`, label: `L${i}`, fullLabel: `Day ${i}`, value: i + 1 })),
    }),
  );

test('90 days: the space between the bars is small enough that every bar can be seen', () => {
  assert.equal((chart(90).match(/style="gap:1px"/g) ?? []).length, 2);
  assert.equal((chart(30).match(/style="gap:3px"/g) ?? []).length, 2);
});

test('the last date ends at the edge of the chart, so it does not hang out of the card', () => {
  for (const days of [30, 90]) assert.match(chart(days), new RegExp(`right-0 text-xs[^>]*>L${days - 1}<`));
  assert.match(chart(7), /-translate-x-1\/2 text-xs[^>]*>L6</);
});

test('every mode on the Statistics page has the icon of the menu', () => {
  for (const { id } of MODE_ITEMS) assert.match(renderToStaticMarkup(createElement(MenuIcon, { id })), /<svg/, id);
});
