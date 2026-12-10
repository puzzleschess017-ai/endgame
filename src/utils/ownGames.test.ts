import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { winChance, findMissed, gamePositions, isUsername, parseChessComGames, parseLichessGames, scoreOf, verdictFromLines, type OwnGame, type Verdict } from './ownGames.ts';

const SCHOLAR = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
const MISSED = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Nc3'];
const game = (color: 'white' | 'black', moves = SCHOLAR): OwnGame => ({ id: 'g1', url: 'https://lichess.org/g1', site: 'lichess', color, opponent: 'x', moves, playedAt: 0 });
const v = (cp: number | null, best: string, mate: number | null = null): Verdict => ({ cp, mate, best });
const mate1: Verdict = { cp: null, mate: 1, best: 'h5f7', pv: ['h5f7'] };
const tactic = (cp: number, second: number): Verdict => ({ cp, mate: null, best: 'h5f7', pv: ['h5f7'], second });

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
  it('finds a missed mate, as a puzzle from the position before the opponent move', () => {
    const p = gamePositions(MISSED);
    const verdicts = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-60, 'd8e7'), mate1];
    const found = findMissed(game('white', MISSED), p, verdicts, v(-500, 'a7a6'));
    assert.equal(found.length, 1);
    assert.deepEqual([found[0].kind, found[0].mateIn, found[0].played], ['mate', 1, 'Nc3']);
    assert.deepEqual(found[0].moves, ['g8f6', 'h5f7']);
    assert.equal(found[0].fen, p[5].fen);
  });
  it('finds a missed tactic: a chance the opponent gave, one clear winning move', () => {
    const p = gamePositions(MISSED);
    const verdicts = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-20, 'd8e7'), tactic(400, 100)];
    const found = findMissed(game('white', MISSED), p, verdicts, v(-50, 'a7a6'));
    assert.equal(found.length, 1);
    assert.deepEqual([found[0].kind, found[0].gain, found[0].moves], ['tactic', 400, ['g8f6', 'h5f7']]);
  });
  it('leaves out slips when far ahead, several good moves, small losses and defending a lost position', () => {
    const p = gamePositions(MISSED);
    const run = (prev: number, now: Verdict, after: number) =>
      findMissed(game('white', MISSED), p, [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(prev, 'd8e7'), now], v(after, 'a7a6')).length;
    assert.equal(run(-20, tactic(400, 100), -50), 1);
    assert.equal(run(-250, tactic(400, 100), -50), 1, 'a chance that was there before counts too (a missed capture)');
    assert.equal(run(-900, tactic(1200, 100), -900), 0, 'still far ahead after the move played');
    assert.equal(run(-20, tactic(400, 350), -50), 0, 'another move as good');
    assert.equal(run(-20, tactic(400, 100), -300), 0, 'the move played was nearly as good');
    assert.equal(run(500, tactic(-300, -600), 600), 0, 'a lost position');
  });
  it('weighs two pawns more in a level position than a rook up', () => {
    assert.ok(winChance(200) - winChance(0) > winChance(1100) - winChance(900));
    assert.equal(winChance(0), 0.5);
  });
  it('needs the whole mating line, and ignores the opponent\'s moves', () => {
    const p = gamePositions(MISSED);
    const base = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-60, 'd8e7')];
    const short: Verdict = { cp: null, mate: 2, best: 'h5f7', pv: ['h5f7'] };
    assert.equal(findMissed(game('white', MISSED), p, [...base, short], v(-500, 'a7a6')).length, 0);
    assert.equal(findMissed(game('black', MISSED), p, [...base, mate1], v(-500, 'a7a6')).length, 0);
    assert.equal(findMissed(game('white', SCHOLAR), gamePositions(SCHOLAR), [...base, mate1], null).length, 0, 'the mate was played');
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
  it('keeps the runner-up score and the best line', () => {
    const v1 = verdictFromLines([
      { cp: 320, mate: null, pv: ['d8e7', 'a2a3'] },
      { cp: 90, mate: null, pv: ['g7g6'] },
    ]);
    assert.deepEqual([v1.second, v1.pv], [90, ['d8e7', 'a2a3']]);
  });
});

