import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseGamesStart } from './gamesStart.ts';
import { lineText, type OwnPuzzle } from './ownGames.ts';
import { OWN_SET_MAX, ownSession } from './ownTraining.ts';

const puzzle = (n: number, extra: Partial<OwnPuzzle> = {}): OwnPuzzle => ({
  puzzleId: `lichess-g${n}-35`,
  fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1',
  moves: ['g8f8', 'd1d8'],
  rating: 0,
  ratingDeviation: 0,
  popularity: 0,
  themes: [],
  numMoves: 1,
  gameId: `g${n}`,
  gameUrl: `https://lichess.org/g${n}`,
  site: 'lichess',
  opponent: 'Ana',
  playedAt: n,
  moveNumber: 18,
  played: 'Rd2',
  group: 'missed',
  kind: 'tactic',
  gain: 300,
  line: ['d1d8', 'f8e7', 'd8d7', 'e7e6'],
  ...extra,
});

describe('own games as a Woodpecker set', () => {
  it('is an ordinary set with these puzzles, in this order, ready to start', () => {
    const session = ownSession([puzzle(2), puzzle(1)], 5, 'id-1');
    assert.deepEqual([session.config.totalCycles, session.config.puzzleCount, session.status, session.currentCycle, session.own], [5, 2, 'training', 1, true]);
    assert.deepEqual(session.puzzles.map((p) => p.puzzleId), ['lichess-g2-35', 'lichess-g1-35']);
    assert.equal('gameUrl' in session.puzzles[0], false, 'only what the trainer needs is stored');
  });
  it('stays short enough to be repeated', () => {
    const many = Array.from({ length: 180 }, (_, i) => puzzle(i));
    const session = ownSession(many, 3, 'id-2');
    assert.equal(session.puzzles.length, OWN_SET_MAX);
    assert.equal(session.config.puzzleCount, OWN_SET_MAX);
  });
});

describe('the line after a puzzle', () => {
  it('is written as in a book, from the move of the game on', () => {
    assert.equal(lineText(puzzle(1, { line: ['d1d8', 'f8e7', 'd8d1'] })), '18. Rd8+ Ke7 19. Rd1');
    const black = puzzle(1, { fen: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', moves: ['g1f1', 'd8d1'], line: ['d8d1', 'f1e2', 'd1d2'], moveNumber: 30 });
    assert.match(lineText(black), /^30\.\.\. Rd1\+ 31\. Ke2 /);
  });
});

describe('the username typed on Home', () => {
  it('is read back only when it is one', () => {
    assert.deepEqual(parseGamesStart('{"site":"chesscom","user":"Marko_1"}'), { site: 'chesscom', user: 'Marko_1' });
    for (const raw of [null, '', 'x', '{}', '{"site":"fics","user":"Marko"}', '{"site":"lichess","user":"../a"}']) assert.equal(parseGamesStart(raw), null, String(raw));
  });
});
