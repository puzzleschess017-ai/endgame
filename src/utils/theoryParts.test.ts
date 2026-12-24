import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ENDGAMES } from '../theory/endgames.ts';
import { OPENINGS } from '../theory/openings.ts';
import { TACTICS } from '../theory/tactics.ts';
import { isTheoryPart, isTheoryPath, THEORY_PARTS } from './theoryParts.ts';

describe('the three parts of the theory', () => {
  it('say how many lessons each of them has', () => {
    assert.deepEqual(
      THEORY_PARTS.map((part) => [part.base, part.lessons]),
      [OPENINGS, TACTICS, ENDGAMES].map((collection) => [collection.base, collection.lessons.length]),
    );
  });
  it('a part is not one of its lessons, and the guides are not theory', () => {
    assert.deepEqual(['/tactics', '/tactics/fork', '/guides', '/openings-x'].map(isTheoryPart), [true, false, false, false]);
    assert.deepEqual(['/tactics', '/tactics/fork', '/guides', '/openings-x'].map(isTheoryPath), [true, true, false, false]);
  });
});
