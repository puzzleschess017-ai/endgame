import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import EnginePanel from './EnginePanel.tsx';
import type { EngineState } from '../hooks/useEngine.ts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const draw = (state: EngineState) =>
  renderToStaticMarkup(createElement(EnginePanel, { tier: 'guest', fen: START, on: true, onToggle: () => {}, state, onHover: () => {}, onPlay: () => {} }));

test('the card of the engine has three lines at every moment, so nothing under it moves', () => {
  const line = { multipv: 1, depth: 9, pv: ['e2e4', 'e7e5'], cp: 30 } as unknown as EngineState['lines'][number];
  const states: EngineState[] = [
    { status: 'loading', lines: [], depth: 0 },
    { status: 'thinking', lines: [], depth: 0 },
    { status: 'thinking', lines: [line], depth: 9 },
    { status: 'over', lines: [], depth: 0 },
  ];
  for (const state of states) assert.equal(draw(state).match(/<li/g)?.length, 3, state.status);
  assert.match(draw(states[2]), /1\. e4 e5/);
  assert.match(draw(states[3]), /The game is over/);
});

test('an engine that does not start says so', () => {
  assert.match(draw({ status: 'error', lines: [], depth: 0 }), /role="alert"/);
});
