import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { partToShow, wayOnShift } from './phoneView.ts';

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

test('a run that the page starts itself brings the board to the top too, as Start does', () => {
  // "Start training" on Home: no setup before it. On a high phone everything is on the screen under the header already.
  assert.equal(partToShow(result, running, inView, cut, screen), null);
  assert.equal(partToShow(result, running, inView, cut, screen, true), 'board');
  // Going from one part of the puzzle to the next is not a start.
  assert.equal(partToShow(running, running, cut, cut, screen, true), null);
});

test('"Next puzzle" right under the board: down to it, and back up when the keyboard had pushed the board away', () => {
  // The box under the board, on a phone 553 px high: the result and the button, 54 px too low.
  const box = { top: 471, bottom: 595 };
  assert.equal(wayOnShift(box, { top: 543, bottom: 595 }, 553, { top: 12, bottom: 640 }), 54);
  // Everything is on the screen.
  assert.equal(wayOnShift(box, { top: 543, bottom: 595 }, 740, { top: 12, bottom: 640 }), 0);
  // A typed move: Safari had moved the page 250 px down for the keyboard, and there is room for all of it.
  assert.equal(wayOnShift({ top: 221, bottom: 345 }, { top: 293, bottom: 345 }, 740, { top: -238, bottom: 390 }), -250);
  // Room for a part of the way only: the button stays on the screen.
  assert.equal(wayOnShift({ top: 221, bottom: 345 }, { top: 293, bottom: 345 }, 553, { top: -238, bottom: 390 }), -196);
});

test('the end of a run brings no part to the top: the page goes down to the buttons, and only as far as it takes', () => {
  assert.equal(partToShow(running, result, above, above, screen), null);
  // The measures of an iPhone (664 px high): "Start Cycle 2" of Woodpecker, "Play again" with an account and as a guest.
  assert.equal(wayOnShift({ top: 598, bottom: 980 }, { top: 863, bottom: 907 }, screen), 255);
  assert.equal(wayOnShift({ top: 445, bottom: 900 }, { top: 681, bottom: 733 }, screen), 81);
  assert.equal(wayOnShift({ top: 445, bottom: 1000 }, { top: 891, bottom: 933 }, screen), 281);
  // Already on the screen.
  assert.equal(wayOnShift({ top: 300, bottom: 640 }, { top: 580, bottom: 630 }, screen), 0);
  // A panel higher than the screen: its heading stays in view, the result is read first.
  assert.equal(wayOnShift({ top: 200, bottom: 1300 }, { top: 1180, bottom: 1230 }, screen), 188);
  assert.equal(wayOnShift({ top: -40, bottom: 900 }, { top: 700, bottom: 750 }, screen), 0);
});

test('no effect hands the answer of a scroll call to React', () => {
  // Newer browsers give a promise back from scrollIntoView and its family; returned from an effect, React calls it as a clean-up
  // and the whole page goes empty. TypeScript still calls it void, so it does not say a word.
  const src = fileURLToPath(new URL('../', import.meta.url));
  const files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx') || (f.endsWith('.ts') && !f.endsWith('.test.ts')));
  assert.ok(files.length > 100);
  for (const f of files)
    assert.doesNotMatch(readFileSync(new URL(f.replaceAll('\\', '/'), new URL('../', import.meta.url)), 'utf8'), /(return |Effect\(\(\) => )[^;{\n]*\.(scrollIntoView|scrollTo|scrollBy|scroll)\(/, f);
});

test('every page that says when a run is over marks the buttons that go on', () => {
  const src = new URL('../', import.meta.url);
  const code = (f: string) => readFileSync(new URL(f, src), 'utf8');
  for (const f of ['components/RunPanels.tsx', 'components/GuestTrialEnd.tsx', 'components/TrainingSidebar.tsx', 'pages/ReviewPage.tsx', 'pages/OwnGamesPage.tsx', 'pages/OpeningTrainerPage.tsx', 'pages/EndgameTrainerPage.tsx', 'pages/blindfold/Reconstruct.tsx'])
    assert.match(code(f), /data-way-on/, f);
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
