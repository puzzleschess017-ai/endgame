import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { MAX_SEED, challengeMessage, challengePreview, decodeChallenge, encodeChallenge, newSeed, outcomeOf, playedRun, resultMessage, savePlayedRun, type Challenge } from './challenge.ts';

const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
beforeEach(() => store.clear());

const sprint: Challenge = { mode: 'sprint', seed: 1234567, minutes: 5, score: 14 };
const streak: Challenge = { mode: 'streak', seed: MAX_SEED, score: 7 };

test('a challenge survives the way through the link', () => {
  assert.deepEqual(decodeChallenge('sprint', encodeChallenge(sprint)), sprint);
  assert.deepEqual(decodeChallenge('streak', encodeChallenge(streak)), streak);
  for (const r of [0, 0.5, 0.999999999]) {
    const seed = newSeed(() => r);
    assert.ok(Number.isInteger(seed) && seed >= 1 && seed <= MAX_SEED);
    assert.equal(decodeChallenge('streak', encodeChallenge({ ...streak, seed }))?.seed, seed);
  }
});

test('a damaged link, or the link of the other mode, is no challenge', () => {
  for (const bad of [undefined, null, '', 'abc', 'abc-4-10', 'abc-3-0', '0-3-5', 'zzzzzz-3-5', 'abc-3-1000', 'abc-3-5-6', '<b>-3-5', ['abc-3-5']]) {
    assert.equal(decodeChallenge('sprint', bad), null, String(bad));
  }
  assert.equal(decodeChallenge('sprint', encodeChallenge(streak)), null);
  assert.equal(decodeChallenge('streak', encodeChallenge(sprint)), null);
});

test('the higher score wins', () => {
  assert.equal(outcomeOf(15, 14), 'win');
  assert.equal(outcomeOf(14, 14), 'draw');
  assert.equal(outcomeOf(0, 14), 'loss');
  assert.match(resultMessage(sprint, 15), /I win 15 : 14!/);
  assert.match(resultMessage(sprint, 14), /a draw, 14 : 14/);
  assert.match(resultMessage(streak, 3), /Puzzle Streak: you win 7 : 3/);
});

test('only the first try of a challenge is kept, apart for every length of Sprint', () => {
  assert.equal(playedRun(sprint), null);
  savePlayedRun(sprint, 9, true);
  savePlayedRun(sprint, 20, true);
  assert.equal(playedRun(sprint)?.score, 9);
  assert.equal(playedRun(sprint)?.friend, true);
  assert.equal(playedRun({ ...sprint, minutes: 3 }), null);
  savePlayedRun(streak, 7, false);
  assert.equal(playedRun(streak)?.friend, false);
  store.set('ctg_challenge_runs_v1', '{broken');
  assert.equal(playedRun(sprint), null);
});

test('the message and the preview name the score to beat', () => {
  assert.match(challengeMessage(sprint), /5 minutes\. My score: 14\./);
  assert.match(challengeMessage(streak), /My score: 7 in a row\./);
  assert.match(challengePreview(sprint).title, /^Can you beat 14\? Puzzle Sprint \|/);
});
