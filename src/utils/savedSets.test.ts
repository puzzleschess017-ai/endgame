import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Puzzle, TrainingSession } from '../types';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  configurable: true,
});
const { deleteSet, isSaved, keepPlace, listSavedSets, loadSavedSets, mergeSavedSets, parseSavedSets, playedFurther, puzzleIds, saveSet, SAVED_SETS_BYTES, SAVED_SETS_KEY, toSavedSet, toSession } = await import('./savedSets.ts');

const puzzle = (i: number, id = `a${String(i).padStart(4, '0')}`): Puzzle => ({ puzzleId: id, fen: `fen ${i}`, moves: ['e2e4', 'e7e5'], rating: 1500, ratingDeviation: 75, popularity: 90, themes: ['fork'], numMoves: 1 });
function run(over: Partial<TrainingSession> = {}, count = 20): TrainingSession {
  const puzzles = Array.from({ length: count }, (_, i) => puzzle(i));
  return {
    id: 'one',
    config: { puzzleCount: 20, totalCycles: 5, puzzleMode: 'classic', difficulty: 'medium' },
    puzzles,
    currentCycle: 2,
    currentPuzzleIndex: 3,
    cycleCorrect: 2,
    cycleIncorrect: 1,
    cycleElapsedMs: 41_000,
    puzzleElapsedMs: 900,
    currentPuzzleFailed: true,
    status: 'training',
    cycleResults: [{ cycleNumber: 1, correct: 18, incorrect: 2, totalTimeMs: 300_000, accuracy: 90, completedAt: 5, attempts: puzzles.map((p, i) => ({ id: p.puzzleId, failed: i < 2, ms: i * 100 })) }],
    cycleAttempts: puzzles.slice(0, 3).map((p, i) => ({ id: p.puzzleId, failed: i === 1, ms: i * 1000 })),
    ...over,
  };
}

test('a set comes back exactly as it was left, its puzzles by their ids', () => {
  const session = run();
  const saved = JSON.parse(JSON.stringify(toSavedSet(session, 10)));
  assert.equal(typeof saved.puzzles, 'string');
  assert.deepEqual(puzzleIds(saved), session.puzzles.map((p) => p.puzzleId));
  const { attempts: _attempts, ...result } = session.cycleResults[0];
  assert.deepEqual(toSession(saved, session.puzzles), { ...session, cycleResults: [result] });
  // Between two cycles the misses of the one that ended can still be reviewed.
  const between = run({ status: 'cycle_complete', cycleAttempts: [] });
  assert.deepEqual(toSession(JSON.parse(JSON.stringify(toSavedSet(between, 10))), between.puzzles), between);
});

test('the puzzles of the own games are kept whole: the server does not have them', () => {
  const session = run({ own: true, puzzles: [puzzle(1, 'lichess-abc-12'), puzzle(2, 'lichess-abc-20')], currentPuzzleIndex: 1, cycleAttempts: [], cycleResults: [] });
  const saved = toSavedSet(session, 10);
  assert.deepEqual(saved.puzzles, session.puzzles);
  assert.deepEqual(toSession(saved, session.puzzles), session);
});

test('twenty big sets have room, and one too many is refused without losing the others', () => {
  store.clear();
  for (let i = 0; i < 20; i += 1) assert.ok(saveSet(run({ id: `s${i}`, cycleAttempts: [], cycleResults: [] }, 1000), i + 1), String(i));
  const before = store.get(SAVED_SETS_KEY)!;
  assert.ok(before.length < SAVED_SETS_BYTES);
  let i = 20;
  while (saveSet(run({ id: `s${i}`, cycleAttempts: [], cycleResults: [] }, 1000), i + 1)) i += 1;
  assert.equal(listSavedSets().length, i);
  store.clear();
  for (let n = 0; n < 150; n += 1) assert.ok(saveSet(run({ id: `h${n}`, cycleAttempts: [], cycleResults: [] }, 100), n + 1), String(n));
});

test('the newer copy of a set stays, and a deleted one does not come back from another device', () => {
  store.clear();
  saveSet(run(), 10);
  assert.ok(isSaved(run()));
  const other = JSON.parse(store.get(SAVED_SETS_KEY)!);
  saveSet(run({ currentPuzzleIndex: 9 }), 20);
  assert.equal((mergeSavedSets(other, loadSavedSets()).one as { index: number }).index, 9);
  assert.equal((mergeSavedSets(loadSavedSets(), other).one as { index: number }).index, 9);
  deleteSet('one', 30);
  assert.equal(isSaved(run()), false);
  assert.deepEqual(listSavedSets(mergeSavedSets(other, loadSavedSets())), []);
  assert.deepEqual(mergeSavedSets(mergeSavedSets(other, loadSavedSets()), other), mergeSavedSets(other, loadSavedSets()));
});

test('a review is saved as the set it was started from, and one without a set is not', () => {
  store.clear();
  const parent = run({ status: 'cycle_complete' });
  assert.ok(saveSet(run({ id: 'review', review: true, resume: parent }), 5));
  assert.deepEqual(listSavedSets().map((s) => s.id), ['one']);
  assert.equal(saveSet(run({ id: 'review', review: true }), 6), false);
});

test('the set in progress goes on where another device left it, and never back', () => {
  const here = run();
  const there = (over: Partial<TrainingSession>) => ({ one: toSavedSet(run(over), 50) });
  assert.equal(playedFurther(here, there({ currentPuzzleIndex: 7 }))?.currentPuzzleIndex, 7);
  assert.equal(playedFurther(here, there({ status: 'cycle_complete', currentPuzzleIndex: 19 }))?.status, 'cycle_complete');
  assert.equal(playedFurther(here, there({ currentCycle: 3, currentPuzzleIndex: 0 }))?.currentCycle, 3);
  assert.equal(playedFurther(here, there({})), null);
  assert.equal(playedFurther(here, there({ currentCycle: 1, currentPuzzleIndex: 15 })), null);
  assert.equal(playedFurther(here, {}), null);
});

test('the place of a saved set is written only forwards, and only for a saved one', () => {
  store.clear();
  keepPlace(run());
  assert.deepEqual(listSavedSets(), []);
  saveSet(run({ currentPuzzleIndex: 8 }), 10);
  keepPlace(run({ currentPuzzleIndex: 4 }), 20);
  assert.deepEqual(listSavedSets().map((s) => [s.index, s.at]), [[8, 10]]);
  keepPlace(run({ currentPuzzleIndex: 9 }), 30);
  assert.deepEqual(listSavedSets().map((s) => [s.index, s.at]), [[9, 30]]);
});

test('what can not be read is left out', () => {
  assert.deepEqual(parseSavedSets(null), {});
  assert.deepEqual(parseSavedSets({ a: 1, b: { id: 'b' }, c: { ...toSavedSet(run(), 1), id: 'other' }, d: { ...toSavedSet(run(), 1), id: 'd', puzzles: 'abc' } }), {});
});
