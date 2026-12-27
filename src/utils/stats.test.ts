import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { MODE_ITEMS } from '../components/menuItems.tsx';
import { MATE2_COUNT } from '../matein2/progress.ts';
import { recordActivity } from './activity.ts';
import { saveBlindfoldPlayBest } from './blindfold.ts';
import { addMistake, reviewResult, saveReview } from './mistakeReview.ts';
import { chances, loadOwnGames, OWN_GAMES_KEY, saveOwnGames, type OwnPuzzle } from './ownGames.ts';
import { collectHomeStats, collectOverview } from './stats.ts';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
};
beforeEach(() => store.clear());

test('fresh browser: no results anywhere', () => {
  const stats = collectHomeStats();
  // Every mode of the Statistics page, so none of them says "No results yet" for good.
  for (const { id } of MODE_ITEMS) assert.deepEqual(stats.modes[id], [], id);
  assert.deepEqual(stats.summary, { records: 0, woodpeckerCycles: 0, bestStreak: 0 });
});

test('results of every mode show up', () => {
  store.set('ctg_streak_best_v1', '14');
  store.set('ctg_survival_best_v1', '17');
  store.set('ctg_blindfold_best_v1', '{"6":8,"32":3}');
  store.set('ctg_drills_best_v1', '{"color":31,"knight":12}');
  store.set('ctg_coordinates_best_v1', '{"find_30":22,"find_60":41}');
  store.set(
    'ctg_woodpecker_history_v1',
    JSON.stringify([{ key: 'a:1', completedAt: 1, correct: 50, incorrect: 0, accuracy: 100, timeMs: 480000, puzzleCount: 50, difficulty: 'medium' }]),
  );
  const { modes, summary } = collectHomeStats();
  assert.deepEqual(modes.streak, [{ label: 'Best streak', value: '14' }]);
  assert.deepEqual(modes.survival.map((l) => l.value), ['17 solved']);
  assert.deepEqual(modes.coordinates.map((l) => l.value), ['22', '41']);
  assert.deepEqual(
    modes.blindfold.map((l) => `${l.label}=${l.value}`),
    ['Mate in 1, up to 6 pieces=8/10', 'Mate in 1, any number of pieces=3/10'],
  );
  assert.deepEqual(modes['blindfold-drills'].map((l) => `${l.label}=${l.value}`), ['Square colour=31', 'Knight route=12']);
  assert.deepEqual(modes.woodpecker.map((l) => l.label), ['Cycles finished', 'Puzzles solved', 'Best accuracy', 'Fastest perfect cycle']);
  assert.equal(modes.woodpecker[3].value, '08:00');
  assert.deepEqual(summary, { records: 9, woodpeckerCycles: 1, bestStreak: 14 });
});

