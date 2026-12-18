import { test } from 'node:test';
import assert from 'node:assert/strict';
import { radarRows } from './MotifRadarCard.tsx';

test('radarRows: motifs with fewer than 3 puzzles are left out', () => {
  const rows = radarRows({ fork: { c: 2, w: 0 }, pin: { c: 3, w: 1 } });
  assert.deepEqual(rows.map((r) => r.motif), ['pin']);
});

test('radarRows: at most 8 motifs, the most played, in the fixed motif order', () => {
  const stats = {
    fork: { c: 10, w: 0 },
    pin: { c: 9, w: 0 },
    skewer: { c: 8, w: 0 },
    discoveredAttack: { c: 7, w: 0 },
    deflection: { c: 6, w: 0 },
    attraction: { c: 5, w: 0 },
    sacrifice: { c: 4, w: 0 },
    hangingPiece: { c: 3, w: 1 },
    zugzwang: { c: 3, w: 0 },
    mateIn2: { c: 20, w: 5 },
  };
  const rows = radarRows(stats);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.map((r) => r.motif), ['fork', 'pin', 'skewer', 'discoveredAttack', 'deflection', 'attraction', 'hangingPiece', 'mateIn2']);
  assert.equal(rows.find((r) => r.motif === 'mateIn2')?.accuracy, 80);
});
