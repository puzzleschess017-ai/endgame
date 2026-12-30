import assert from 'node:assert/strict';
import { test } from 'node:test';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }, configurable: true });
const { fetchLoose, loadLooseBest, loosePosition, looseRun, saveLooseBest } = await import('./loosePieces.ts');

test('a piece is loose when nothing of its own side defends it', () => {
  // The rook on a1 has nobody; the knight on c3 is defended by the pawn on b2; the bishop on e5 has nobody; the queen on d8 is defended by the king.
  const { loose, pieces } = loosePosition('3qk3/8/8/4b3/8/2N5/1P6/R5K1 w - - 0 1');
  assert.deepEqual(loose.sort(), ['a1', 'e5']);
  assert.equal(pieces.c3, 'wN');
  assert.equal(pieces.d8, 'bQ');
});

test('kings and pawns are never asked for, and a rook behind its queen defends her', () => {
  assert.deepEqual(loosePosition('4k3/7p/8/8/3Q4/8/P7/3RK3 b - - 0 1').loose, []);
});

test('two rooks on one line defend each other, with a piece between them they do not', () => {
  assert.deepEqual(loosePosition('6k1/8/8/8/8/8/6K1/R2R4 w - - 0 1').loose, []);
  assert.deepEqual(loosePosition('6k1/8/8/8/8/8/6K1/R1nR4 w - - 0 1').loose.sort(), ['a1', 'c1', 'd1']);
});

test('a run has only positions with two to five to find, the emptier boards first', async () => {
  const none = '4k3/7p/8/8/3Q4/8/P7/3RK3 b - - 0 1';
  const three = '6k1/8/8/8/8/8/6K1/R1nR4 w - - 0 1';
  const more = '6k1/pppp4/8/8/8/8/6K1/R1nR4 w - - 0 1';
  const run = looseRun([none, more, three]);
  assert.deepEqual(run.map((p) => Object.keys(p.pieces).length), [5, 9]);
  const ok = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
  assert.equal((await fetchLoose(ok({ puzzles: [{ fen: three }, { fen: none }] }))).length, 1);
  await assert.rejects(fetchLoose(ok({}, 500)));
  await assert.rejects(fetchLoose(ok({ puzzles: [{ fen: none }] })));
});

test('only more pieces than ever are a new best', () => {
  store.clear();
  assert.deepEqual(saveLooseBest(0), { best: 0, isNewBest: false });
  assert.deepEqual(saveLooseBest(14), { best: 14, isNewBest: true });
  assert.deepEqual(saveLooseBest(9), { best: 14, isNewBest: false });
  assert.equal(loadLooseBest(), 14);
});
