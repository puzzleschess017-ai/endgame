import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrollToShow } from './scrollToShow.ts';

const box = (top: number, height: number) => ({ top, bottom: top + height });

test('nothing moves when the board and the question are on the screen', () => {
  assert.equal(scrollToShow(box(100, 520), box(190, 170), 768, 80), 0);
});

test('a question above the screen brings the page back up, under the header', () => {
  const by = scrollToShow(box(-60, 520), box(-20, 170), 950, 80);
  assert.equal(-60 - by, 92);
});

test('a board below the screen brings the page down', () => {
  const by = scrollToShow(box(460, 520), box(540, 170), 768, 80);
  assert.equal(460 + 520 - by, 756);
});

test('on a low screen the question is on the screen, even when the board does not fit', () => {
  const phone = scrollToShow(box(-300, 390), box(150, 200), 300, 0);
  assert.ok(150 - phone >= 0 && 350 - phone <= 300);
  const low = scrollToShow(box(0, 520), box(0, 170), 400, 80);
  assert.equal(0 - low, 92);
});
