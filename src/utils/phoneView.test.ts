import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { partToShow } from './phoneView.ts';

const setup = { setupFirst: true, playing: false };
const running = { setupFirst: false, playing: true };
const result = { setupFirst: false, playing: false };
const inView = { top: 12, bottom: 470 };
const above = { top: -330, bottom: 128 };
const cut = { top: 260, bottom: 718 };
const screen = 664;

test('Start brings the board to the top, wherever it was', () => {
  assert.equal(partToShow(setup, running, inView, inView, screen), 'board');
  // Puzzles that load first: the setup is gone at once, the run is on a moment later.
  assert.equal(partToShow(setup, result, cut, inView, screen), 'board');
});

test('"Play again" and "Next puzzle" bring the board back when some of it is off the screen', () => {
  assert.equal(partToShow(result, running, above, above, screen), 'board');
  assert.equal(partToShow(result, running, cut, above, screen), 'board');
  assert.equal(partToShow(result, running, inView, above, screen), null);
});

test('a run that goes on does not move the page, one that starts over does', () => {
  assert.equal(partToShow(running, running, above, above, screen), null);
  assert.equal(partToShow({ setupFirst: false, playing: 3 }, { setupFirst: false, playing: 3 }, above, above, screen), null);
  assert.equal(partToShow({ setupFirst: false, playing: 3 }, { setupFirst: false, playing: 4 }, above, above, screen), 'board');
});

test('the end of a run does not move the page', () => {
  assert.equal(partToShow(running, result, above, above, screen), null);
});

test('"Change settings" and "Back" bring the panel back when its heading is off the screen', () => {
  assert.equal(partToShow(result, setup, above, { top: -578, bottom: 40 }, screen), 'panel');
  assert.equal(partToShow(running, setup, above, { top: 12, bottom: 600 }, screen), null);
});

test('every mode with a setup says when the player is at the board', () => {
  const pages = new URL('../pages/', import.meta.url);
  const files = [
    ...readdirSync(pages).filter((f) => f.endsWith('.tsx')).map((f) => new URL(f, pages)),
    ...readdirSync(new URL('blindfold/', pages)).filter((f) => f.endsWith('.tsx')).map((f) => new URL(`blindfold/${f}`, pages)),
    new URL('../App.tsx', import.meta.url),
  ];
  const silent = files
    .filter((f) => {
      const code = readFileSync(f, 'utf8');
      return /^\s*setupFirst=/m.test(code) && !/^\s*playing=/m.test(code);
    })
    .map((f) => f.pathname.split('/').at(-1));
  // Every game against the computer starts from the setup.
  assert.deepEqual(silent, ['PlayPage.tsx']);
});
