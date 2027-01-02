import { test } from 'node:test';
import assert from 'node:assert/strict';
import { looksLikeGameLink, readGameLink } from './gameLink.ts';

test('every shape of a Chess.com link is read', () => {
  for (const url of [
    'https://www.chess.com/game/live/191542461078',
    'https://www.chess.com/live/game/191542461078?move=12',
    'https://www.chess.com/analysis/game/live/191542461078/review',
    'chess.com/game/191542461078',
    'https://www.chess.com/live#g=191542461078',
  ]) assert.deepEqual(readGameLink(url), { site: 'chesscom', id: '191542461078', daily: false }, url);
  assert.deepEqual(readGameLink(' https://www.chess.com/game/daily/86998824 '), { site: 'chesscom', id: '86998824', daily: true });
  assert.equal(readGameLink('https://www.chess.com/game/live/43735CA7-eda0-11f1-85e4-2495a101000f')?.id, '43735ca7-eda0-11f1-85e4-2495a101000f');
});

test('the player is taken from the link or the text shared with it', () => {
  assert.equal(readGameLink('https://www.chess.com/game/live/191542461078?username=Marko')?.player, 'Marko');
  assert.equal(readGameLink('Check out this #chess game: Marko_1 vs Ana - https://www.chess.com/live/game/191542461078')?.player, 'Marko_1');
});

test('a Lichess link gives the game and the side', () => {
  assert.deepEqual(readGameLink('https://lichess.org/q7ZvsdUF'), { site: 'lichess', id: 'q7ZvsdUF' });
  assert.deepEqual(readGameLink('https://lichess.org/q7ZvsdUF/black#20'), { site: 'lichess', id: 'q7ZvsdUF', side: 'black' });
  assert.deepEqual(readGameLink('https://lichess.org/game/sNCm4rvl6pqS'), { site: 'lichess', id: 'sNCm4rvl' });
  // The address Lichess shows since the end of 2026.
  assert.deepEqual(readGameLink('https://lichess.org/game/sNCm4rvl/white'), { site: 'lichess', id: 'sNCm4rvl', side: 'white' });
  assert.deepEqual(readGameLink('https://lichess.org/game/sNCm4rvl/black#31'), { site: 'lichess', id: 'sNCm4rvl', side: 'black' });
  assert.deepEqual(readGameLink('https://lichess.org/game/export/q7ZvsdUF'), { site: 'lichess', id: 'q7ZvsdUF' });
  assert.deepEqual(readGameLink('https://lichess.org/embed/game/q7ZvsdUF?theme=auto'), { site: 'lichess', id: 'q7ZvsdUF' });
  assert.deepEqual(readGameLink('lichess.org/q7ZvsdUFabcd'), { site: 'lichess', id: 'q7ZvsdUF' });
});

test('other addresses are not games', () => {
  for (const url of ['', '1. e4 e5', 'https://lichess.org/training', 'https://lichess.org/study/q7ZvsdUF', 'https://www.chess.com/puzzles/problem/123456', 'https://www.chess.com/member/marko', 'https://notchess.com.example/game/live/191542461078', 'https://example.com/game/live/191542461078']) assert.equal(readGameLink(url), null, url);
  assert.ok(looksLikeGameLink('https://www.chess.com/member/marko'));
  assert.ok(!looksLikeGameLink('[Site "https://lichess.org/q7ZvsdUF"]\n1. e4'));
});
