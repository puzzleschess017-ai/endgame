import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { guessOptions } from './guess.ts';
import { LEGENDS, gamePositions } from './index.ts';

test('every key moment offers three different legal moves, one of them the move played, always the same', () => {
  for (const legend of LEGENDS) {
    for (const game of legend.games) {
      const positions = gamePositions(game.moves);
      for (const note of game.notes.filter((n) => n.key)) {
        const fen = positions[note.ply].fen;
        const options = guessOptions(fen, game.moves[note.ply]);
        assert.ok(options.includes(game.moves[note.ply]), game.slug);
        assert.equal(new Set(options).size, options.length, game.slug);
        assert.equal(options.length, Math.min(3, new Chess(fen).moves().length), `${game.slug} ply ${note.ply}`);
        const legal = new Chess(fen).moves();
        for (const san of options) assert.ok(legal.includes(san), `${game.slug}: ${san}`);
        assert.deepEqual(guessOptions(fen, game.moves[note.ply]), options);
      }
    }
  }
});
