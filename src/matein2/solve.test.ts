import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { MATE_POSITIONS } from './positions.ts';
import { answerFirstMove, defences, matesInOne, solutionLines, startFen } from './solve.ts';
import { isLocked, MATE2_COUNT, parseMateProgress, startIndex, withMateResult } from './progress.ts';

test('every position is a mate in 2 with exactly one right first move', () => {
  assert.equal(new Set(MATE_POSITIONS.map((p) => p.setup)).size, MATE_POSITIONS.length, 'a position is in the list twice');
  for (const position of MATE_POSITIONS) {
    const fen = startFen(position);
    assert.equal(matesInOne(fen).length, 0, `${fen} is a mate in 1`);
    const keys = new Chess(fen)
      .moves({ verbose: true })
      .filter((move) => {
        const replies = new Chess(move.after).moves({ verbose: true });
        return replies.length > 0 && replies.every((reply) => matesInOne(reply.after).length > 0);
      })
      .map((move) => move.san);
    assert.deepEqual(keys, [position.key], fen);
  }
});

test('Black answers the right move with a defence and a wrong one with an escape', () => {
  const position = MATE_POSITIONS[0];
  const right = new Chess(startFen(position));
  right.move(position.key);
  const answer = answerFirstMove(right.fen(), () => 0.99);
  assert.equal(answer.kind, 'right');
  if (answer.kind === 'right') assert.ok(matesInOne(answer.reply.after).length > 0);

  const wrong = new Chess(startFen(position));
  wrong.move('Kb6');
  const refuted = answerFirstMove(wrong.fen(), () => 0);
  assert.equal(refuted.kind, 'refuted');
  if (refuted.kind === 'refuted') assert.equal(matesInOne(refuted.reply.after).length, 0);
});

test('a first move that leaves Black without a move is a stalemate', () => {
  assert.deepEqual(answerFirstMove('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), { kind: 'stalemate' });
});

test('the solution has a mate for every defence', () => {
  for (const position of MATE_POSITIONS.slice(0, 12)) {
    const chess = new Chess(startFen(position));
    chess.move(position.key);
    const lines = solutionLines(position);
    assert.equal(lines.reduce((n, line) => n + line.replies.length, 0), defences(chess.fen()).length);
    for (const line of lines) assert.match(line.mate, /#$/);
  }
});

test('a guest plays any 3 puzzles, a free account 10 new ones a day, Premium all of them', () => {
  const all = MATE_POSITIONS.length;
  const setups = MATE_POSITIONS.map((position) => position.setup);
  /** The puzzles that are open, when the ones at these places were played before today and today. */
  const open = (tier: 'guest' | 'free' | 'premium', before: number[] = [], today: number[] = []) => {
    const played = { ever: new Set([...before, ...today].map((i) => setups[i])), today: new Set(today.map((i) => setups[i])) };
    return setups.flatMap((setup, i) => (isLocked(tier, { setup }, played) ? [] : [i]));
  };
  const places = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
  assert.deepEqual([open('guest').length, open('free').length, open('premium').length], [all, all, all]);
  // Whichever they are: after two of them every puzzle is still open, after three none is, also none of those three.
  assert.equal(open('guest', [4, 900]).length, all);
  assert.deepEqual([open('guest', [4, 900, 7]), open('guest', places(0, 40))], [[], []]);
  // An account goes on until its tenth new puzzle of the day. Then what it has played, today or before, is what stays open.
  assert.equal(open('free', places(0, 60), places(200, 9)).length, all);
  assert.deepEqual(open('free', places(0, 60), places(200, 10)), [...places(0, 60), ...places(200, 10)]);
  assert.equal(open('premium', places(0, 60), places(200, 40)).length, all);
});

test('the number of puzzles said on the site is the number there is', () => {
  assert.equal(MATE2_COUNT, MATE_POSITIONS.length);
});

test('the first result of a puzzle stays, and broken saves are ignored', () => {
  const solved = withMateResult({}, 'a', 'solved');
  assert.deepEqual(withMateResult(solved, 'a', 'shown'), { a: 'solved' });
  assert.deepEqual(parseMateProgress('{"a":"solved","b":7}'), { a: 'solved' });
  assert.deepEqual(parseMateProgress('nonsense'), {});
  assert.deepEqual(parseMateProgress(null), {});
});

test('the address picks the puzzle; without one it is the first that is still open', () => {
  const setups = ['a', 'b', 'c'];
  assert.equal(startIndex('?p=3', setups, {}), 2);
  assert.equal(startIndex('?p=9', setups, { a: 'solved' }), 1);
  assert.equal(startIndex('', setups, { a: 'solved', b: 'shown' }), 2);
  assert.equal(startIndex('', setups, { a: 'solved', b: 'solved', c: 'solved' }), 0);
});
