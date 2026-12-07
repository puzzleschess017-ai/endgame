import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARCHIVE_START, archiveDayOf, archiveDays, isArchiveDay, neighbourDays, solutionLine, solvePuzzle } from './dailyArchive.ts';

const NOW = new Date('2026-12-08T10:00:00Z');

test('the archive holds the days from the start up to yesterday, not today or later', () => {
  assert.ok(isArchiveDay(ARCHIVE_START, NOW));
  assert.ok(isArchiveDay('2026-12-07', NOW));
  assert.ok(!isArchiveDay('2026-12-08', NOW), 'today stays out until tomorrow');
  assert.ok(!isArchiveDay('2026-12-09', NOW));
  assert.ok(!isArchiveDay('2026-11-30', NOW), 'before the start');
  assert.ok(!isArchiveDay('2026-02-30', NOW), 'not a real day');
  assert.ok(!isArchiveDay('2026-12-7', NOW));
  assert.deepEqual(archiveDays(NOW), ['2026-12-07', '2026-12-06', '2026-12-05', '2026-12-04', '2026-12-03', '2026-12-02', '2026-12-01']);
});

test('an archive address names its day, and the first and last days have one neighbour', () => {
  assert.equal(archiveDayOf('/daily/2026-12-07'), '2026-12-07');
  assert.equal(archiveDayOf('/daily/archive'), null);
  assert.deepEqual(neighbourDays('2026-12-01', NOW), { previous: null, next: '2026-12-02' });
  assert.deepEqual(neighbourDays('2026-12-07', NOW), { previous: '2026-12-06', next: null });
});

test('the solution is written in chess notation from the position the player sees', () => {
  // Lichess J2WH4: Black takes on a4, then 27. Qxh7+ Rxh7 28. Nf7#.
  const white = solvePuzzle('r6k/pp1bb1rp/q2Npp2/2Pp3Q/PP6/6RR/2P2PPP/6K1 b - - 13 26', ['a6a4', 'h5h7', 'g7h7', 'd6f7']);
  assert.equal(white.side, 'White');
  assert.equal(white.opponentMove, 'Qxa4');
  assert.equal(solutionLine(white), '27. Qxh7+ Rxh7 28. Nf7#');
  // Lichess 8G40z: White takes on e6, then 34... Rh4+ 35. gxh4 Qf3#.
  const black = solvePuzzle('8/6k1/p1q1pp1p/4Q1p1/2r5/6PK/P4P1P/4R3 w - - 0 34', ['e5e6', 'c4h4', 'g3h4', 'c6f3']);
  assert.equal(black.side, 'Black');
  assert.equal(solutionLine(black), '34... Rh4+ 35. gxh4 Qf3#');
});
