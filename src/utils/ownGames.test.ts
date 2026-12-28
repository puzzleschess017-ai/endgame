import assert from 'node:assert/strict';
import { describe, it, test } from 'node:test';
import {
  addGame,
  blundersIn,
  EMPTY_STORE,
  expectedChances,
  findMissed,
  gamePositions,
  hasOldGames,
  isSearched,
  GAMES_KEPT,
  isUsername,
  mergeOwnGames,
  newestGame,
  nextPart,
  parseChessComGames,
  parseLichessGames,
  parseOwnGames,
  PER_GAME,
  pgnMoves,
  searchOpensAt,
  PUZZLES_KEPT,
  reportTrend,
  scoreOf,
  storedOwnGames,
  verdictFromLines,
  weeklyReport,
  weekStart,
  winChance,
  withPlayer,
  type OwnGame,
  type OwnGamesStore,
  type OwnPuzzle,
  type Verdict,
  chances,
  onlySite,
  removePlayer,
  RULES,
  shownSite,
  withChecks,
  withoutOldGames,
} from './ownGames.ts';
import { TRAINING_TEXTS } from './pageText.ts';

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
    const found = findMissed(game('white', MISSED), p, verdicts, v(50, 'a7a6'));
    assert.equal(found.length, 1);
    assert.deepEqual([found[0].kind, found[0].gain, found[0].moves], ['tactic', 400, ['g8f6', 'h5f7']]);
  });
  it('every blunder from a game that was still open is a puzzle; small slips and lost positions are not', () => {
    const p = gamePositions(MISSED);
    const run = (now: Verdict, after: number) =>
      findMissed(game('white', MISSED), p, [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-20, 'd8e7'), now], v(after, 'a7a6'));
    assert.equal(run(tactic(400, 100), 50).length, 1, 'a win thrown away');
    const level = run(tactic(20, -30), 400);
    assert.equal(level.length, 1, 'a piece given away in a level position');
    assert.deepEqual([level[0].gain, level[0].left], [20, -400]);
    assert.equal(run(tactic(400, 100), -300).length, 0, 'the move played was nearly as good');
    assert.equal(run(tactic(1200, 100), -900).length, 0, 'still far ahead after the move played');
    assert.equal(run(tactic(-300, -600), 900).length, 0, 'a lost position');
    assert.equal(run(tactic(60, 0), 40).length, 0, 'an inaccuracy');
    assert.equal(run(tactic(200, 0), 0).length, 0, 'a mistake that did not turn the game round');
  });
  it('other good moves are right answers too, and with only good moves there is nothing to find', () => {
    const p = gamePositions(MISSED);
    const run = (moves: Array<[string, number]>) =>
      findMissed(
        game('white', MISSED),
        p,
        [undefined, undefined, undefined, undefined, undefined, undefined, { ...tactic(moves[0][1], moves[1][1]), moves: moves.map(([uci, score]) => ({ uci, score })) }],
        v(400, 'a7a6'),
      );
    const some = run([['h5f7', 60], ['d2d3', 40], ['g1f3', 0], ['a2a3', -250], ['h2h4', -300]]);
    assert.deepEqual(some[0].alternatives, ['d2d3', 'g1f3']);
    assert.equal(run([['h5f7', 60], ['d2d3', 40], ['g1f3', 30], ['a2a3', 20], ['h2h4', 10]]).length, 0);
    const store = addGame(withPlayer(EMPTY_STORE, 'lichess', 'marko'), game('white', MISSED), some);
    assert.deepEqual(parseOwnGames(JSON.parse(JSON.stringify(storedOwnGames(store))))?.puzzles[0].alternatives, ['d2d3', 'g1f3'], 'and they are kept');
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
    assert.equal(findMissed(game('black', MISSED), p, [...base.slice(0, 5), undefined, mate1], v(-500, 'a7a6')).length, 0);
    assert.equal(findMissed(game('white', SCHOLAR), gamePositions(SCHOLAR), [...base, mate1], null).length, 0, 'the mate was played');
  });
  it('a mate in 2 that two first moves give asks for one of them, a mate in 1 is a mate', () => {
    const p = gamePositions(MISSED);
    const base = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-60, 'd8e7')];
    const run = (now: Verdict) => findMissed(game('white', MISSED), p, [...base, now], v(-50, 'a7a6'));
    const two: Verdict = { cp: null, mate: 2, best: 'h5f7', pv: ['h5f7', 'e8f7', 'c4f7'], second: 9980 };
    const either = run({ ...two, moves: [{ uci: 'h5f7', score: 9980 }, { uci: 'h5e5', score: 9980 }, { uci: 'a2a3', score: 50 }] });
    assert.deepEqual([either[0].kind, either[0].moves, either[0].alternatives], ['tactic', ['g8f6', 'h5f7'], ['h5e5']]);
    assert.equal(run({ ...mate1, second: 9990 }).length, 1);
  });
  it('the page says how many puzzles one game gives at most', () => {
    const said = TRAINING_TEXTS['/games'].sections!.flatMap((section) => section.bullets ?? []).join(' ');
    assert.ok(said.includes(`at most ${PER_GAME} puzzles`), said);
  });
  it('a mate too long for a puzzle counts as a winning move, and its line is kept to show why', () => {
    const p = gamePositions(MISSED);
    const base = [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-60, 'd8e7')];
    const long: Verdict = { cp: null, mate: 5, best: 'c4f7', pv: ['c4f7', 'e8e7', 'h5e5'], second: 50 };
    const found = findMissed(game('white', MISSED), p, [...base, long], v(-50, 'a7a6'));
    assert.deepEqual([found[0].kind, found[0].gain, found[0].moves, found[0].line], ['tactic', 1000, ['g8f6', 'c4f7'], ['c4f7', 'e8e7', 'h5e5']]);
    assert.deepEqual([found[0].moveNumber, found[0].opponent, found[0].playedAt], [4, 'x', 0]);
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
  it('reads only as many Chess.com games as are needed, the newest first', () => {
    const month = [1, 3, 2].map((t) => ({ url: `https://www.chess.com/game/live/${t}`, end_time: t, pgn: '1. e4 e5 *', white: { username: 'marko' }, black: { username: 'x' } }));
    assert.deepEqual(parseChessComGames({ games: month }, 'marko', 2).map((g) => g.id), ['3', '2']);
  });
  it('reads the moves of a Chess.com game as text, up to the result', () => {
    const pgn = '[Event "Live Chess"]\n[Site "Chess.com"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:02:59.9]} 1... e5 {[%clk 0:02:58]} 2. Qh5 {[%clk 0:02:57]} 2... Nc6 3. Bc4 Nf6?? 4. Qxf7# {[%clk 0:02:50]} 1-0\n';
    assert.deepEqual(pgnMoves(pgn), SCHOLAR);
    assert.deepEqual(pgnMoves('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. O-O $1 bxa1=Q+ 1/2-1/2'), ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'O-O', 'bxa1=Q+']);
    assert.deepEqual(pgnMoves('*'), []);
  });
  it('accepts only plain usernames', () => {
    assert.equal(isUsername('Magnus_C-1'), true);
    assert.equal(isUsername('a'), false);
    assert.equal(isUsername('../etc'), false);
  });
});

