import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Puzzle } from '../types.ts';
import type { LadderBatchRequest } from './ladderFeed.ts';
import { loadRatedChoice, MOVED_ON, RatedFeed, saveRatedChoice } from './ratedFeed.ts';

let n = 0;
const puzzle = (rating: number, puzzleId = `p${n++}`) => ({ puzzleId, rating, fen: '', moves: [], themes: [] }) as unknown as Puzzle;
const batch = async ({ start, step, count }: LadderBatchRequest) => Array.from({ length: count }, (_, i) => puzzle(start + i * step));

test('every puzzle is new and near the rating as it is at that moment', async () => {
  let rating = 1200;
  const asked: LadderBatchRequest[] = [];
  const feed = new RatedFeed({ rating: () => rating, isRated: () => false, fetchBatch: (r) => { asked.push(r); return batch(r); } });
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const p = (await feed.next())!;
    assert.ok(!seen.has(p.puzzleId));
    seen.add(p.puzzleId);
    assert.ok(Math.abs(p.rating - rating) <= 75 + MOVED_ON, `${p.rating} at ${rating}`);
    rating += i % 5 === 0 ? 100 : 20;
  }
  assert.ok(asked.length < 40);
});

test('the player chooses easier or harder ones and the motif', async () => {
  for (const [level, middle] of [['easier', 1300], ['mine', 1500], ['harder', 1700]] as const) {
    const asked: LadderBatchRequest[] = [];
    const feed = new RatedFeed({ rating: () => 1500, isRated: () => false, choice: { level, motif: 'pin' }, fetchBatch: (r) => { asked.push(r); return batch(r); } });
    for (let i = 0; i < 10; i++) assert.ok(Math.abs((await feed.next())!.rating - middle) <= 75);
    assert.ok(asked.every((r) => r.motif === 'pin'));
  }
});

test('puzzles rated before never come back: the feed looks wider, and says when there are no more', async () => {
  const wide = new RatedFeed({ rating: () => 1500, isRated: (id) => id === 'old', fetchBatch: async (r) => (r.count > 20 ? [puzzle(1880, 'far')] : [puzzle(1500, 'old')]) });
  assert.equal((await wide.next())!.puzzleId, 'far');
  assert.equal(await wide.next(), null);
});

test('very low and very high ratings make a request the server accepts, and its error is passed on', async () => {
  for (const rating of [90, 3900]) {
    const feed = new RatedFeed({ rating: () => rating, isRated: () => false, choice: { level: rating < 1000 ? 'easier' : 'harder' }, fetchBatch: async (r) => {
      assert.ok(Number.isInteger(r.start) && r.start >= 0 && r.start <= 3200 && r.step >= 5 && r.step <= 100 && r.count <= 60);
      return [];
    } });
    assert.equal(await feed.next(), null);
  }
  await assert.rejects(new RatedFeed({ rating: () => 1500, isRated: () => false, fetchBatch: async () => { throw new Error('offline'); } }).next(), /offline/);
});

test('the choice is kept, and nonsense in the storage is the ordinary one', () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) };
  assert.deepEqual(loadRatedChoice(), { level: 'mine' });
  saveRatedChoice({ level: 'harder', motif: 'fork' });
  assert.deepEqual(loadRatedChoice(), { level: 'harder', motif: 'fork' });
  for (const bad of ['null', '[]', '{"level":"x","motif":"y"}', 'x']) {
    store.set('ctg_rated_choice_v1', bad);
    assert.deepEqual(loadRatedChoice(), { level: 'mine' });
  }
});
