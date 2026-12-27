import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import type { PieceSet } from '../types';
import {
  BOARD_SIZES,
  BOARD_SIZE_CLASS_MAP,
  DEFAULT_BOARD_SIZE,
  BOARD_THEME_PALETTES,
  BOARD_THEMES,
  PIECE_SETS,
  pieceCredits,
  boardSizeClassFor,
  boardSteps,
  loadAppearanceSettings,
  saveAppearanceSettings,
  stepBoardSize,
} from './appearance.ts';

test('stepBoardSize goes one step up and down the list', () => {
  assert.equal(stepBoardSize(560, 1), 600);
  assert.equal(stepBoardSize(560, -1), 520);
  assert.equal(stepBoardSize(320, 1), 360);
});

test('stepBoardSize stays put at both ends', () => {
  assert.equal(stepBoardSize(BOARD_SIZES[0], -1), BOARD_SIZES[0]);
  assert.equal(stepBoardSize(BOARD_SIZES[BOARD_SIZES.length - 1], 1), BOARD_SIZES[BOARD_SIZES.length - 1]);
});

test('stepBoardSize starts from the nearest known size', () => {
  assert.equal(stepBoardSize(562, 1), 600);
  assert.equal(stepBoardSize(100, 1), 360);
  assert.equal(stepBoardSize(5000, -1), 720);
});

test('every size has a width class and unknown sizes fall back to the default', () => {
  for (const size of BOARD_SIZES) assert.ok(BOARD_SIZE_CLASS_MAP[size]);
  assert.equal(boardSizeClassFor(480), BOARD_SIZE_CLASS_MAP[480]);
  assert.equal(boardSizeClassFor(123), BOARD_SIZE_CLASS_MAP[DEFAULT_BOARD_SIZE]);
});

test('boardSteps stops at the room of the window and goes down from what is seen', () => {
  assert.deepEqual(boardSteps(560, Infinity), { smaller: 520, larger: 600 });
  assert.deepEqual(boardSteps(760, 472), { smaller: 440, larger: null });
  assert.deepEqual(boardSteps(440, 472), { smaller: 400, larger: 480 });
  assert.deepEqual(boardSteps(480, 472), { smaller: 440, larger: null });
  assert.deepEqual(boardSteps(320, 900), { smaller: null, larger: 360 });
  assert.deepEqual(boardSteps(760, 900), { smaller: 720, larger: null });
});

test('every piece set on offer has its twelve pictures and its styles, and nothing else is in the folder', () => {
  const ids = PIECE_SETS.map((set) => set.id);
  assert.deepEqual(readdirSync(new URL('../../public/pieces/', import.meta.url)).sort(), [...ids, 'licences.txt'].sort());
  // Whose work it is and under which licence.
  const licences = readFileSync(new URL('../../public/pieces/licences.txt', import.meta.url), 'utf8');
  for (const { name, by, licence } of PIECE_SETS) for (const said of [name, by, licence]) assert.ok(licences.includes(said), `${said} in licences.txt`);
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.deepEqual([...new Set([...css.matchAll(/\.piece-set-([a-z]+)/g)].map((m) => m[1]))].sort(), [...ids].sort());
  for (const id of ids) {
    for (const side of ['w', 'b']) {
      for (const piece of ['K', 'Q', 'R', 'B', 'N', 'P']) {
        assert.ok(existsSync(new URL(`../../public/pieces/${id}/${side}${piece}.svg`, import.meta.url)), `${id}/${side}${piece}`);
        assert.ok(css.includes(`/pieces/${id}/${side}${piece}.svg`), `${id}/${side}${piece} in index.css`);
      }
    }
  }
});

test('every board colour on offer has its palette and its styles, and is remembered', () => {
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.deepEqual([...new Set([...css.matchAll(/\.board-theme-([a-z]+)/g)].map((m) => m[1]))].sort(), BOARD_THEMES.map((theme) => theme.id).sort());
  const saved = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  };
  for (const { id, lightClass, darkClass } of BOARD_THEMES) {
    const { light, dark } = BOARD_THEME_PALETTES[id];
    assert.deepEqual([lightClass, darkClass], [`bg-[${light}]`, `bg-[${dark}]`], id);
    saveAppearanceSettings({ boardSize: 480, boardTheme: id, pieceSet: 'merida' });
    assert.equal(loadAppearanceSettings().boardTheme, id);
  }
});

test('the About page names every set with its author and licence', () => {
  assert.equal(
    pieceCredits(),
    'Merida (Armando Hernandez Marroquin, GPL), Cburnett (Colin M.L. Burnett, GPL), Chessnut (Alexis Luengas, Apache 2.0), Celtic, Spatial, Fantasy (Maurizio Monge, MIT), MPChess (Maxime Chupin, GPL), Papercut (Nikolay Anzarov, CC BY 4.0), RhosGFX (CC0)',
  );
});

test('a saved piece set that is no longer on the site gives the default one, and the rest of the choice stays', () => {
  const saved = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  };
  for (const gone of ['alpha', 'staunty', 'neo']) {
    saveAppearanceSettings({ boardSize: 480, boardTheme: 'blue', pieceSet: gone as PieceSet });
    assert.deepEqual(loadAppearanceSettings(), { boardSize: 480, boardTheme: 'blue', pieceSet: 'merida' });
  }
  saveAppearanceSettings({ boardSize: 480, boardTheme: 'blue', pieceSet: 'chessnut' });
  assert.equal(loadAppearanceSettings().pieceSet, 'chessnut');
});
