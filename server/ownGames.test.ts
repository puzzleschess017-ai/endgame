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
    assert.deepEqual(parseOwnGamesQuery({ site: 'lichess', user: 'Marko', max: '5' }), { ok: true, site: 'lichess', user: 'Marko', max: 5, since: 0, until: 0 });
    assert.equal(parseOwnGamesQuery({ site: 'fics', user: 'Marko' }).ok, false);
    assert.equal(parseOwnGamesQuery({ site: 'lichess', user: 'a/b' }).ok, false);
    const most = parseOwnGamesQuery({ site: 'chesscom', user: 'Marko', max: '100' });
    assert.ok(most.ok && most.max === 100);
    const big = parseOwnGamesQuery({ site: 'chesscom', user: 'Marko', max: '999' });
    assert.ok(big.ok && big.max === 10);
    for (const [since, want] of [['1798119000000', 1798119000000], ['-5', 0], ['soon', 0], ['1.5', 0], [undefined, 0]] as const) {
      const q = parseOwnGamesQuery({ site: 'lichess', user: 'Marko', since });
      assert.ok(q.ok && q.since === want, String(since));
    }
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
  it('a part of a big search: only the games up to `until`, on both sites', async () => {
    const asked: string[] = [];
    const line = (id: string, at: number) => JSON.stringify({ id, variant: 'standard', createdAt: at, moves: 'e4 e5', players: { white: { user: { name: 'Marko' } }, black: { user: { name: 'Ana' } } } });
    const until = 1798000000000;
    const lichess = async (url: string) => {
      asked.push(url);
      return { ok: true, status: 200, text: async () => [line('new', until + 5), line('old', until)].join('\n'), json: async () => ({}) };
    };
    const r = await fetchOwnGames('lichess', 'Marko', 30, lichess, { until });
    assert.ok(asked[0].includes(`max=30&until=${until}&`), asked[0]);
    assert.deepEqual(r.ok && r.games.map((g) => g.id), ['old']);
    const game = (n: number, at: number) => ({ url: `https://www.chess.com/game/live/${n}`, rules: 'chess', end_time: at / 1000, pgn: '1. e4 e5 1-0', white: { username: 'Marko' }, black: { username: 'Ana' } });
    const chesscom = async (url: string) => ({ ok: true, status: 200, text: async () => '', json: async () => (url.endsWith('archives') ? { archives: ['https://api.chess.com/a'] } : { games: [game(1, until - 1000), game(2, until), game(3, until + 1000)] }) });
    const c = await fetchOwnGames('chesscom', 'Marko', 1, chesscom, { until });
    assert.deepEqual(c.ok && c.games.map((g) => g.id), ['2']);
  });
  it('asks Lichess only for the games after `since`', async () => {
    const line = (id: string, createdAt: number) => JSON.stringify({ id, variant: 'standard', moves: 'e4 e5', createdAt, players: { white: { user: { name: 'Marko' } }, black: { user: { name: 'Ana' } } } });
    const known = 1798119000000;
    // Even if Lichess sent the known game again, it is not a new one.
    const { impl, asked } = fake({ 'https://lichess.org/api/games/user/Marko': { body: `${line('new', known + 60_000)}\n${line('known', known)}\n` } });
    const r = await fetchOwnGames('lichess', 'Marko', 100, impl, { since: known });
    assert.ok(r.ok);
    if (r.ok) assert.deepEqual(r.games.map((g) => g.id), ['new']);
    assert.ok(asked[0].includes(`&since=${known + 1}&`), asked[0]);
    // Without a moment, or with one from before Lichess, all of them are asked for.
    await fetchOwnGames('lichess', 'Marko', 100, impl);
    await fetchOwnGames('lichess', 'Marko', 100, impl, { since: 5 });
    assert.ok(!asked[1].includes('since') && !asked[2].includes('since'));
  });
  it('reads the Chess.com months only back to the first game that is not new', async () => {
    const month = (id: string, t: number) => ({ url: `https://www.chess.com/game/live/${id}`, rules: 'chess', end_time: t, pgn: '1. e4 e5 2. Nf3 *', white: { username: 'marko' }, black: { username: 'x' } });
    const base = 'https://api.chess.com/pub/player/marko/games/';
    const routes = {
      [`${base}archives`]: { body: { archives: ['2026/10', '2026/11', '2026/12'].map((m) => base + m) } },
      [`${base}2026/12`]: { body: { games: [month('4', 40), month('5', 50)] } },
      [`${base}2026/11`]: { body: { games: [month('2', 20), month('3', 30)] } },
      [`${base}2026/10`]: { body: { games: [month('1', 10)] } },
    };
    const ids = async (since: number) => {
      const { impl, asked } = fake(routes);
      const r = await fetchOwnGames('chesscom', 'Marko', 100, impl, { since });
      return { ids: r.ok ? r.games.map((g) => g.id) : null, months: asked.length - 1 };
    };
    assert.deepEqual(await ids(50_000), { ids: [], months: 1 }, 'nothing new: only the newest month is read');
    assert.deepEqual(await ids(40_000), { ids: ['5'], months: 1 });
    assert.deepEqual(await ids(20_000), { ids: ['5', '4', '3'], months: 2 }, 'new games over the end of a month');
    assert.deepEqual(await ids(0), { ids: ['5', '4', '3', '2', '1'], months: 3 });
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
    const first = await fetchOwnGames('lichess', 'Marko', 5, impl, { turns });
    assert.ok(!first.ok && first.status === 502);
    const second = await fetchOwnGames('lichess', 'Marko', 5, impl, { turns });
    assert.ok(!second.ok && second.status === 503);
    assert.equal(asked.length, 1, 'nothing was asked in the quiet minute');
    clock = 61_000;
    await fetchOwnGames('lichess', 'Marko', 5, impl, { turns });
    assert.equal(asked.length, 2);
  });
  it('says when the player does not exist', async () => {
    const { impl } = fake({});
    const r = await fetchOwnGames('chesscom', 'nobody', 5, impl);
    assert.ok(!r.ok && r.status === 404);
  });
});
