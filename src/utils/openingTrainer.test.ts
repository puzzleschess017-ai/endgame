import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OPENING_LESSONS } from '../theory/openings.ts';
import { afterPlaying, lineState, linesOf, mergeOpeningProgress, parseOpeningProgress, OPENING_STEPS } from './openingTrainer.ts';

test('every opening lesson has lines to train, from the right side', () => {
  for (const lesson of OPENING_LESSONS) {
    const lines = linesOf(lesson);
    assert.ok(lines.length >= 1, lesson.slug);
    for (const line of lines) {
      assert.equal(line.side, lesson.kind === 'Defence' ? 'black' : 'white');
      assert.ok(line.moves.length >= 2, line.id);
      assert.ok(line.id.startsWith(`${lesson.slug}:`));
    }
    assert.equal(new Set(lines.map((l) => l.id)).size, lines.length, 'ids are unique');
  }
});

test('a line that is only the start of a longer one is left out', () => {
  const italian = linesOf(OPENING_LESSONS.find((l) => l.slug === 'italian-game')!);
  const texts = italian.map((l) => l.text);
  assert.ok(!texts.includes('1.e4 e5 2.Nf3 Nc6 3.Bc4'));
  assert.ok(texts.some((t) => t.startsWith('1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5')));
});

test('spaced repetition: up a box when clean, back to tomorrow after a mistake', () => {
  const now = new Date(2026, 11, 19, 10);
  let p = afterPlaying({}, 'x:1', true, now);
  assert.deepEqual([p['x:1'].box, p['x:1'].due], [0, '2026-12-20']);
  p = afterPlaying(p, 'x:1', true, now);
  assert.deepEqual([p['x:1'].box, p['x:1'].due], [1, '2026-12-22']);
  p = afterPlaying(p, 'x:1', false, now);
  assert.deepEqual([p['x:1'].box, p['x:1'].due], [0, '2026-12-20']);
  for (let i = 0; i < 10; i += 1) p = afterPlaying(p, 'x:1', true, now);
  assert.equal(p['x:1'].box, OPENING_STEPS.length);
  assert.equal(lineState(p, 'x:1', now), 'learned');
  assert.equal(lineState(p, 'y:2', now), 'new');
  assert.equal(lineState(p, 'x:1', new Date(2027, 5, 1)), 'due');
});

test('parse and merge keep the newer copy and drop junk', () => {
  const a = { 'x:1': { box: 1, due: '2026-12-20', at: 5 }, bad: { box: 1, due: 'x', at: 1 } };
  const b = { 'x:1': { box: 3, due: '2026-12-30', at: 9 }, 'y:2': { box: 0, due: '2026-12-20', at: 1 } };
  assert.deepEqual(Object.keys(parseOpeningProgress(a)), ['x:1']);
  const m = mergeOpeningProgress(a, b);
  assert.equal(m['x:1'].box, 3);
  assert.ok(m['y:2']);
});

test('the openings without a lesson: legal lines, at least three each, unique ids and slugs', async () => {
  const { TRAINER_OPENINGS } = await import('./trainerOpenings.ts');
  const { OPENINGS } = await import('../theory/openings.ts');
  assert.ok(TRAINER_OPENINGS.length >= 24);
  assert.equal(new Set(TRAINER_OPENINGS.map((o) => o.slug)).size, TRAINER_OPENINGS.length);
  const ids = TRAINER_OPENINGS.flatMap((o) => o.lines.map((l) => l.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const o of TRAINER_OPENINGS) {
    assert.ok(OPENINGS.groups.includes(o.group), o.slug);
    assert.ok(o.lines.length >= 1, o.slug);
    assert.ok(o.lines.length >= 3, o.slug);
    for (const l of o.lines) assert.equal(l.side, o.side);
  }
});

test('the extra lines keep every line of the lessons (same ids, first line first)', async () => {
  const { TRAINER_OPENINGS } = await import('./trainerOpenings.ts');
  for (const lesson of OPENING_LESSONS) {
    const own = linesOf(lesson).map((l) => l.id);
    const all = TRAINER_OPENINGS.find((o) => o.slug === lesson.slug)!.lines.map((l) => l.id);
    assert.deepEqual(all.slice(0, own.length), own, lesson.slug);
  }
});
