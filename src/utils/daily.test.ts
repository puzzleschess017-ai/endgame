import assert from 'node:assert/strict';
import { describe, it, test } from 'node:test';
import { Chess } from 'chess.js';
import { dailyShareText, finalPosition, parseDailyStore, sideToPlay, untilNextPuzzle } from './daily.ts';

test('parseDailyStore keeps only well-formed days and results', () => {
  assert.deepEqual(parseDailyStore(null), {});
  assert.deepEqual(parseDailyStore('not json'), {});
  assert.deepEqual(parseDailyStore('[1,2]'), {});
  assert.deepEqual(
    parseDailyStore(JSON.stringify({ '2026-12-01': 'solved', '2026-12-02': 'failed', x: 'solved', '2026-12-03': 'maybe' })),
    { '2026-12-01': 'solved', '2026-12-02': 'failed' },
  );
});

test('the player moves for the side that does not make the setup move', () => {
  assert.equal(sideToPlay('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), 'Black');
  assert.equal(sideToPlay('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'), 'White');
});

test('finalPosition plays the whole solution and shows the mate', () => {
  // the 2026-12-01 daily puzzle: a mate in 2 for Black
  const end = finalPosition('4r3/pp3pk1/5Rb1/3P1nP1/P1P5/5P1K/6P1/2R5 w - - 3 42', ['c4c5', 'e8h8', 'h3g4', 'h8h4']);
  assert.equal(end.orientation, 'black');
  assert.deepEqual(end.lastMove, ['h8', 'h4']);
  assert.equal(end.check, 'white');
  assert.ok(new Chess(end.fen).isCheckmate());
});

test('untilNextPuzzle counts down to the next UTC midnight', () => {
  assert.equal(untilNextPuzzle(new Date('2026-12-01T18:48:00Z')), '5h 12m');
  assert.equal(untilNextPuzzle(new Date('2026-12-01T23:50:00Z')), '10m');
  assert.equal(untilNextPuzzle(new Date('2026-12-01T23:59:59Z')), '1m');
});

describe('dailyShareText', () => {
  it('says the date, how it went and links to the puzzle', () => {
    const text = dailyShareText('2026-12-03', 'solved', true);
    assert.equal(text, '♟️ Chess Tactics Guide daily puzzle, 3 December\n✅ Mate in 2, solved on the first try\nCan you find it? https://www.chesstacticsguide.com/daily');
    assert.match(dailyShareText('2026-12-03', 'solved', false), /solved after a miss/);
    assert.match(dailyShareText('2026-12-03', 'solved', null), /✅ Mate in 2, solved\n/);
    assert.match(dailyShareText('2026-12-03', 'failed', null), /❌ Mate in 2, missed it today/);
  });
});

import { dailyStreak, puzzleDay } from './daily.ts';

test('daily streak: days played in a row, kept while today is still open', () => {
  const store = { '2026-12-04': 'solved', '2026-12-06': 'failed', '2026-12-07': 'solved' } as const;
  assert.deepEqual(dailyStreak(store, '2026-12-08'), { current: 2, best: 2, solved: 2, playedToday: false });
  assert.deepEqual(dailyStreak({ ...store, '2026-12-08': 'solved' }, '2026-12-08'), { current: 3, best: 3, solved: 3, playedToday: true });
  assert.equal(dailyStreak(store, '2026-12-09').current, 0, 'a missed day ends it');
  assert.equal(dailyStreak({ '2026-12-31': 'solved', '2027-01-01': 'solved' }, '2027-01-01').current, 2, 'across the new year');
  assert.equal(puzzleDay(new Date('2026-12-08T23:30:00Z')), '2026-12-08');
});

test('nextPuzzleClock counts down to midnight UTC', async () => {
  const { nextPuzzleClock } = await import('./daily.ts');
  assert.equal(nextPuzzleClock(new Date('2026-12-18T15:47:27Z')), '08:12:33');
  assert.equal(nextPuzzleClock(new Date('2026-12-18T23:59:59Z')), '00:00:01');
});

test('dailyWeek: the last seven days ending today, with their results', async () => {
  const { dailyWeek, previousPuzzleDay } = await import('./daily.ts');
  const week = dailyWeek({ '2026-12-12': 'solved', '2026-12-17': 'failed', '2026-12-18': 'solved' }, '2026-12-18');
  assert.deepEqual(week.map((d) => d.day), ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
  assert.deepEqual(week.map((d) => d.result), ['solved', null, null, null, null, 'failed', 'solved']);
  assert.deepEqual(week.map((d) => d.isToday), [false, false, false, false, false, false, true]);
  assert.equal(previousPuzzleDay('2026-12-01'), '2026-11-30');
});
