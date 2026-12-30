import assert from 'node:assert/strict';
import { test } from 'node:test';
import { theoryOf, trainerOf } from './theoryLinks.ts';

test('a trainer leads to its lessons and the lessons back to it; the motifs and a lesson have no trainer', () => {
  assert.equal(theoryOf('/endgame-trainer')?.href, '/endgames');
  assert.equal(theoryOf('/opening-trainer')?.href, '/openings');
  assert.equal(trainerOf('/endgames')?.href, '/endgame-trainer');
  assert.equal(trainerOf('/openings')?.href, '/opening-trainer');
  for (const path of ['/endgames/lucena-position', '/tactics', '/guides', '/tools']) assert.equal(trainerOf(path), undefined);
});
