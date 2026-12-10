import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Chess } from 'chess.js';
import { LEGENDS, gamePath, gamePositions, gameTitle, legendPath, legendsRoute, moveLabel } from './index.ts';

describe('chess legends', () => {
  for (const legend of LEGENDS) {
    it(`${legend.name}: every game is legal and ends with its result`, () => {
      assert.equal(new Set(legend.games.map((g) => g.slug)).size, legend.games.length);
      for (const game of legend.games) {
        const board = new Chess();
        for (const san of game.moves) {
          const move = board.move(san);
          assert.equal(move.san, san, `${game.slug}: ${san} is written as the board writes it`);
        }
        assert.ok(game.featuredPly >= 0 && game.featuredPly < game.moves.length, game.slug);
        // In these wins by White, Black resigned after White's move.
        if (game.result === '1-0') assert.ok(game.moves.length % 2 === 1, `${game.slug}: White moved last`);
      }
    });
    it(`${legend.name}: every note points at its move`, () => {
      for (const game of legend.games) {
        const plies = new Set<number>();
        for (const note of game.notes) {
          assert.equal(game.moves[note.ply], note.san, `${game.slug} ply ${note.ply}`);
          assert.ok(!plies.has(note.ply), `${game.slug}: one note per move`);
          plies.add(note.ply);
          // A note that names its move with a number names the right one.
          const named = note.text.match(/^(\d+)(\.\.\.|\.)([^\s!?:,]+)/);
          if (named) assert.equal(`${named[1]}${named[2]}${named[3]}`, moveLabel(note.ply, note.san), `${game.slug}: ${note.text.slice(0, 20)}`);
        }
        assert.ok(game.notes.some((n) => n.key), `${game.slug} has a key moment`);
      }
    });
    it(`${legend.name}: titles and descriptions fit search results`, () => {
      for (const game of legend.games) {
        assert.ok(game.description.length <= 160 && game.description.length >= 80, `${game.slug}: ${game.description.length}`);
      }
      assert.ok(legend.description.length <= 160);
    });
  }

  it('reads the addresses of the section', () => {
    const tal = LEGENDS[0];
    assert.deepEqual(legendsRoute('/legends'), { kind: 'index' });
    assert.equal(legendsRoute(legendPath(tal))?.kind, 'player');
    const route = legendsRoute(gamePath(tal, tal.games[3]) + '/');
    assert.equal(route?.kind, 'game');
    assert.equal(route?.kind === 'game' && route.index, 3);
    assert.equal(legendsRoute('/legends/nobody'), null);
    assert.equal(legendsRoute(`${legendPath(tal)}/no-game`), null);
    assert.equal(legendsRoute(`${gamePath(tal, tal.games[0])}/extra`), null);
  });

  it('numbers moves and names games', () => {
    assert.equal(moveLabel(0, 'e4'), '1.e4');
    assert.equal(moveLabel(21, 'Nxd5'), '11...Nxd5');
    assert.equal(gameTitle({ white: 'Mikhail Tal', black: 'Vasily Smyslov' }), 'Tal vs Smyslov');
    const positions = gamePositions(['e4', 'e5']);
    assert.equal(positions.length, 3);
    assert.deepEqual([positions[1].from, positions[1].to], ['e2', 'e4']);
  });
});
