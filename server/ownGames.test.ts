import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTurns, fetchOwnGames, parseOwnGamesQuery } from './ownGames.ts';

function fake(routes: Record<string, { status?: number; body: unknown }>) {
  const asked: string[] = [];
  const impl = async (url: string) => {
    asked.push(url);
    const hit = Object.entries(routes).find(([k]) => url.startsWith(k));
    const status = hit ? hit[1].status ?? 200 : 404;
    const body = hit ? hit[1].body : '';
    return {
      ok: status < 400,
      status,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
      json: async () => body,
    };
  };
  return { impl, asked };
}

describe('own games endpoint', () => {
  it('checks the query', () => {
    assert.deepEqual(parseOwnGamesQuery({ site: 'lichess', user: 'Marko', max: '5' }), { ok: true, site: 'lichess', user: 'Marko', max: 5 });
    assert.equal(parseOwnGamesQuery({ site: 'fics', user: 'Marko' }).ok, false);
    assert.equal(parseOwnGamesQuery({ site: 'lichess', user: 'a/b' }).ok, false);
    const most = parseOwnGamesQuery({ site: 'chesscom', user: 'Marko', max: '100' });
    assert.ok(most.ok && most.max === 100);
    const big = parseOwnGamesQuery({ site: 'chesscom', user: 'Marko', max: '999' });
    assert.ok(big.ok && big.max === 10);
  });
  it('reads Lichess games', async () => {
    const line = JSON.stringify({ id: 'abc', variant: 'standard', moves: 'e4 e5', players: { white: { user: { name: 'Marko' } }, black: { user: { name: 'Ana' } } } });
    const { impl, asked } = fake({ 'https://lichess.org/api/games/user/Marko': { body: line + '\n' } });
    const r = await fetchOwnGames('lichess', 'Marko', 5, impl);
    assert.ok(r.ok && r.games.length === 1 && r.games[0].color === 'white');
    assert.ok(asked[0].includes('max=5'));
  });
  it('reads the newest Chess.com month first', async () => {
    const month = (id: string, t: number) => ({ url: `https://www.chess.com/game/live/${id}`, rules: 'chess', end_time: t, pgn: '1. e4 e5 2. Nf3 *', white: { username: 'marko' }, black: { username: 'x' } });
    const { impl, asked } = fake({
      'https://api.chess.com/pub/player/marko/games/archives': { body: { archives: ['https://api.chess.com/pub/player/marko/games/2026/11', 'https://api.chess.com/pub/player/marko/games/2026/12'] } },
      'https://api.chess.com/pub/player/marko/games/2026/12': { body: { games: [month('1', 10), month('2', 20)] } },
      'https://api.chess.com/pub/player/marko/games/2026/11': { body: { games: [month('0', 5)] } },
    });
    const r = await fetchOwnGames('chesscom', 'Marko', 2, impl);
    assert.ok(r.ok);
    if (r.ok) assert.deepEqual(r.games.map((g) => g.id), ['2', '1']);
    assert.equal(asked.length, 2);
  });
  it('reads the months one after the other until there are enough games', async () => {
    const month = (id: string, t: number) => ({ url: `https://www.chess.com/game/live/${id}`, rules: 'chess', end_time: t, pgn: '1. e4 e5 2. Nf3 *', white: { username: 'marko' }, black: { username: 'x' } });
    const base = 'https://api.chess.com/pub/player/marko/games/';
    const { impl, asked } = fake({
      [`${base}archives`]: { body: { archives: ['2026/10', '2026/11', '2026/12'].map((m) => base + m) } },
      [`${base}2026/12`]: { body: { games: [month('4', 40)] } },
      [`${base}2026/11`]: { body: { games: [month('2', 20), month('3', 30)] } },
      [`${base}2026/10`]: { body: { games: [month('1', 10)] } },
    });
    const r = await fetchOwnGames('chesscom', 'Marko', 3, impl);
    assert.ok(r.ok);
    if (r.ok) assert.deepEqual(r.games.map((g) => g.id), ['4', '3', '2']);
    assert.equal(asked.length, 3, 'the oldest month was not needed');
  });
  it('asks Lichess one question at a time, refuses when too many wait, and is quiet for a minute after a 429', async () => {
    let clock = 0;
    const turns = createTurns({ maxWaiting: 2, now: () => clock });
    let running = 0;
    let most = 0;
    const ask = () => new Promise<number>((resolve) => {
      running += 1;
      most = Math.max(most, running);
      setTimeout(() => {
        running -= 1;
        resolve(1);
      }, 5);
    });
    assert.deepEqual(await Promise.all([turns.take(ask), turns.take(ask), turns.take(ask)]), [1, 1, null]);
    assert.equal(most, 1);
    const { impl, asked } = fake({ 'https://lichess.org/': { status: 429, body: '' } });
    const first = await fetchOwnGames('lichess', 'Marko', 5, impl, turns);
    assert.ok(!first.ok && first.status === 502);
    const second = await fetchOwnGames('lichess', 'Marko', 5, impl, turns);
    assert.ok(!second.ok && second.status === 503);
    assert.equal(asked.length, 1, 'nothing was asked in the quiet minute');
    clock = 61_000;
    await fetchOwnGames('lichess', 'Marko', 5, impl, turns);
    assert.equal(asked.length, 2);
  });
  it('says when the player does not exist', async () => {
    const { impl } = fake({});
    const r = await fetchOwnGames('chesscom', 'nobody', 5, impl);
    assert.ok(!r.ok && r.status === 404);
  });
});
