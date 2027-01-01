import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readGameLink } from '../src/utils/gameLink.ts';
import { createTurns } from './ownGames.ts';
import { fetchLinkedGame, parseGameLinkQuery, timeOfUuid } from './gameLink.ts';

const BASE = 'https://api.chess.com/pub/player/marko/games';
function fake(routes: Record<string, { status?: number; body: unknown }>) {
  const asked: string[] = [];
  const impl = async (url: string) => {
    asked.push(url);
    const hit = routes[url.split('?')[0]];
    const status = hit ? hit.status ?? 200 : 404;
    const body = hit?.body ?? '';
    return { ok: status < 400, status, text: async () => String(body), json: async () => body };
  };
  return { impl, asked };
}
const game = (n: number, rules = 'chess') => ({ url: `https://www.chess.com/game/live/${n}`, rules, pgn: `1. e4 e5 {${n}} *`, white: { username: 'Marko' }, black: { username: 'Ana' } });
/** Ten months, each with two live games: 10100 and 10150, 10200 and 10250, ... */
const months = Array.from({ length: 10 }, (_, i) => `${BASE}/2026/${String(i + 1).padStart(2, '0')}`);
const routes = { [`${BASE}/archives`]: { body: { archives: months } }, ...Object.fromEntries(months.map((m, i) => [m, { body: { games: [game(10100 + i * 100), game(10150 + i * 100)] } }])) };
const open = (address: string, r: Parameters<typeof fake>[0], user = 'Marko') => {
  const f = fake(r);
  return fetchLinkedGame(readGameLink(address)!, user, f.impl, createTurns()).then((result) => ({ result, asked: f.asked }));
};

describe('a game from its link', () => {
  it('checks the query', () => {
    assert.equal(parseGameLinkQuery({ link: 'https://example.com/1' }).ok, false);
    assert.equal(parseGameLinkQuery({ link: 'https://www.chess.com/game/live/10100' }).ok, false, 'Chess.com needs a player');
    assert.equal(parseGameLinkQuery({ link: 'https://www.chess.com/game/live/10100', user: 'a/b' }).ok, false);
    assert.ok(parseGameLinkQuery({ link: 'https://lichess.org/q7ZvsdUF' }).ok);
  });
  it('a game just played is in the newest month', async () => {
    const { result, asked } = await open('https://www.chess.com/game/live/11050', routes);
    assert.ok(result.ok && result.pgn.includes('11050') && result.black === 'Ana');
    assert.equal(asked.length, 2);
  });
  it('any other is found in a few months, and one that is not his is not', async () => {
    for (let i = 0; i < 10; i++) {
      const { result, asked } = await open(`https://www.chess.com/game/live/${10100 + i * 100}`, routes);
      assert.ok(result.ok, String(i));
      assert.ok(asked.length <= 6, `${asked.length}`);
    }
    for (const n of [10001, 10120, 10170, 99999]) assert.equal((await open(`https://www.chess.com/game/live/${n}`, routes)).result.ok, false);
  });
  it('is found also when the numbers come from two rows at once', async () => {
    // Every month has games of a fast row and of one four months behind it, as Chess.com has had them since 2025.
    const two = Object.fromEntries(months.map((m, i) => [m, { body: { games: [game(10500 + i * 100), game(10101 + i * 100), ...(i % 3 === 0 ? [game(10570 + i * 100)] : [])] } }]));
    for (let i = 0; i < 10; i++) {
      for (const n of [10500 + i * 100, 10101 + i * 100]) assert.ok((await open(`https://www.chess.com/game/live/${n}`, { ...routes, ...two })).result.ok, String(n));
    }
  });
  it('months of daily games only do not lead the wrong way', async () => {
    const daily = { games: [{ ...game(1), url: 'https://www.chess.com/game/daily/86998824' }] };
    for (let i = 0; i < 10; i++) {
      const only = Object.fromEntries(months.map((m, k) => [m, { body: k === i ? { games: [game(10100 + i * 100)] } : k % 2 ? daily : { games: [game(10150 + k * 100)] } }]));
      assert.ok((await open(`https://www.chess.com/game/live/${10100 + i * 100}`, { ...routes, ...only })).result.ok, String(i));
    }
  });
  it('a UUID says its month', async () => {
    const id = '43735ca7-eda0-11f1-85e4-2495a101000f';
    assert.equal(new Date(timeOfUuid(id)!).toISOString().slice(0, 10), '2026-12-01');
    assert.equal(timeOfUuid('43735ca7-eda0-41f1-85e4-2495a101000f'), null);
    const list = ['2026/10', '2026/11', '2026/12'].map((m) => `${BASE}/${m}`);
    const { result, asked } = await open(`https://www.chess.com/game/live/${id}`, { [`${BASE}/archives`]: { body: { archives: list } }, [list[2]]: { body: { games: [{ ...game(5), pgn: `[Link "https://www.chess.com/game/live/${id}"]\n\n1. e4 *` }] } } });
    assert.ok(result.ok);
    assert.equal(asked.length, 2);
  });
  it('says what went wrong', async () => {
    const status = async (address: string, r: Parameters<typeof fake>[0]) => {
      const { result } = await open(address, r);
      return result.ok ? 200 : result.status;
    };
    assert.equal(await status('https://www.chess.com/game/live/10100', {}), 404);
    assert.equal(await status('https://www.chess.com/game/live/11050', { ...routes, [months[9]]: { body: { games: [game(11050, 'chess960')] } } }), 422);
    assert.equal(await status('https://www.chess.com/game/live/11050', { [`${BASE}/archives`]: { status: 429, body: '' } }), 503);
    assert.equal(await status('https://lichess.org/q7ZvsdUF', { 'https://lichess.org/game/export/q7ZvsdUF': { body: '[Variant "Atomic"]\n\n1. e4 *' } }), 422);
    assert.equal(await status('https://lichess.org/q7ZvsdUF', { 'https://lichess.org/game/export/q7ZvsdUF': { status: 500, body: '' } }), 502);
  });
});