describe('what rules 4 found', () => {
  it('is gone through again without the engine: only the biggest stay, at most two of a game', () => {
    const found = (ply: number, right: string, gain: number, left: number, more: object = {}) => ({ id: `lichess-g1-${ply}`, fen: gamePositions(MISSED)[5].fen, moves: `g8f6 ${right}`, played: 'Nc3', gain, left, at: 50, vs: 'x', ok: 4, ...more });
    const kept = parseOwnGames({
      players: { lichess: { user: 'marko', checkedAt: 60, chosenAt: 5 } },
      games: { 'lichess-g1': [50, 5, 4] },
      puzzles: [found(10, 'h5f7', 300, 100), found(20, 'h5e5', 500, -500), found(30, 'a2a3', 0, -300), found(40, 'b2b3', 100, -400), found(50, 'h2h3', 200, 0, { done: 1 })],
    })!;
    assert.deepEqual(chances(kept).map((p) => [p.puzzleId, Boolean(p.solved)]), [['lichess-g1-50', true], ['lichess-g1-40', false], ['lichess-g1-20', false]]);
    assert.equal(isSearched(kept, 'lichess', 'g1'), false, 'the game is searched again, for the number of blunders');
    assert.equal(blundersIn(kept), null);
    assert.deepEqual(parseOwnGames(JSON.parse(JSON.stringify(storedOwnGames(kept)))), kept);
  });
});

