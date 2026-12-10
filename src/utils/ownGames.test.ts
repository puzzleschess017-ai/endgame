import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findMistakes, gamePositions, isUsername, parseChessComGames, parseLichessGames, scoreOf, verdictFromLines, type OwnGame, type Verdict } from './ownGames.ts';

const SCHOLAR = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
const game = (color: 'white' | 'black'): OwnGame => ({ id: 'g1', url: 'https://lichess.org/g1', site: 'lichess', color, opponent: 'x', moves: SCHOLAR, playedAt: 0 });
const v = (cp: number | null, best: string, mate: number | null = null): Verdict => ({ cp, mate, best });

describe('own games', () => {
  it('lists the positions before every move', () => {
    const p = gamePositions(SCHOLAR);
    assert.equal(p.length, 7);
    assert.deepEqual([p[0].uci, p[0].turn], ['e2e4', 'white']);
    assert.deepEqual([p[5].san, p[5].turn], ['Nf6', 'black']);
  });
  it('weighs mates above any material', () => {
    assert.ok(scoreOf({ cp: null, mate: 1 }) > scoreOf({ cp: 900, mate: null }));
    assert.ok(scoreOf({ cp: null, mate: -2 }) < scoreOf({ cp: -900, mate: null }));
  });
  it('finds the move that allowed mate, as a puzzle from the position before the opponent move', () => {
    const p = gamePositions(SCHOLAR);
    const verdicts = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-60, 'd8e7'), v(null, 'h5f7', 1)];
    const found = findMistakes(game('black'), p, verdicts, null);
    assert.equal(found.length, 1);
    assert.deepEqual(found[0].moves, ['f1c4', 'd8e7']);
    assert.equal(found[0].fen, p[4].fen);
    assert.equal(found[0].played, 'Nf6');
    assert.equal(found[0].loss, 1000);
  });
  it('leaves out small slips, the opponent\'s moves and positions already lost', () => {
    const p = gamePositions(SCHOLAR);
    const quiet = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-60, 'f8c5'), v(100, 'h5f7')];
    assert.equal(findMistakes(game('black'), p, quiet, null).length, 0);
    const lost = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-800, 'd8e7'), v(1200, 'h5f7')];
    assert.equal(findMistakes(game('black'), p, lost, null).length, 0);
    const asWhite = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-60, 'd8e7'), v(null, 'h5f7', 1)];
    assert.equal(findMistakes(game('white'), p, asWhite, null).length, 0);
  });
  it('reads Lichess and Chess.com games of the player, standard chess only', () => {
    const ndjson = [
      JSON.stringify({ id: 'abc', variant: 'standard', moves: 'e4 e5 Nf3', createdAt: 5, players: { white: { user: { name: 'Marko' } }, black: { user: { name: 'Ana' } } } }),
      JSON.stringify({ id: 'z', variant: 'chess960', moves: 'e4', players: { white: { user: { name: 'marko' } } } }),
      'not json',
    ].join('\n');
    const li = parseLichessGames(ndjson, 'marko');
    assert.equal(li.length, 1);
    assert.deepEqual([li[0].color, li[0].opponent, li[0].moves.length], ['white', 'Ana', 3]);
    const cc = parseChessComGames(
      { games: [{ url: 'https://www.chess.com/game/live/77', rules: 'chess', end_time: 2, pgn: '[Event "x"]\n\n1. e4 e5 2. Nf3 Nc6 *', white: { username: 'Ana' }, black: { username: 'MARKO' } }] },
      'marko',
    );
    assert.deepEqual([cc[0].id, cc[0].color, cc[0].moves.join(' ')], ['77', 'black', 'e4 e5 Nf3 Nc6']);
  });
  it('accepts only plain usernames', () => {
    assert.equal(isUsername('Magnus_C-1'), true);
    assert.equal(isUsername('a'), false);
    assert.equal(isUsername('../etc'), false);
  });
});

describe('moves as good as the best one', () => {
  it('counts lines close to the best as good, and all mates when the best is a mate', () => {
    const v1 = verdictFromLines([
      { cp: 120, mate: null, pv: ['d8e7'] },
      { cp: 100, mate: null, pv: ['g7g6'] },
      { cp: -300, mate: null, pv: ['a7a6'] },
    ]);
    assert.deepEqual([v1.best, v1.good], ['d8e7', ['g7g6']]);
    const v2 = verdictFromLines([
      { cp: null, mate: 2, pv: ['h5f7'] },
      { cp: null, mate: 3, pv: ['h5e5'] },
      { cp: 900, mate: null, pv: ['h5h7'] },
    ]);
    assert.deepEqual(v2.good, ['h5e5']);
  });
  it('a played move that was as good is no mistake, and the others are kept as answers', () => {
    const p = gamePositions(SCHOLAR);
    const good = (best: string, alts: string[]): Verdict => ({ cp: -60, mate: null, best, good: alts });
    const base = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4')];
    const found = findMistakes(game('black'), p, [...base, good('d8e7', ['g7g6']), v(null, 'h5f7', 1)], null);
    assert.deepEqual(found[0].alternatives, ['g7g6']);
    assert.equal(findMistakes(game('black'), p, [...base, good('d8e7', ['g8f6']), v(null, 'h5f7', 1)], null).length, 0);
  });
});

describe('moves that allow mate', () => {
  it('count even when the player was already worse', () => {
    const p = gamePositions(SCHOLAR);
    const verdicts = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-600, 'd8e7'), v(null, 'h5f7', 1)];
    assert.equal(findMistakes(game('black'), p, verdicts, null).length, 1);
  });
});
