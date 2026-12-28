import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { EngineLine } from '../engine/uci.ts';
import { isBlunder, recheckPuzzle, scanGame as scan, SCAN, worthALook, type Evaluate } from './gameScan.ts';
import { findMissed, gamePositions, type OwnGame } from './ownGames.ts';

/** The queen takes the pawn with check and then the knight, which Black forgets to win back. */
const WINS_A_KNIGHT = ['h5e5', 'f8e7', 'e5f6', 'a7a6'];
/** Only the puzzles of a game. */
const scanGame = async (...args: Parameters<typeof scan>) => (await scan(...args))?.puzzles ?? null;

const MISSED = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Nc3', 'g6'];
const game = (moves: string[], color: 'white' | 'black' = 'white'): OwnGame => ({ id: 'g1', url: 'https://lichess.org/g1', site: 'lichess', color, opponent: 'Ana', moves, playedAt: 5 });
const line = (multipv: number, pv: string[], cp: number | null, mate: number | null = null): EngineLine => ({ multipv, depth: 1, cp, mate, pv });

/** An engine that knows one position (Qxf7# is on) and calls everything else level. Counts what it is asked. */
function engine(mateFen: string, answer: EngineLine[]) {
  const asked: Array<{ fen: string; depth: number; lines: number }> = [];
  const evaluate: Evaluate = async (fen, depth, lines) => {
    asked.push({ fen, depth, lines });
    return fen === mateFen ? answer.slice(0, lines) : [line(1, ['a7a6'], 0)];
  };
  return { asked, evaluate };
}

describe('scanGame', () => {
  const positions = gamePositions(MISSED);
  const mate = [line(1, ['h5f7'], null, 1), line(2, ['h5e5'], 100)];

  it('finds a missed mate, and searches only that move properly', async () => {
    const { asked, evaluate } = engine(positions[6].fen, mate);
    const found = await scanGame(game(MISSED), evaluate);
    assert.equal(found?.length, 1);
    assert.deepEqual([found![0].kind, found![0].mateIn, found![0].played, found![0].moveNumber, found![0].opponent], ['mate', 1, 'Nc3', 4, 'Ana']);
    const long = asked.filter((a) => a.depth === SCAN.fullDepth);
    assert.deepEqual(long.map((a) => a.fen), [positions[6].fen]);
    assert.equal(asked.filter((a) => a.depth === SCAN.quickDepth).length, MISSED.length + 1, 'every position, and the last one on the board');
  });
  it('the mistakes of the opponent are not the player\'s', async () => {
    const { evaluate } = engine(positions[6].fen, mate);
    const found = await scan(game(MISSED, 'black'), evaluate);
    // Black's own mistake is the move that allowed the mate: a blunder, but there was no tactic to find.
    assert.deepEqual(found, { puzzles: [], blunders: 1 });
  });
  it('a mate that was played is nothing to find', async () => {
    const played = [...MISSED.slice(0, 6), 'Qxf7#'];
    const { evaluate } = engine(positions[6].fen, mate);
    assert.deepEqual(await scanGame(game(played), evaluate), []);
  });
  it('the last move is judged by the position it leads to: a win that the opponent resigned to is not a mistake', async () => {
    const moves = MISSED.slice(0, 7);
    const winning = [line(1, WINS_A_KNIGHT, 900), line(2, ['a2a3'], 100)];
    const before = gamePositions(moves)[6].fen;
    // Level afterwards: the win was thrown away.
    const lost = await scanGame(game(moves), engine(before, winning).evaluate);
    assert.equal(lost?.length, 1);
    // Still lost for the side to move afterwards: nothing was missed.
    const kept: Evaluate = async (fen, _depth, lines) => (fen === before ? winning.slice(0, lines) : [line(1, ['a7a6'], fen.includes(' b ') ? -900 : 0)]);
    assert.deepEqual(await scanGame(game(moves), kept), []);
  });
  it('stops when asked to, and a game without moves has nothing in it', async () => {
    const { evaluate } = engine('', []);
    assert.equal(await scanGame(game(MISSED), evaluate, undefined, () => true), null);
    assert.deepEqual(await scanGame(game([]), evaluate), []);
  });
  it('reports how far it is', async () => {
    const { evaluate } = engine('', []);
    const seen: number[] = [];
    await scanGame(game(MISSED), evaluate, (done, of) => seen.push(done / of));
    assert.equal(seen.length, MISSED.length + 1);
    assert.equal(seen.at(-1), 1);
  });
});

