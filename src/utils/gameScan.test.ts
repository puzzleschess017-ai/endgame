import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Chess } from 'chess.js';
import type { EngineLine } from '../engine/uci.ts';
import { isBlunder, recheckPuzzle, scanGame, SCAN, type Evaluate } from './gameScan.ts';
import { gamePositions, RULES, type OwnGame, type OwnPuzzle } from './ownGames.ts';

const game = (moves: string[], color: 'white' | 'black' = 'white'): OwnGame => ({ id: 'g1', url: 'https://lichess.org/g1', site: 'lichess', color, opponent: 'Ana', moves, playedAt: 5 });
const line = (multipv: number, pv: string[], cp: number | null, mate: number | null = null): EngineLine => ({ multipv, depth: 1, cp, mate, pv });

/** The position after these moves. */
function after(...moves: string[]): string {
  const chess = new Chess();
  for (const m of moves) chess.move(m);
  return chess.fen();
}

/** An engine that knows some positions and calls everything else level. Writes down what it is asked. */
function engine(known: Record<string, EngineLine[]>) {
  const asked: Array<{ fen: string; depth: number; lines: number }> = [];
  const evaluate: Evaluate = async (fen, depth, lines) => {
    asked.push({ fen, depth, lines });
    return known[fen]?.slice(0, lines) ?? [line(1, [new Chess(fen).moves({ verbose: true })[0].lan], 0)];
  };
  return { asked, evaluate };
}

// Qxf7# is on after these.
const MATE_IS_ON = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6'];
const mate = { [after(...MATE_IS_ON)]: [line(1, ['h5f7'], null, 1), line(2, ['h5e5'], 100)] };

// White took the pawn that was not free: the queen comes with a double attack and Black mates.
const TRAP = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxe5'];
const trap = {
  [after(...TRAP)]: [line(1, ['d8g5', 'e5f7', 'g5g2'], 500), line(2, ['d7d6'], -60)],
  [after(...TRAP, 'Qg5', 'Nxf7')]: [line(1, ['g5g2', 'h1f1', 'g2e4'], 800), line(2, ['e8f7'], 150)],
  [after(...TRAP, 'Qg5', 'Nxf7', 'Qxg2', 'Rf1')]: [line(1, ['g2e4', 'c4e2', 'd4f3'], null, 2), line(2, ['e8f7'], 300)],
  [after(...TRAP, 'Qg5', 'Nxf7', 'Qxg2', 'Rf1', 'Qxe4+', 'Be2')]: [line(1, ['d4f3'], null, 1), line(2, ['e4e2'], 200)],
};

const find = async (g: OwnGame, known: Record<string, EngineLine[]>) => (await scanGame(g, engine(known).evaluate))!.puzzles;

describe('whose chance it was', () => {
  it('a mate the player did not play is missed, and only that moment is looked at properly', async () => {
    const { asked, evaluate } = engine(mate);
    const [p, ...more] = (await scanGame(game([...MATE_IS_ON, 'Nc3', 'g6']), evaluate))!.puzzles;
    assert.equal(more.length, 0);
    assert.deepEqual([p.group, p.kind, p.mateIn, p.played, p.moveNumber, p.opponent, p.checked], ['missed', 'mate', 1, 'Nc3', 4, 'Ana', RULES]);
    assert.deepEqual([p.moves, p.fen], [['g8f6', 'h5f7'], after(...MATE_IS_ON.slice(0, -1))]);
    assert.equal(p.left, 0);
    assert.deepEqual(asked.filter((a) => a.depth === SCAN.fullDepth).map((a) => a.fen), [after(...MATE_IS_ON)]);
    assert.equal(asked.filter((a) => a.depth === SCAN.quickDepth).length, 9, 'every position, and the last one on the board');
  });
  it('one that was played is found', async () => {
    const [p] = await find(game([...MATE_IS_ON, 'Qxf7#']), mate);
    assert.deepEqual([p.group, p.played, p.left], ['found', 'Qxf7#', undefined]);
  });
  it('the opponent\'s is against the player, whether it was played or not', async () => {
    const [missed] = await find(game([...MATE_IS_ON, 'Nc3', 'g6'], 'black'), mate);
    const [played] = await find(game([...MATE_IS_ON, 'Qxf7#'], 'black'), mate);
    assert.deepEqual([missed.group, missed.left, played.group, played.left], ['against', 0, 'against', undefined]);
  });
  it('the mate that ends a game that was won anyway is nothing to find', async () => {
    const won = { ...mate, [after(...MATE_IS_ON.slice(0, 4))]: [line(1, ['f1c4'], 700)] };
    assert.equal((await find(game([...MATE_IS_ON, 'Qxf7#']), won)).length, 0);
    assert.equal((await find(game([...MATE_IS_ON, 'Nc3']), won)).length, 1, 'but one that was missed is');
  });
});

