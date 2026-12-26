import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PuzzleCountOption } from '../types.ts';
import { checkWoodpecker } from '../utils/access.ts';
import { SET_SIZE } from './LessonPuzzles.tsx';

test('the puzzles under a lesson are a set a visitor without an account may load', () => {
  // The request carries no account, so more than the trial set is refused and the whole section stays empty.
  assert.deepEqual(checkWoodpecker('guest', { puzzleCount: SET_SIZE as PuzzleCountOption, difficulty: 'easy', puzzleMode: 'classic' }), { ok: true });
});
