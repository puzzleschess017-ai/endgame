import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ACCESS } from './access.ts';
import { ENDGAME_LIST } from './endgameTrainer.ts';
import { ENDGAMES_COUNT, OPENING_LINES_COUNT, OPENINGS_COUNT, pricingGroups, type PricingRow } from './pricing.ts';
import { TRAINER_OPENINGS } from './trainerOpenings.ts';

function find(label: RegExp): PricingRow {
  for (const group of pricingGroups()) {
    const hit = group.rows.find((r) => label.test(r.label));
    if (hit) return hit;
  }
  throw new Error(`no row for ${label}`);
}

describe('pricing table', () => {
  it('has a guest, free and Premium cell in every row', () => {
    for (const group of pricingGroups()) {
      assert.ok(group.rows.length > 0, group.id);
      for (const r of group.rows) {
        for (const cell of [r.guest, r.free, r.premium]) assert.ok(typeof cell === 'string' || typeof cell === 'boolean', r.label);
      }
    }
  });
  it('follows the access rules: what a plan can pick is what the row says', () => {
    const cycles = find(/Cycles/);
    assert.deepEqual([cycles.guest, cycles.free, cycles.premium], ['2 (trial set)', 'Up to 9', 'Up to 9']);
    const counts = find(/Puzzles in a set/);
    assert.deepEqual([counts.guest, counts.free, counts.premium], ['5 (trial set)', 'Up to 300', 'Up to 1000']);
    assert.equal(ACCESS.premium.woodpecker.counts.at(-1), 1000);
    assert.equal(find(/Difficulty/).free, 'Easy, Medium, Hard, Expert');
    assert.equal(find(/Difficulty/).premium, 'Easy, Medium, Hard, Expert, Mixed');
    assert.equal(find(/Puzzle types/).free, 'Classic');
    assert.equal(find(/Puzzle types/).premium, 'Classic, Endgame');
  });
  it('what is open to everybody: a tick in every column, and the pages of these trainings know no plan', () => {
    const open = pricingGroups()[0];
    assert.equal(open.id, 'open');
    for (const r of open.rows) assert.deepEqual([r.guest, r.free, r.premium], [true, true, true], r.label);
    for (const page of ['StreakPage', 'SurvivalPage', 'SprintPage', 'DailyPage', 'CoordinatesPage', 'PlayPage', 'theory/TheoryPage']) {
      const code = readFileSync(new URL(`../pages/${page}.tsx`, import.meta.url), 'utf8');
      assert.doesNotMatch(code, /\bACCESS\b|useLocks|GuestTrialEnd/, page);
    }
  });
  it('own games: what a guest sees, what a free account solves and what Premium adds', () => {
    const cells = (label: RegExp) => [find(label).guest, find(label).free, find(label).premium];
    assert.deepEqual(cells(/Games searched/), ['Last 10', 'Last 10, once a week', 'Up to 100']);
    assert.deepEqual(cells(/Puzzles from them/), [false, 'All of them', 'All of them']);
    for (const label of [/New games/, /Woodpecker cycles with/, /Weekly report/]) assert.deepEqual(cells(label), [false, false, true], String(label));
  });
  it('Mate in 2: one puzzle for a guest, 10 new ones a day with a free account, all of them with Premium', () => {
    const r = pricingGroups().find((group) => group.id === 'mate2')!.rows[0];
    assert.deepEqual([r.guest, r.free, r.premium], ['1 puzzle to try', '10 new ones a day', 'All 2142 puzzles']);
  });
  it('whole games in Board Analysis: one for a guest, 5 a day with a free account, no limit with Premium', () => {
    const r = find(/Whole games analyzed/);
    assert.deepEqual([r.guest, r.free, r.premium], ['1 game to try', '5 a day', 'As many as you like']);
  });
  it('Chess Eval: one round for a guest, one a day with a free account, no limit with Premium', () => {
    const r = find(/Rounds of 10/);
    assert.deepEqual([r.guest, r.free, r.premium], ['1 round to try', '1 a day', 'As many as you like']);
  });
  it('the Opening Trainer: the numbers are those of the trainer', () => {
    assert.equal(TRAINER_OPENINGS.length, OPENINGS_COUNT);
    assert.equal(TRAINER_OPENINGS.reduce((n, o) => n + o.lines.length, 0), OPENING_LINES_COUNT);
    const lines = find(/^Lines/);
    assert.deepEqual([lines.guest, lines.free, lines.premium], ['The first line of all 24 openings', 'All 83', 'All 83']);
  });
  it('the Endgame Trainer: the basic checkmates and one of every other chapter are free, and all of them with Premium', () => {
    const r = find(/Endgames against/);
    assert.equal(ENDGAME_LIST.length, ENDGAMES_COUNT);
    assert.deepEqual([r.guest, r.free, r.premium], ['1 endgame to try', '10 endgames: the basic checkmates and one from every other chapter', 'All 100 endgames']);
  });
  it('the time to look at a position: seconds for the board, minutes for a piece list', () => {
    const board = find(/Time to memorize/), list = find(/piece list/);
    assert.deepEqual([board.guest, board.free, board.premium], ['15 seconds', '10, 15 seconds', '5, 10, 15 seconds']);
    assert.deepEqual([list.guest, list.free, list.premium], [false, '2, 3 minutes', '1, 2, 3 minutes']);
  });
  it('a guest gets one short Blindfold trial round of mates, and one drill', () => {
    assert.equal(find(/^Rounds$/).guest, '1 trial round of 5 puzzles');
    assert.equal(find(/^Rounds$/).free, 'As many as you like');
    assert.equal(find(/Mate positions/).guest, 'Up to 6 pieces');
    assert.equal(find(/^Mate in/).guest, '1 move');
    assert.equal(find(/^Drills/).guest, 'Square colour');
    assert.equal(find(/Timed drills/).guest, '1 minute');
  });
  it('what a free account and Premium add in Blindfold', () => {
    assert.equal(find(/^Drills/).free, 'Square colour');
    assert.equal(find(/^Drills/).premium, 'All 10 drills');
    assert.equal(find(/Mate positions/).free, 'Up to 7 pieces');
    assert.equal(find(/Mate positions/).premium, 'Any number of pieces');
    assert.equal(find(/^Mate in/).free, '1 move');
    assert.equal(find(/^Mate in/).premium, 'Up to 3 moves');
    assert.equal(find(/Timed drills/).premium, '1 minute or No time limit');
  });
  it('the account rows: sync needs an account, the engine is not a perk (it is free for everybody)', () => {
    const sync = find(/saved to your account/);
    assert.deepEqual([sync.guest, sync.free, sync.premium], [false, true, true]);
    assert.ok(!pricingGroups().some((group) => group.rows.some((r) => /engine/i.test(r.label))), 'no pricing row for the engine');
  });
});
