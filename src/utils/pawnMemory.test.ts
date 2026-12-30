import assert from 'node:assert/strict';
import { test } from 'node:test';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  configurable: true,
});
const { loadMemoryBest, loadMemoryMode, loadMemorySeconds, MEMORY_BOARDS, MEMORY_SECONDS, MEMORY_SECONDS_KEY, memoryBoard, pickPawns, saveMemoryBest, saveMemoryMode, saveMemorySeconds } = await import('./pawnMemory.ts');
const [easy, medium, hard] = MEMORY_BOARDS;

test('easy is 4×4, medium 6×6, hard the whole board; the last level of each leaves one square empty', () => {
  assert.deepEqual(MEMORY_BOARDS.map((board) => [board.size, board.levels]), [[4, 15], [6, 35], [8, 63]]);
  for (const board of MEMORY_BOARDS) {
    const inside = new RegExp(`^[a-${'abcdefgh'[board.size - 1]}][1-${board.size}]$`);
    for (let level = 1; level <= board.levels; level += 1) {
      const pawns = pickPawns(level, board.size);
      assert.equal(pawns.size, level);
      for (const square of pawns) assert.match(square, inside);
    }
  }
});

test('a level is worth 5 XP on easy, 10 on medium and 15 on hard', () => {
  assert.deepEqual(MEMORY_BOARDS.map((board) => board.xp), [5, 10, 15]);
});

test('the pawns can stand anywhere on the board from the first level on', () => {
  for (const board of MEMORY_BOARDS) {
    const seen = new Set<string>();
    for (let i = 0; i < board.size ** 2; i += 1) for (const square of pickPawns(1, board.size, () => i / board.size ** 2)) seen.add(square);
    assert.equal(seen.size, board.size ** 2);
  }
});

test('the pawns are seen for 3, 5 or 10 seconds, and the choice is remembered', () => {
  store.clear();
  assert.deepEqual([...MEMORY_SECONDS], [3, 5, 10]);
  assert.equal(loadMemorySeconds(), 5);
  saveMemorySeconds(10);
  assert.equal(loadMemorySeconds(), 10);
  saveMemorySeconds(3);
  assert.equal(loadMemorySeconds(), 3);
  store.set(MEMORY_SECONDS_KEY, '15');
  assert.equal(loadMemorySeconds(), 5);
});

test('every board has its own best level, and only a higher level is a new best', () => {
  store.clear();
  assert.equal(loadMemoryBest(hard), 0);
  assert.deepEqual(saveMemoryBest(hard, 0), { best: 0, isNewBest: false });
  assert.deepEqual(saveMemoryBest(hard, 7), { best: 7, isNewBest: true });
  assert.deepEqual(saveMemoryBest(hard, 7), { best: 7, isNewBest: false });
  assert.deepEqual(saveMemoryBest(easy, 5), { best: 5, isNewBest: true });
  assert.deepEqual([easy, medium, hard].map(loadMemoryBest), [5, 0, 7]);
  // The best of a full board, from when that was the last level.
  store.set(easy.bestKey, '16');
  assert.equal(loadMemoryBest(easy), 15);
  store.set(hard.bestKey, 'x');
  assert.equal(loadMemoryBest(hard), 0);
});

test('the board chosen last is remembered, easy is the first one', () => {
  store.clear();
  assert.equal(loadMemoryMode(), 'easy');
  saveMemoryMode('hard');
  assert.equal(loadMemoryMode(), 'hard');
  assert.equal(memoryBoard('nonsense').id, 'easy');
});
