import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickStrongest, pickWeakest, radarRows } from './MotifRadarCard.tsx';

test('radarRows: motifs with fewer than 8 puzzles are left out', () => {
  const rows = radarRows({ fork: { c: 7, w: 0 }, pin: { c: 6, w: 2 } });
  assert.deepEqual(rows.map((r) => r.motif), ['pin']);
});

test('radarRows: at most 8 motifs, the most played, in the fixed motif order', () => {
  const stats = {
    fork: { c: 17, w: 0 },
    pin: { c: 16, w: 0 },
    skewer: { c: 15, w: 0 },
    discoveredAttack: { c: 14, w: 0 },
    deflection: { c: 13, w: 0 },
    attraction: { c: 12, w: 0 },
    sacrifice: { c: 11, w: 0 },
    hangingPiece: { c: 10, w: 1 },
    zugzwang: { c: 10, w: 0 },
    mateIn2: { c: 20, w: 5 },
  };
  const rows = radarRows(stats);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.map((r) => r.motif), ['fork', 'pin', 'skewer', 'discoveredAttack', 'deflection', 'attraction', 'hangingPiece', 'mateIn2']);
  assert.equal(rows.find((r) => r.motif === 'mateIn2')?.accuracy, 80);
});

test('pickStrongest and pickWeakest: a tie goes to the motif with more puzzles', () => {
  const rows = radarRows({ fork: { c: 40, w: 0 }, skewer: { c: 8, w: 0 }, pin: { c: 8, w: 2 }, deflection: { c: 16, w: 4 } });
  assert.equal(pickStrongest(rows).motif, 'fork');
  assert.equal(pickWeakest(rows).motif, 'deflection');
});
