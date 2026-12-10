import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isMotif, MOTIFS, motifLabel, motifPattern } from './motifs.ts';

describe('motifs', () => {
  it('knows the Lichess theme names and nothing else', () => {
    assert.equal(isMotif('fork'), true);
    assert.equal(isMotif('mateIn2'), true);
    assert.equal(isMotif('Fork'), false);
    assert.equal(isMotif("fork' OR 1=1"), false);
    assert.equal(isMotif(undefined), false);
  });
  it('gives each one a label and a pattern that matches whole words only', () => {
    assert.equal(motifLabel('discoveredAttack'), 'Discovered attack');
    assert.equal(motifLabel('nope'), null);
    assert.equal(motifPattern('pin'), '% pin %');
    assert.equal(new Set(MOTIFS.map((m) => m.value)).size, MOTIFS.length);
  });
});