test('Mate in 2, Sprint, the blindfold games, your own games and Review have their results too', () => {
  store.set('ctg_mate2_v1', JSON.stringify({ a: 'solved', b: 'shown', c: 'solved' }));
  store.set('ctg_sprint_best_v1', '{"3":18,"5":25}');
  saveBlindfoldPlayBest(4);
  saveBlindfoldPlayBest(2);
  const now = new Date(2026, 11, 27);
  const puzzle = (id: string) => ({ puzzleId: id, fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1', moves: ['h7h6', 'a1a8'], rating: 1200, themes: [] }) as never;
  let queue = addMistake(addMistake({}, puzzle('p1'), now), puzzle('p2'), now);
  for (let i = 0; i < 3; i++) queue = reviewResult(queue, 'p1', true, now);
  saveReview(queue);
  const own = (n: number, extra: Partial<OwnPuzzle>) =>
    ({ ...(puzzle('') as object), puzzleId: `lichess-game${n}-${20 + n}`, gameId: `game${n}`, gameUrl: `https://lichess.org/game${n}`, site: 'lichess', opponent: 'x', playedAt: n, moveNumber: 11, played: 'h3', kind: 'mate', mateIn: 1, gain: 1000, line: ['a1a8'], ...extra }) as OwnPuzzle;
  (globalThis as { window?: unknown }).window ??= { dispatchEvent: () => true };
  saveOwnGames({ players: { lichess: { user: 'somebody', checkedAt: 1 } }, games: {}, freeSearchAt: 0, puzzles: [own(1, { solved: true }), own(2, {}), own(3, {}), own(4, { out: true })] });

  const { modes } = collectHomeStats();
  const said = (id: string) => modes[id].map((l) => `${l.label}: ${l.value}`);
  assert.deepEqual(said('mate-in-2'), [`Puzzles solved: 2 / ${MATE2_COUNT}`]);
  assert.deepEqual(said('sprint'), ['Best in 3 minutes: 18 solved', 'Best in 5 minutes: 25 solved']);
  assert.deepEqual(said('blindfold-play'), ['Highest level beaten: 4']);
  assert.deepEqual(said('review'), ['Puzzles learned: 1', 'In the queue: 1']);
  // Counted from the stored text, without the chess rules: the same as ownGames.ts says.
  const list = chances(loadOwnGames()!);
  assert.deepEqual(said('games'), [`Puzzles solved: ${list.filter((p) => p.solved).length} / ${list.length}`]);
  assert.deepEqual(said('games'), ['Puzzles solved: 1 / 3']);
  store.set(OWN_GAMES_KEY, '{"puzzles":7}');
  assert.deepEqual(collectHomeStats().modes.games, []);
});

test('an unfinished Woodpecker session is shown as in progress', () => {
  const puzzle = { puzzleId: 'p', fen: '8/8/8/8/8/8/8/8 w - - 0 1', moves: ['a1a2'], rating: 1, ratingDeviation: 1, popularity: 1, themes: [], numMoves: 1 };
  const session = (extra: object) =>
    JSON.stringify({
      id: 's',
      config: { puzzleCount: 10, totalCycles: 4, difficulty: 'medium' },
      puzzles: Array.from({ length: 10 }, () => puzzle),
      currentCycle: 2,
      currentPuzzleIndex: 3,
      status: 'training',
      cycleResults: [],
      ...extra,
    });
  store.set('endgame_woodpecker_session_v1', session({}));
  assert.deepEqual(collectHomeStats().modes.woodpecker, [{ label: 'In progress', value: 'cycle 2/4, puzzle 4/10' }]);
  // Between two cycles the whole cycle is done.
  store.set('endgame_woodpecker_session_v1', session({ currentPuzzleIndex: 9, status: 'cycle_complete' }));
  assert.deepEqual(collectHomeStats().modes.woodpecker, [{ label: 'In progress', value: 'cycle 2/4, puzzle 10/10' }]);
});

test('junk in storage does not break Home', () => {
  store.set('ctg_streak_best_v1', 'abc');
  store.set('ctg_survival_best_v1', '[1,2');
  store.set('ctg_blindfold_best_v1', '"x"');
  store.set('endgame_woodpecker_session_v1', '{{{');
  const { summary } = collectHomeStats();
  assert.deepEqual(summary, { records: 0, woodpeckerCycles: 0, bestStreak: 0 });
});

test('recent Woodpecker cycles: newest first, at most five', () => {
  const history = Array.from({ length: 7 }, (_, i) => ({
    key: `s:${i + 1}`,
    completedAt: Date.UTC(2026, 10, 10 + i, 12),
    correct: 40 + i,
    incorrect: 10 - i,
    accuracy: ((40 + i) / 50) * 100,
    timeMs: 600_000 - i * 10_000,
    puzzleCount: 50,
    difficulty: 'medium',
  }));
  store.set('ctg_woodpecker_history_v1', JSON.stringify(history));
  const { recentCycles } = collectHomeStats();
  assert.equal(recentCycles.length, 5);
  assert.deepEqual(
    { puzzles: recentCycles[0].puzzles, accuracy: recentCycles[0].accuracy, time: recentCycles[0].time },
    { puzzles: '46/50', accuracy: '92%', time: '09:00' },
  );
  assert.equal(recentCycles[4].puzzles, '42/50');
  assert.match(recentCycles[0].date, /^\d{1,2} [A-Z][a-z]{2}$/);
});

test('no cycles: no recent list', () => {
  assert.deepEqual(collectHomeStats().recentCycles, []);
});

test('overview of a fresh browser: zeros and dashes', () => {
  const { tiles } = collectOverview();
  const byId = Object.fromEntries(tiles.map((t) => [t.id, t]));
  assert.deepEqual(tiles.map((t) => t.id), ['puzzles', 'streak', 'accuracy', 'woodpecker']);
  assert.equal(byId.puzzles.value, '0');
  assert.equal(byId.streak.value, '0d');
  assert.equal(byId.accuracy.value, '–');
  assert.equal(byId.woodpecker.sub, 'No cycles finished yet');
});

test('overview tiles reflect the activity log', () => {
  const now = new Date(2026, 10, 24, 15).getTime();
  const day = 86_400_000;
  recordActivity({ mode: 'survival', ms: 180_000, correct: 12, wrong: 3, puzzles: 12, now: now - day });
  recordActivity({ mode: 'streak', ms: 60_000, correct: 5, wrong: 1, puzzles: 5, now });
  recordActivity({ mode: 'drills', ms: 60_000, correct: 20, wrong: 0, now });
  store.set('ctg_streak_best_v1', '9');
  const { tiles } = collectOverview(now);
  const byId = Object.fromEntries(tiles.map((t) => [t.id, t]));
  assert.equal(byId.puzzles.value, '17');
  assert.equal(byId.streak.value, '2d');
  assert.equal(byId.streak.sub, 'Best streak: 2d');
  assert.equal(byId.accuracy.value, '90%');
});

test('the streak tile is the training streak', () => {
  recordActivity({ mode: 'survival', ms: 1000, correct: 1, wrong: 0, puzzles: 1 });
  assert.equal(collectOverview().tiles.find((t) => t.id === 'streak')!.label, 'Training Streak');
});
