import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Chess } from 'chess.js';
import { cameUp, collects, isSimple, lookAt, oneRightMove, scoreOf, winChance, winsAtOnce } from './combination.ts';

const at = (fen: string, uci: string) => {
  const chess = new Chess(fen);
  return [chess, lookAt(chess, uci)] as const;
};

describe('one right move', () => {
  it('wins, and the next best one does not', () => {
    assert.equal(oneRightMove(400, 20), true);
    assert.equal(oneRightMove(400, 250), false, 'the other one wins as well');
    assert.equal(oneRightMove(100, -300), false, 'it holds, but it does not win');
    assert.equal(oneRightMove(400, null), true, 'the only legal move');
    assert.equal(oneRightMove(160, -40), false);
    assert.equal(oneRightMove(160, -40, 0.05), true, 'close to the limit: look again');
  });
  it('of two mates the faster one is right, and of mates in 1 both', () => {
    const mate = (n: number) => scoreOf({ cp: null, mate: n });
    assert.equal(oneRightMove(mate(2), mate(3)), true);
    assert.equal(oneRightMove(mate(2), mate(2)), false);
    assert.equal(oneRightMove(mate(1), mate(1)), true);
    assert.equal(oneRightMove(mate(3), 900), true, 'a mate against being far ahead');
  });
});

describe('a chance that has just come up', () => {
  it('was not there a move ago', () => {
    assert.equal(cameUp(400, 30), true);
    assert.equal(cameUp(400, 380), false, 'it was winning already');
    assert.equal(cameUp(1500, 900), false, 'far ahead before and after');
    assert.equal(cameUp(9970, 900), true, 'but now there is a mate');
    assert.equal(cameUp(9970, 9960), false, 'the mate was there already');
    assert.equal(cameUp(120, -300), false, 'saved, not won');
  });
  it('is weighed as the chance to win, so two pawns count more in a level position', () => {
    assert.ok(winChance(200) - winChance(0) > winChance(1100) - winChance(900));
    assert.equal(winChance(0), 0.5);
  });
});

describe('nothing to find', () => {
  it('a piece that hangs is taken', () => {
    assert.equal(isSimple(...at('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'd1d5'), 'a1'), true);
    assert.equal(isSimple(...at('4k3/8/2p5/3n4/8/8/8/3QK3 w - - 0 1', 'd1d5'), 'a1'), false, 'a queen for a guarded knight is a sacrifice');
    assert.equal(isSimple(...at('4k3/8/8/3p4/8/8/8/3RK3 w - - 0 1', 'd1d5'), 'a1'), false, 'a pawn is not enough');
  });
  it('what has just moved is taken back, unless that is a sacrifice', () => {
    // The knight took on d5 and a pawn guards it.
    const guarded = '4k3/8/2p5/3n4/4P3/8/8/3QK3 w - - 0 1';
    assert.equal(isSimple(...at(guarded, 'e4d5'), 'd5'), true);
    assert.equal(isSimple(...at(guarded, 'd1d5'), 'd5'), false);
    // Queens are offered: taking is a trade.
    assert.equal(isSimple(...at('3rk3/8/8/3q4/8/8/8/3QK3 w - - 0 1', 'd1d5'), 'd5'), true);
  });
  it('a pawn becomes a queen, or the king steps out of check; a mate is always something', () => {
    assert.equal(isSimple(...at('8/P5k1/8/8/8/8/8/4K3 w - - 0 1', 'a7a8q'), 'g7'), true);
    assert.equal(isSimple(...at('1r4k1/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8n'), 'g8'), false);
    assert.equal(isSimple(...at('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'e1e2'), 'a1'), true);
    assert.equal(isSimple(...at('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'), 'g8'), false);
  });
  it('counts what stays after the captures on the square', () => {
    assert.equal(winsAtOnce(...at('4k3/8/2p5/3n4/4P3/8/8/3QK3 w - - 0 1', 'e4d5')), 3, 'the pawn takes back a pawn, the queen the pawn');
    assert.equal(winsAtOnce(...at('4k3/8/2p5/3n4/8/8/8/3QK3 w - - 0 1', 'd1d5')), -6);
    assert.equal(winsAtOnce(...at('4k3/8/8/8/8/8/8/3QK3 w - - 0 1', 'd1d5')), 0);
  });
  it('taking a piece that is won ends a combination, a pawn does not', () => {
    assert.equal(collects(...at('4k3/8/8/3r4/8/2N5/8/4K3 w - - 0 1', 'c3d5')), true);
    assert.equal(collects(...at('4k3/8/8/3p4/8/2N5/8/4K3 w - - 0 1', 'c3d5')), false);
    assert.equal(collects(...at('4k3/8/2p5/3n4/8/2N5/8/4K3 w - - 0 1', 'c3d5')), false, 'a trade');
  });
});
