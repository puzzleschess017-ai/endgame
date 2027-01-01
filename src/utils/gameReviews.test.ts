import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { leaveGameLink, reviewId, reviewsUsed, takeGameLink, takeReview } from './gameReviews.ts';

function storage() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
}
beforeEach(() => {
  Object.assign(globalThis, { localStorage: storage(), sessionStorage: storage() });
});
const game = (n: number, length = 20) => ({ startFen: 'start', moves: Array.from({ length }, (_, i) => ({ uci: `a${(i % 8) + 1}b${((i + n) % 8) + 1}${n}` })) });
const DAY = '2027-01-02';

test('a guest has one game for ever, and may open that one again', () => {
  assert.deepEqual(reviewsUsed('guest', DAY), { used: 0, most: 1 });
  assert.ok(takeReview('guest', game(1), DAY));
  assert.equal(takeReview('guest', game(2), DAY), false);
  assert.equal(takeReview('guest', game(2), '2027-02-01'), false);
  assert.ok(takeReview('guest', game(1), DAY));
  assert.deepEqual(reviewsUsed('guest', DAY), { used: 1, most: 1 });
});

test('a free account has five a day, and the one of the guest is not among them', () => {
  takeReview('guest', game(0), DAY);
  for (let n = 1; n <= 5; n++) assert.ok(takeReview('free', game(n), DAY), String(n));
  assert.equal(takeReview('free', game(6), DAY), false);
  assert.ok(takeReview('free', game(3), DAY), 'the same game again');
  assert.deepEqual(reviewsUsed('free', DAY), { used: 5, most: 5 });
  assert.ok(takeReview('free', game(6), '2027-01-03'));
  assert.deepEqual(reviewsUsed('free', '2027-01-03'), { used: 1, most: 5 });
});

test('Premium has no limit, and a few moves are not a game', () => {
  for (let n = 1; n <= 30; n++) assert.ok(takeReview('premium', game(n), DAY));
  takeReview('guest', game(1), DAY);
  assert.ok(takeReview('guest', game(2, 7), DAY));
  assert.deepEqual(reviewsUsed('premium', DAY), { used: 0, most: Infinity });
});

test('the name of a game depends on its moves', () => {
  assert.equal(reviewId(game(1)), reviewId(game(1)));
  assert.notEqual(reviewId(game(1)), reviewId(game(2)));
  assert.notEqual(reviewId(game(1)), reviewId({ ...game(1), startFen: 'other' }));
});

test('the link typed on Home is read once, and only when it is one of a game', () => {
  leaveGameLink('https://lichess.org/q7ZvsdUF');
  assert.equal(takeGameLink(), 'https://lichess.org/q7ZvsdUF');
  assert.equal(takeGameLink(), '');
  leaveGameLink('https://example.com/');
  assert.equal(takeGameLink(), '');
});