describe('the combination', () => {
  it('is played to its end, for as long as there is one right move', async () => {
    const [p] = await find(game([...TRAP, 'Ne6'], 'black'), trap);
    assert.deepEqual(p.moves, ['f3e5', 'd8g5', 'e5f7', 'g5g2', 'h1f1', 'g2e4', 'c4e2', 'd4f3']);
    assert.deepEqual([p.kind, p.mateIn, p.numMoves, p.group, p.played], ['mate', 4, 4, 'missed', 'Ne6']);
  });
  it('stops where another move is as good, and keeps how it goes on', async () => {
    const known = { ...trap, [after(...TRAP, 'Qg5', 'Nxf7')]: [line(1, ['g5g2', 'h1f1'], 800), line(2, ['a7a6'], 780)] };
    const [p] = await find(game([...TRAP, 'Ne6'], 'black'), known);
    assert.deepEqual([p.moves, p.kind, p.numMoves, p.gain, p.alternatives], [['f3e5', 'd8g5'], 'tactic', 1, 500, undefined]);
    assert.deepEqual(p.line, ['d8g5', 'e5f7', 'g5g2']);
  });
  it('ends with taking what was won, also when that can be done in two ways', async () => {
    const known = {
      ...trap,
      [after(...TRAP)]: [line(1, ['d8g5', 'e1g1', 'd7d5'], 500), line(2, ['d7d6'], -60)],
      [after(...TRAP, 'Qg5', 'O-O')]: [line(1, ['d7d5'], 420), line(2, ['g5e5'], 400), line(3, ['h7h5'], 390), line(4, ['a7a6'], 0)],
    };
    const [p] = await find(game([...TRAP, 'Ne6'], 'black'), known);
    assert.deepEqual(p.moves, ['f3e5', 'd8g5', 'e1g1', 'g5e5'], 'the one that takes the knight');
    assert.deepEqual(p.alternatives, ['d7d5', 'h7h5']);
  });
  it('taking what hangs is none', async () => {
    const hangs = ['e4', 'e5', 'Nf3', 'Nc6', 'a3', 'a6', 'Ng5'];
    const known = { [after(...hangs)]: [line(1, ['d8g5'], 400), line(2, ['d7d6'], 0)] };
    assert.equal((await find(game([...hangs, 'd6'], 'black'), known)).length, 0);
  });
  it('nothing was missed when the move played wins as well', async () => {
    const known = { [after(...TRAP)]: trap[after(...TRAP)], [after(...TRAP, 'd6')]: [line(1, ['e5f3'], -480)] };
    assert.equal((await find(game([...TRAP, 'd6'], 'black'), known)).length, 0);
  });
});

describe('a search', () => {
  it('stops when asked to, and a game without moves has nothing in it', async () => {
    const { evaluate } = engine({});
    assert.equal(await scanGame(game([...MATE_IS_ON, 'Nc3']), evaluate, undefined, () => true), null);
    assert.deepEqual(await scanGame(game([]), evaluate), { puzzles: [], blunders: 0 });
  });
  it('says how far it is', async () => {
    const seen: number[] = [];
    await scanGame(game([...MATE_IS_ON, 'Nc3']), engine({}).evaluate, (done, of) => seen.push(done / of));
    assert.equal(seen.at(-1), 1);
    assert.deepEqual(seen, [...seen].sort((a, b) => a - b), 'never back');
  });
});

describe('the number of blunders', () => {
  it('counts every blunder, also one in a lost position, but not a slip', () => {
    assert.equal(isBlunder(150, -50), true);
    assert.equal(isBlunder(-300, -700), true);
    assert.equal(isBlunder(50, -50), false);
    assert.equal(isBlunder(1500, 900), false, 'still far ahead');
  });
  it('is that of the player, not of the opponent', async () => {
    const count = async (color: 'white' | 'black') => (await scanGame(game([...MATE_IS_ON, 'Nc3', 'g6'], color), engine(mate).evaluate))?.blunders;
    assert.equal(await count('white'), 1, 'the mate that was not played');
    assert.equal(await count('black'), 1, 'the move that allowed it');
  });
});

describe('a puzzle of older rules, looked at again', () => {
  const old = async (): Promise<OwnPuzzle> => {
    const [p] = await find(game([...TRAP, 'Ne6'], 'black'), trap);
    return { ...p, moves: ['f3e5', 'd8g5'], line: ['d8g5'], kind: 'tactic', mateIn: undefined, numMoves: 1, checked: RULES - 1, alternatives: ['a7a6'] };
  };
  it('gets the whole combination', async () => {
    const now = await recheckPuzzle(await old(), engine(trap).evaluate);
    assert.deepEqual([now?.moves.length, now?.kind, now?.mateIn, now?.checked, now?.alternatives, now?.left], [8, 'mate', 4, RULES, undefined, 0]);
  });
  it('is out when another move is as good', async () => {
    const known = { [after(...TRAP)]: [line(1, ['d8g5'], 500), line(2, ['d7d6'], 450)] };
    assert.equal(await recheckPuzzle(await old(), engine(known).evaluate), null);
  });
  it('stays as it is when it was solved, without asking the engine', async () => {
    const solved = { ...(await old()), solved: true };
    const never: Evaluate = async () => assert.fail('not asked');
    assert.deepEqual(await recheckPuzzle(solved, never), { ...solved, checked: RULES });
  });
});