describe('the number of blunders', () => {
  it('counts every blunder, also a smaller one and one in a lost position, but not a slip', () => {
    assert.equal(isBlunder(150, -50), true);
    assert.equal(isBlunder(-300, -700), true);
    assert.equal(isBlunder(50, -50), false);
    assert.equal(isBlunder(1500, 900), false, 'still far ahead');
  });
  it('is there beside the puzzles', async () => {
    const { evaluate } = engine(gamePositions(MISSED)[6].fen, [line(1, ['h5f7'], null, 1), line(2, ['h5e5'], 100)]);
    assert.equal((await scan(game(MISSED), evaluate))?.blunders, 1);
  });
});

describe('worthALook', () => {
  it('a mate that is gone, or a clear win that is gone, within a margin', () => {
    assert.equal(worthALook(9980, 500, 0), true);
    assert.equal(worthALook(9980, 9980, 0), false, 'still mating just as fast');
    assert.equal(worthALook(400, 0, 0), true);
    assert.equal(worthALook(400, 350, 0), false);
    assert.equal(worthALook(0, -400, 0), true, 'a blunder in a level position');
    assert.equal(worthALook(-400, -900, 0), false, 'lost already');
    assert.equal(worthALook(150, 50, 0), false);
    assert.equal(worthALook(150, 50, 0.08), true, 'close to the limit: look again');
  });
});

describe('recheckPuzzle', () => {
  const p = gamePositions(MISSED);
  const v = (cp: number, best: string) => ({ cp, mate: null, best });
  const found = findMissed(game(MISSED), p, [v(30, 'e2e4'), v(-30, 'e7e5'), v(10, 'd1h5'), v(-40, 'b8c6'), v(60, 'f1c4'), v(-20, 'd8e7'), { ...v(400, 'h5e5'), pv: WINS_A_KNIGHT, second: 100 }, v(50, 'a7a6')], v(50, 'a2a3'));
  const ask = (best: string, cp: number, second: number, left: number): Evaluate => async (fen) => (fen === p[6].fen ? [line(1, best === 'h5e5' ? WINS_A_KNIGHT : [best], cp), line(2, ['a2a3'], second)] : [line(1, ['a7a6'], -left)]);
  it('an old puzzle stays when its move is still the best and the one played a blunder', async () => {
    assert.equal(found.length, 1);
    assert.equal((await recheckPuzzle(found[0], ask('h5e5', 500, 50, 20))).stays, true);
    assert.equal((await recheckPuzzle(found[0], ask('g1f3', 500, 50, 20))).stays, false, 'another move is best');
    assert.deepEqual((await recheckPuzzle(found[0], ask('h5e5', 500, 480, 20))).alternatives, ['a2a3'], 'the second good move is right too');
    assert.equal((await recheckPuzzle(found[0], ask('h5e5', 100, 0, 20))).stays, false, 'a small slip');
    assert.equal((await recheckPuzzle(found[0], ask('h5e5', 500, 50, 480))).stays, false, 'the move played won too');
  });
  it('a mate and a solved puzzle stay without asking the engine', async () => {
    const never: Evaluate = async () => assert.fail('not asked');
    assert.equal((await recheckPuzzle({ ...found[0], kind: 'mate' }, never)).stays, true);
    assert.equal((await recheckPuzzle({ ...found[0], solved: true }, never)).stays, true);
  });
});
