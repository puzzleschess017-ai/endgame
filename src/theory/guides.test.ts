import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { GUIDE_CALCULATION, GUIDE_OPERA, GUIDE_RETI, GUIDES, GUIDES_LESSONS, guideForPath, guidePath } from './guides.ts';

function words(lesson: (typeof GUIDES_LESSONS)[number]): number {
  const texts = [...lesson.intro, ...lesson.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? [])])];
  return texts.join(' ').split(/\s+/).length;
}

test('three guides with unique slugs, every related guide exists', () => {
  assert.equal(GUIDES_LESSONS.length, 3);
  const slugs = GUIDES_LESSONS.map((l) => l.slug);
  assert.equal(new Set(slugs).size, 3);
  for (const lesson of GUIDES_LESSONS) {
    for (const slug of lesson.related) assert.ok(slugs.includes(slug) && slug !== lesson.slug, `${lesson.slug} -> ${slug}`);
    assert.ok(GUIDES.groups.includes(lesson.group));
  }
});

test('the guides are long articles', () => {
  for (const lesson of GUIDES_LESSONS) assert.ok(words(lesson) >= 700, `${lesson.slug}: ${words(lesson)} words`);
});

test('every position is legal, and the lines in the text are correct', () => {
  for (const lesson of GUIDES_LESSONS) {
    new Chess(lesson.practice.fen);
    for (const s of lesson.sections) if (s.diagram) new Chess(s.diagram.fen);
  }
  const reti = new Chess(GUIDE_RETI);
  reti.move('Qd8+');
  assert.deepEqual(reti.moves(), ['Kxd8']);
  reti.move('Kxd8');
  reti.move('Bg5+');
  assert.deepEqual(reti.moves().sort(), ['Kc7', 'Ke8']);
  for (const [reply, mate] of [['Kc7', 'Bd8#'], ['Ke8', 'Rd8#']]) {
    const line = new Chess(reti.fen());
    line.move(reply);
    line.move(mate);
    assert.ok(line.isCheckmate(), reply);
  }
  const opera = new Chess(GUIDE_OPERA);
  opera.move('Qb8+');
  assert.deepEqual(opera.moves(), ['Nxb8']);
  opera.move('Nxb8');
  opera.move('Rd8#');
  assert.ok(opera.isCheckmate());
  const calc = new Chess(GUIDE_CALCULATION);
  calc.move('Qxh7+');
  assert.deepEqual(calc.moves(), ['Rxh7']);
  calc.move('Rxh7');
  calc.move('Nf7#');
  assert.ok(calc.isCheckmate());
});

test('addresses', () => {
  assert.equal(guidePath('how-to-calculate'), '/guides/how-to-calculate');
  assert.equal(guideForPath('/guides/how-to-calculate/')?.slug, 'how-to-calculate');
  assert.equal(guideForPath('/guides'), undefined);
  assert.equal(guideForPath('/guides/nope'), undefined);
});