describe('games searched by older rules', () => {
  const old: OwnGamesStore = { ...withPlayer(EMPTY_STORE, 'lichess', 'marko', 5), games: { 'lichess-g1': { at: 50, missed: 0 }, 'lichess-g2': { at: 40, missed: 0 } }, freeSearchAt: 1_000 };
  it('are searched again, also by a free account that used its search of the week', () => {
    assert.equal(isSearched(old, 'lichess', 'g1'), false);
    assert.equal(newestGame(old, 'lichess'), 0);
    assert.equal(searchOpensAt(old, 7, 2_000), 0);
    const now = addGame(old, game('white', MISSED), []);
    assert.equal(isSearched(now, 'lichess', 'g1'), true);
    assert.equal(hasOldGames(now, 'lichess'), true, 'the other one is still to come');
    const done = withoutOldGames(now, 'lichess');
    const twice = addGame(addGame(old, game('white', MISSED), [], 3), { ...game('white', MISSED), id: 'g2' }, [], 4);
    assert.deepEqual(blundersIn(parseOwnGames(JSON.parse(JSON.stringify(storedOwnGames(twice))))!), { blunders: 7, games: 2 });
    assert.equal(hasOldGames(done), false);
    assert.equal(newestGame(done, 'lichess'), 40);
    assert.ok(searchOpensAt(done, 7, 2_000) > 0);
    assert.deepEqual(parseOwnGames(JSON.parse(JSON.stringify(storedOwnGames(done))))?.games, done.games);
  });
  it('the copy of the account, searched by older rules, does not take the new result back', () => {
    const now = withoutOldGames(addGame(old, game('white', MISSED), []), 'lichess');
    assert.equal(hasOldGames(mergeOwnGames(now, old)), false);
    assert.equal(hasOldGames(mergeOwnGames(old, now)), false);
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


const DAY = 86_400_000;
const puzzle = (n: number, extra: Partial<OwnPuzzle> = {}): OwnPuzzle => ({
  puzzleId: `lichess-game${n}-34`,
  fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1',
  moves: ['g8f8', 'd1d8'],
  rating: 0,
  ratingDeviation: 0,
  popularity: 0,
  themes: [],
  numMoves: 1,
  gameId: `game${n}`,
  gameUrl: `https://lichess.org/game${n}`,
  site: 'lichess',
  opponent: 'Ana',
  playedAt: n * DAY,
  moveNumber: 18,
  played: 'Rd2',
  kind: 'tactic',
  gain: 300,
  line: ['d1d8'],
  ...extra,
});
const played = (n: number): OwnGame => ({ id: `game${n}`, url: `https://lichess.org/game${n}`, site: 'lichess', color: 'white', opponent: 'Ana', moves: [], playedAt: n * DAY });
const storeOf = (...puzzles: OwnPuzzle[]): OwnGamesStore =>
  puzzles.reduce((s, p) => addGame(s, played(Number(p.gameId.slice(4))), [p]), withPlayer(EMPTY_STORE, 'lichess', 'Marko'));

describe('the store of own games', () => {
  it('is written down short and read back the same', () => {
    const mate = puzzle(3, { kind: 'mate', mateIn: 1, gain: 1000, themes: ['mate', 'mateIn1'], solved: true });
    const daily = puzzle(2, { puzzleId: 'chesscom-77-35', gameId: '77', site: 'chesscom', gameUrl: 'https://www.chess.com/game/daily/77', line: ['d1d8', 'f8e7', 'd8d7'] });
    let store = storeOf(mate, puzzle(1));
    store = addGame(withPlayer(store, 'chesscom', 'marko_c'), { ...played(2), id: '77', site: 'chesscom' }, [daily]);
    store = { ...store, freeSearchAt: 1_766_000_000_000 };
    const back = parseOwnGames(JSON.parse(JSON.stringify(storedOwnGames(store))));
    assert.deepEqual(back, store);
    assert.deepEqual(back?.puzzles.map((p) => p.gameUrl), ['https://lichess.org/game3', 'https://www.chess.com/game/daily/77', 'https://lichess.org/game1']);
  });
  it('drops what is not a puzzle, and nothing without a player is a store', () => {
    assert.equal(parseOwnGames(null), null);
    assert.equal(parseOwnGames({ players: {}, puzzles: [] }), null);
    assert.equal(parseOwnGames({ players: { lichess: { user: '../x' } } }), null);
    const store = parseOwnGames({ players: { lichess: { user: 'Marko' } }, games: { 'lichess-a': 'x', bad: [1, 2] }, puzzles: [null, 5, { id: 'x' }, { id: 'lichess-a-3', fen: 'f', moves: 'e2e4', played: 'e4' }], free: ['old'], freeSearchAt: 'x' });
    assert.deepEqual(store, { players: { lichess: { user: 'Marko', checkedAt: 0 } }, games: {}, puzzles: [], freeSearchAt: 0 });
  });
  it('fits on the account (200 kB for each kind of result), even when full', () => {
    const long = 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2QK2R w KQkq - 10 128';
    let store = withPlayer(EMPTY_STORE, 'chesscom', 'a_very_long_player_name_of_30c');
    for (let i = 0; i < 420; i++) {
      const id = String(123456789000 + i);
      const p = puzzle(i, { puzzleId: `chesscom-${id}-120`, gameId: id, site: 'chesscom', gameUrl: `https://www.chess.com/game/daily/${id}`, fen: long, opponent: 'another_long_player_name_of_30', line: ['d1d8', 'f8e7', 'd8d7', 'e7e6', 'd7d6'], played: 'Nbd7xe5+' });
      store = addGame(store, { ...played(i), id, site: 'chesscom', playedAt: 1_700_000_000_000 + i }, [{ ...p, playedAt: 1_700_000_000_000 + i }]);
    }
    assert.equal(store.puzzles.length, PUZZLES_KEPT);
    assert.equal(Object.keys(store.games).length, GAMES_KEPT);
    assert.equal(store.puzzles[0].gameId, '123456789419', 'the newest stay');
    assert.ok(JSON.stringify(storedOwnGames(store)).length < 150_000);
  });
  it('another name on the same site starts afresh there; the other site stays', () => {
    let store = storeOf(puzzle(1));
    store = withPlayer(store, 'chesscom', 'marko_c');
    assert.equal(withPlayer(store, 'lichess', 'MARKO'), store, 'the same player');
    const other = withPlayer(store, 'lichess', 'Ana');
    assert.deepEqual([other.puzzles.length, Object.keys(other.games).length, other.players.chesscom?.user], [0, 0, 'marko_c']);
  });
  it('a free account searches once in seven days: open again on the same day of the next week', () => {
    const friday = new Date(2026, 11, 25, 18, 30).getTime();
    const store = { ...storeOf(puzzle(1)), freeSearchAt: friday };
    const next = new Date(2027, 0, 1).getTime();
    assert.equal(searchOpensAt(store, 7, friday), next);
    assert.equal(searchOpensAt(store, 7, next - 1), next);
    assert.equal(searchOpensAt(store, 7, next), 0, 'from midnight on, not from half past six');
    assert.equal(searchOpensAt(store, 0, friday), 0, 'Premium: any day');
    assert.equal(searchOpensAt(storeOf(puzzle(1)), 7, friday), 0, 'what was found as a guest does not count');
    assert.equal(searchOpensAt(null, 7, friday), 0);
    assert.equal(searchOpensAt({ ...store, freeSearchAt: friday + 40 * DAY }, 7, friday), 0, 'written by a clock that was wrong');
  });
  it('another name does not open the next search sooner', () => {
    const store = { ...storeOf(puzzle(1)), freeSearchAt: 5 * DAY };
    assert.equal(withPlayer(store, 'lichess', 'Ana').freeSearchAt, 5 * DAY);
    assert.equal(addGame(store, played(2), []).freeSearchAt, 5 * DAY);
  });
  it('two copies put together: every game and puzzle, solved in either; twice changes nothing', () => {
    const a = { ...storeOf(puzzle(1, { solved: true }), puzzle(2)), freeSearchAt: 3 * DAY };
    const b = { ...storeOf(puzzle(1), puzzle(3)), freeSearchAt: 2 * DAY };
    const both = mergeOwnGames(storedOwnGames(a), storedOwnGames(b));
    assert.deepEqual(both.puzzles.map((p) => [p.gameId, Boolean(p.solved)]), [['game3', false], ['game2', false], ['game1', true]]);
    assert.equal(Object.keys(both.games).length, 3);
    assert.deepEqual(mergeOwnGames(storedOwnGames(b), storedOwnGames(a)), both, 'whichever comes first');
    assert.deepEqual(mergeOwnGames(storedOwnGames(both), storedOwnGames(both)), both);
    assert.deepEqual(mergeOwnGames(storedOwnGames(both), null), both);
    assert.equal(both.freeSearchAt, 3 * DAY, 'the last search of either counts');
  });
  it('two copies of different players: the one looked at last stays', () => {
    const at = (user: string, checkedAt: number, n: number) => ({ ...addGame(withPlayer(EMPTY_STORE, 'lichess', user), played(n), [puzzle(n)]), players: { lichess: { user, checkedAt } } });
    const merged = mergeOwnGames(storedOwnGames(at('Marko', 5, 1)), storedOwnGames(at('Ana', 9, 2)));
    assert.deepEqual([merged.players.lichess?.user, merged.puzzles.map((p) => p.gameId)], ['Ana', ['game2']]);
  });
  it('knows the newest game searched on each site', () => {
    const store = storeOf(puzzle(4), puzzle(2));
    assert.equal(newestGame(store, 'lichess'), 4 * DAY);
    assert.equal(newestGame(store, 'chesscom'), 0);
  });
});

describe('the weekly report', () => {
  const now = new Date(2026, 11, 23, 21, 0).getTime(); // a Wednesday
  const at = (daysAgo: number) => new Date(2026, 11, 23 - daysAgo, 12, 0).getTime();
  const store = (...games: Array<[number, number]>): OwnGamesStore => ({ ...EMPTY_STORE, games: Object.fromEntries(games.map(([days, missed], i) => [`lichess-g${i}`, { at: at(days), missed }])) });
  it('weeks start on Monday', () => {
    assert.equal(weekStart(now), new Date(2026, 11, 21).getTime());
    assert.equal(weekStart(new Date(2026, 11, 20, 23, 59).getTime()), new Date(2026, 11, 14).getTime(), 'Sunday is the end of the week');
  });
  it('counts games and missed chances week by week, up to now', () => {
    const weeks = weeklyReport(store([0, 1], [1, 0], [2, 3], [3, 2], [400, 9]), now, 4);
    assert.deepEqual(weeks.map((w) => [w.games, w.missed]), [[0, 0], [0, 0], [1, 2], [3, 4]]);
    assert.equal(weeks[3].start, weekStart(now));
  });
  it('compares chances missed per game, and says nothing on too few games', () => {
    const trend = (...games: Array<[number, number]>) => reportTrend(weeklyReport(store(...games), now));
    assert.equal(trend([0, 1], [0, 0], [1, 0], [7, 1], [7, 1], [8, 0]), -50);
    assert.equal(trend([0, 1], [0, 0], [7, 1], [7, 1], [8, 0]), null);
    assert.equal(trend([0, 1], [0, 0], [1, 0], [7, 0], [7, 0], [8, 0]), null, 'nothing missed before: no percentage');
  });
  it('guesses what more games would hold', () => {
    assert.equal(expectedChances(store([0, 1], [0, 1], [1, 0], [2, 1], [3, 0]), 100), 30);
    assert.equal(expectedChances(store([0, 1]), 100), null);
    assert.equal(expectedChances(store([0, 0], [0, 0], [1, 0], [2, 0], [3, 0]), 100), null);
    // The same player missed 12 chances in ten games and 63 in a hundred: a bad day must not promise 120.
    const badDay = Array.from({ length: 10 }, (_, i): [number, number] => [i % 5, i < 2 ? 2 : 1]);
    assert.equal(expectedChances(store(...badDay), 100), 50);
  });
});

describe('fair puzzles only', () => {
  const base = { rating: 0, ratingDeviation: 0, popularity: 0, themes: [], numMoves: 1, gameId: 'g', gameUrl: 'https://lichess.org/g', site: 'lichess' as const, opponent: 'Ana', playedAt: 5, kind: 'tactic' as const, gain: 400, line: [], played: 'a3' };
  const puzzle = (ply: number, extra: Partial<OwnPuzzle> = {}): OwnPuzzle => ({ ...base, puzzleId: `lichess-g-${ply}`, moveNumber: Math.floor(ply / 2) + 1, fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 20', moves: ['a1a8', 'e8e7'], ...extra });
  const store = (...puzzles: OwnPuzzle[]): OwnGamesStore => ({ ...EMPTY_STORE, players: { lichess: { user: 'ana', checkedAt: 1 } }, games: { 'lichess-g': { at: 5, missed: puzzles.length } }, puzzles });

  it('the same position twice in one game is one chance, the first', () => {
    const twice = parseOwnGames(storedOwnGames(store(puzzle(54, { fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 4 22' }), puzzle(50))))!;
    assert.deepEqual(chances(twice).map((p) => p.puzzleId), ['lichess-g-50']);
    assert.equal(chances(parseOwnGames(storedOwnGames(store(puzzle(54, { moves: ['a1a8', 'e8d7'] }), puzzle(50))))!).length, 2, 'another right move');
  });
  it('a puzzle that turned out unfair is gone everywhere, and the copy of the account does not bring it back', () => {
    const old = store(puzzle(50), puzzle(30, { moves: ['h1h8', 'e8d7'] }));
    const now = withChecks(old, new Map([['lichess-g-50', { stays: false }], ['lichess-g-30', { stays: true, gain: 500, left: -20 }]]));
    assert.deepEqual(chances(now).map((p) => [p.puzzleId, p.checked]), [['lichess-g-30', RULES]]);
    for (const merged of [mergeOwnGames(storedOwnGames(now), storedOwnGames(old)), mergeOwnGames(storedOwnGames(old), storedOwnGames(now))]) {
      assert.deepEqual(chances(merged).map((p) => [p.puzzleId, p.checked]), [['lichess-g-30', RULES]]);
      assert.equal(weeklyReport(merged, 5).at(-1)!.missed, 1);
    }
  });
});

describe('one player at a time', () => {
  const p = (site: 'lichess' | 'chesscom'): OwnPuzzle => ({ puzzleId: `${site}-g-51`, fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 20', moves: ['a1a8', 'e8e7'], rating: 0, ratingDeviation: 0, popularity: 0, themes: [], numMoves: 1, gameId: 'g', gameUrl: 'https://lichess.org/g', site, opponent: 'Bob', playedAt: 5, moveNumber: 26, played: 'a3', kind: 'tactic', gain: 400, line: ['e8e7'], checked: RULES });
  const both: OwnGamesStore = { ...EMPTY_STORE, freeSearchAt: 50, players: { lichess: { user: 'ana', checkedAt: 100 }, chesscom: { user: 'hikaru', checkedAt: 200 } }, games: { 'lichess-g': { at: 5, missed: 1 }, 'chesscom-g': { at: 5, missed: 1 } }, puzzles: [p('lichess'), p('chesscom')] };
  const copy = (s: OwnGamesStore) => storedOwnGames(s);

  it('the games of one site stand alone', () => {
    const one = onlySite(both, 'lichess');
    assert.deepEqual([Object.keys(one.games), one.puzzles.map((x) => x.site), Object.keys(one.players)], [['lichess-g'], ['lichess'], ['lichess']]);
  });
  it('a removed player is gone on every device, and the free search stays used', () => {
    const now = removePlayer(both, 'chesscom', 300);
    for (const merged of [mergeOwnGames(copy(now), copy(both)), mergeOwnGames(copy(both), copy(now))]) {
      assert.deepEqual([Object.keys(merged.players), Object.keys(merged.games), merged.puzzles.length, merged.freeSearchAt], [['lichess'], ['lichess-g'], 1, 50]);
    }
  });
  it('the only player removed: the copy of the account does not bring it back', () => {
    const alone = onlySite(both, 'chesscom');
    const now = parseOwnGames(copy(removePlayer(alone, 'chesscom', 300)))!;
    assert.deepEqual(now.players, {});
    assert.deepEqual(Object.keys(mergeOwnGames(copy(now), copy(alone)).games), []);
  });
  it('the same or another player can be searched again afterwards, and stays', () => {
    const removed = removePlayer(both, 'chesscom', 300);
    const again = { ...withPlayer(removed, 'chesscom', 'magnus'), games: { 'chesscom-h': { at: 6, missed: 0 } } };
    const merged = mergeOwnGames(copy(again), copy(both));
    assert.deepEqual([merged.players.chesscom?.user, Object.keys(merged.games).sort()], ['magnus', ['chesscom-h', 'lichess-g']]);
  });
  it('shows the player there is', () => {
    assert.equal(shownSite(both), 'lichess');
    assert.equal(shownSite(onlySite(both, 'chesscom')), 'chesscom');
    assert.equal(shownSite(null), 'lichess');
  });
});

test('Lichess is asked for a few games first, Chess.com for all at once', () => {
  /** The sizes asked for, when each part comes with `missing` games fewer (aborted ones), from a player with `has` games. */
  const parts = (site: 'lichess' | 'chesscom', wanted: number, missing = 0, has = Infinity) => {
    const asked: number[] = [];
    let got = 0;
    for (let last = -1; ; ) {
      const size = nextPart(site, wanted, got, last);
      if (size === 0) return { asked, got };
      asked.push(size);
      last = Math.max(0, Math.min(size, has - got) - missing);
      got += last;
    }
  };
  assert.deepEqual(parts('lichess', 100), { asked: [10, 30, 30, 30], got: 100 });
  assert.deepEqual(parts('lichess', 50).asked, [10, 30, 10]);
  assert.deepEqual(parts('lichess', 10).asked, [10]);
  assert.deepEqual(parts('chesscom', 100).asked, [100]);
  assert.deepEqual(parts('lichess', 100, 1).asked, [10, 30, 30, 30, 4, 1], 'games without a move are made up for');
  assert.equal(parts('lichess', 100, 0, 35).got, 35, 'a player with fewer games');
});

describe('a new name on an account that had another one', () => {
  const old: OwnGamesStore = { ...EMPTY_STORE, players: { lichess: { user: 'ana', checkedAt: 9_000 } }, games: { 'lichess-old': { at: 5, missed: 2 } } };
  const add = (s: OwnGamesStore, id: string): OwnGamesStore => ({ ...s, games: { ...s.games, [`lichess-${id}`]: { at: 6, missed: 1 } } });

  it('what is found for the new name survives every sync during the search', () => {
    // The account is read and written again and again while the search is on; it still has the old player at first.
    let account = storedOwnGames(old);
    let here = withPlayer(old, 'lichess', 'staff', 10_000);
    for (const id of ['a', 'b', 'c', 'd']) {
      here = add(withPlayer(here, 'lichess', 'staff', 20_000), id);
      const merged = mergeOwnGames(account, storedOwnGames(here));
      account = storedOwnGames(merged);
      here = parseOwnGames(account)!;
    }
    assert.equal(here.players.lichess?.user, 'staff');
    assert.deepEqual(Object.keys(here.games).sort(), ['lichess-a', 'lichess-b', 'lichess-c', 'lichess-d']);
  });
  it('also when the old one is looked at again on another device meanwhile', () => {
    const other = { ...old, players: { lichess: { user: 'ana', checkedAt: 99_000 } } };
    const here = add(withPlayer(old, 'lichess', 'staff', 10_000), 'a');
    for (const m of [mergeOwnGames(storedOwnGames(other), storedOwnGames(here)), mergeOwnGames(storedOwnGames(here), storedOwnGames(other))]) assert.equal(m.players.lichess?.user, 'staff');
  });
  it('the name typed last wins, and the older name can be typed again', () => {
    const staff = withPlayer(old, 'lichess', 'staff', 10_000);
    const ana = add(withPlayer(staff, 'lichess', 'ana', 5_000), 'n');
    assert.equal(mergeOwnGames(storedOwnGames(staff), storedOwnGames(ana)).players.lichess?.user, 'ana');
  });
});
