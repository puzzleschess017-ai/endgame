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

test('a guest plays any 3 puzzles, a free account the first 100, Premium all of them', () => {
  const all = MATE_POSITIONS.length;
  const open = (tier: 'guest' | 'free' | 'premium', played: string[] = []) =>
    MATE_POSITIONS.flatMap(({ setup }, i) => (isLocked(tier, i, { setup }, new Set(played)) ? [] : [i]));
  assert.deepEqual([open('guest').length, open('free').length, open('premium').length], [all, 100, all]);
  assert.equal(open('free').at(-1), 99);
  // Whichever they are: after two of them every puzzle is still open, after three only those three.
  const places = [0, 499, all - 1];
  const played = places.map((i) => MATE_POSITIONS[i].setup);
  assert.equal(open('guest', played.slice(0, 2)).length, all);
  assert.deepEqual(open('guest', played), places);
  // An account is not held back by what was played before it.
  assert.equal(open('free', played).length, 100);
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
