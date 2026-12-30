import assert from 'node:assert/strict';
import { test } from 'node:test';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  configurable: true,
});
const { loadMemoryBest, lookMs, MEMORY_BEST_KEY, MEMORY_LEVELS, pickPawns, saveMemoryBest, startLevels } = await import('./pawnMemory.ts');

test('level 1 is one pawn, every level has one more, and level 64 is the whole board', () => {
  const seen = new Set<string>();
  for (let level = 1; level <= MEMORY_LEVELS; level += 1) {
    const pawns = pickPawns(level);
    assert.equal(pawns.size, level);
    for (const square of pawns) {
      assert.match(square, /^[a-h][1-8]$/);
      seen.add(square);
    }
  }
  assert.equal(MEMORY_LEVELS, 64);
  assert.equal(seen.size, 64);
});

test('the pawns can stand anywhere on the board from the first level on', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 64; i += 1) for (const square of pickPawns(1, () => i / 64)) seen.add(square);
  assert.equal(seen.size, 64);
});

test('more pawns, more time to look, but never more than ten seconds', () => {
  for (let level = 2; level <= MEMORY_LEVELS; level += 1) assert.ok(lookMs(level) >= lookMs(level - 1));
  assert.equal(lookMs(1), 1300);
  assert.equal(lookMs(10), 4000);
  assert.equal(lookMs(MEMORY_LEVELS), 10_000);
});

test('a run starts at level 1, or at a tenth level that was cleared before', () => {
  assert.deepEqual(startLevels(0), [1]);
  assert.deepEqual(startLevels(9), [1]);
  assert.deepEqual(startLevels(23), [1, 10, 20]);
  assert.deepEqual(startLevels(64), [1, 10, 20, 30, 40, 50, 60]);
});

test('only a higher level is a new best', () => {
  store.clear();
  assert.equal(loadMemoryBest(), 0);
  assert.deepEqual(saveMemoryBest(0), { best: 0, isNewBest: false });
  assert.deepEqual(saveMemoryBest(7), { best: 7, isNewBest: true });
  assert.deepEqual(saveMemoryBest(7), { best: 7, isNewBest: false });
  assert.equal(loadMemoryBest(), 7);
  store.set(MEMORY_BEST_KEY, 'x');
  assert.equal(loadMemoryBest(), 0);
});
