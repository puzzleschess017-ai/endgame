import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DIFFICULTY_RATING_RANGES, RATING_BANDS, parseSampleQuery, parseSetIds, splitMixedCount } from './woodpecker.ts';

const total = (split: Record<string, number>) => Object.values(split).reduce((a, b) => a + b, 0);

test('splitMixedCount adds up to the count and is even to within one puzzle', () => {
  for (const count of [20, 50, 100, 200, 300, 500, 1000]) {
    for (let run = 0; run < 50; run++) {
      const split = splitMixedCount(count);
      assert.equal(total(split), count);
      const values = RATING_BANDS.map((b) => split[b]);
      assert.ok(Math.max(...values) - Math.min(...values) <= 1, JSON.stringify(split));
    }
  }
});

test('splitMixedCount divides evenly when it can', () => {
  assert.deepEqual(splitMixedCount(100), { easy: 25, medium: 25, hard: 25, expert: 25 });
  assert.deepEqual(splitMixedCount(200), { easy: 50, medium: 50, hard: 50, expert: 50 });
});

test('splitMixedCount gives the extra puzzles to different bands, not always the same two', () => {
  const extras = new Set<string>();
  for (let run = 0; run < 200; run++) {
    const split = splitMixedCount(10);
    for (const band of RATING_BANDS) if (split[band] === 3) extras.add(band);
  }
  assert.equal(extras.size, RATING_BANDS.length);
});

test('splitMixedCount follows the random numbers it is given', () => {
  assert.deepEqual(splitMixedCount(10, () => 0), { easy: 2, medium: 3, hard: 3, expert: 2 });
});

test('parseSampleQuery accepts every difficulty including mixed, in any letter case', () => {
  for (const difficulty of ['easy', 'medium', 'hard', 'expert', 'mixed', 'MIXED', 'Mixed']) {
    const parsed = parseSampleQuery({ count: '50', difficulty });
    assert.ok(parsed.ok, difficulty);
    if (parsed.ok) assert.equal(parsed.difficulty, difficulty.toLowerCase());
  }
});

test('parseSampleQuery rejects bad counts and difficulties', () => {
  for (const count of ['', '0', '25', 'abc', '10.5', undefined]) {
    assert.equal(parseSampleQuery({ count, difficulty: 'easy' }).ok, false, String(count));
  }
  for (const difficulty of ['', 'impossible', 'all', undefined, 5]) {
    assert.equal(parseSampleQuery({ count: '20', difficulty }).ok, false, String(difficulty));
  }
});

test('parseSampleQuery: mode defaults to endgame, accepts classic and endgame, rejects the rest', () => {
  const none = parseSampleQuery({ count: '20', difficulty: 'easy' });
  assert.ok(none.ok && none.mode === 'endgame');
  for (const mode of ['classic', 'endgame', 'Classic', 'ENDGAME']) {
    const parsed = parseSampleQuery({ count: '20', difficulty: 'easy', mode });
    assert.ok(parsed.ok, mode);
    if (parsed.ok) assert.equal(parsed.mode, mode.toLowerCase());
  }
  for (const mode of ['', 'blitz', 'all', 5, null]) {
    assert.equal(parseSampleQuery({ count: '20', difficulty: 'easy', mode }).ok, false, String(mode));
  }
});

test('parseSampleQuery accepts 300, 500 and 1000 puzzles, and still refuses other counts', () => {
  for (const count of ['20', '50', '100', '200', '300', '500', '1000']) {
    assert.equal(parseSampleQuery({ count, difficulty: 'easy' }).ok, true, count);
  }
  for (const count of ['0', '10', '250', '400', '501', '1500', 'abc', '']) {
    assert.equal(parseSampleQuery({ count, difficulty: 'easy' }).ok, false, count);
  }
});

test('parseSampleQuery: motif is optional, a Lichess theme from the list, nothing else', () => {
  const none = parseSampleQuery({ count: '20', difficulty: 'easy' });
  assert.ok(none.ok && none.motif === null);
  const empty = parseSampleQuery({ count: '20', difficulty: 'easy', motif: '' });
  assert.ok(empty.ok && empty.motif === null);
  const fork = parseSampleQuery({ count: '50', difficulty: 'medium', motif: 'fork' });
  assert.ok(fork.ok && fork.motif === 'fork');
  for (const motif of ['Fork', 'castling', "pin%' --", 5]) {
    assert.equal(parseSampleQuery({ count: '20', difficulty: 'easy', motif }).ok, false, String(motif));
  }
});

test('the rating bands follow each other without a gap, and the setup shows the same numbers', () => {
  const panel = readFileSync(new URL('../src/components/SettingsPanel.tsx', import.meta.url), 'utf8');
  RATING_BANDS.forEach((band, i) => {
    const { minRating, maxRating } = DIFFICULTY_RATING_RANGES[band];
    if (i > 0) assert.equal(minRating, DIFFICULTY_RATING_RANGES[RATING_BANDS[i - 1]].maxRating);
    const shown = band === 'expert' ? `${minRating}+` : `${minRating}–${maxRating - 1}`;
    assert.ok(panel.includes(`value: '${band}'`) && panel.includes(`range: '${shown}'`), `${band}: ${shown}`);
  });
});

test('a saved set asks for 1 to 1000 ids of the database, and nothing else', () => {
  assert.deepEqual(parseSetIds({ ids: ['KEPe0', '00sHx'] }), ['KEPe0', '00sHx']);
  for (const bad of [null, {}, { ids: [] }, { ids: 'KEPe0' }, { ids: ['KEPe0', 5] }, { ids: ["a' OR"] }, { ids: Array(1001).fill('KEPe0') }]) assert.equal(parseSetIds(bad), null);
});
