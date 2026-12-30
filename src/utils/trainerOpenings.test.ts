import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineText, positionAfter, reviewText } from './openingTrainer.ts';
import { openingPlace, openingQuery, TRAINER_LINES, TRAINER_OPENINGS } from './trainerOpenings.ts';

test('the picture of an opening shows its first moves', () => {
  const pictures = new Map(TRAINER_OPENINGS.map((o) => [o.slug, lineText(o.start)]));
  for (const { slug, start, lines } of TRAINER_OPENINGS) {
    assert.ok(start.length >= 1 && start.length <= 8, slug);
    assert.ok(lines.some((line) => line.text.startsWith(lineText(start))), `${slug}: the start of a line`);
  }
  assert.equal(new Set([...pictures.values()]).size, TRAINER_OPENINGS.length, 'no two openings look the same');
  assert.equal(pictures.get('italian-game'), '1.e4 e5 2.Nf3 Nc6 3.Bc4');
  // Its lesson starts with a picture from deep in a line, and the London has no more than 1.d4 in common.
  assert.equal(pictures.get('vienna-game'), '1.e4 e5 2.Nc3');
  assert.equal(pictures.get('london-system'), '1.d4 d5 2.Nf3 Nf6 3.Bf4');
  assert.equal(positionAfter(TRAINER_OPENINGS[0].start).turn(), 'b');
});

test('the small boards of an opening have names of their own', () => {
  for (const { slug, name, lines } of TRAINER_OPENINGS) {
    assert.equal(new Set(lines.map((line) => line.title)).size, lines.length, slug);
    assert.ok(!lines.some((line) => line.title === 'The full line'), slug);
    assert.doesNotMatch(name, /^The |:/);
  }
});

test('the address says what is open, and is read back', () => {
  assert.deepEqual(openingPlace(''), { opening: undefined, line: undefined });
  assert.equal(openingQuery({}), '');
  for (const opening of TRAINER_OPENINGS) {
    assert.equal(openingQuery({ opening }), `opening=${opening.slug}`);
    assert.deepEqual(openingPlace(`?opening=${opening.slug}`), { opening, line: undefined });
    for (const line of opening.lines) assert.equal(openingPlace(openingQuery({ opening, line })).line, line);
  }
  assert.deepEqual(openingPlace('?opening=nothing&line=x'), { opening: undefined, line: undefined });
  assert.equal(openingPlace(`?opening=italian-game&line=${TRAINER_LINES.at(-1)!.id.split(':')[1]}`).line, undefined, 'a line of another opening');
});

test('the day a line comes back, in words', () => {
  const now = new Date(2026, 11, 30, 23, 50);
  assert.deepEqual(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-06'].map((day) => reviewText(day, now)), ['Next review: Today', 'Next review: Today', 'Next review: Tomorrow', 'Next review: In 7 days']);
});

test('openingLines.ts is what the lessons and the extra lines give (after a change: npx tsx scripts/build-opening-lines.ts)', async () => {
  const { readFileSync } = await import('node:fs');
  const { openingLinesFile } = await import('./trainerOpeningsSource.ts');
  assert.equal(readFileSync(new URL('./openingLines.ts', import.meta.url), 'utf8'), openingLinesFile());
  for (const { slug, start, startFen, lines } of TRAINER_OPENINGS) {
    assert.equal(positionAfter(start).fen(), startFen, slug);
    for (const line of lines) assert.equal(positionAfter(line.moves).fen(), line.fen, line.id);
  }
});
