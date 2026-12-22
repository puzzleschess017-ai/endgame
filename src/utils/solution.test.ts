import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analysisLink, solutionPositions } from './solution.ts';

// Black is to move in the file; after that move White mates with the rook.
const puzzle = { fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1', moves: ['g8h8', 'a1a8'] };

test('a position for the start and for every move', () => {
  const positions = solutionPositions(puzzle);
  assert.equal(positions.length, 3);
  assert.deepEqual(positions[2].lastMove, ['a1', 'a8']);
  assert.equal(positions[2].check, true);
  assert.equal(positions[2].turnColor, 'black');
});

test('the analysis address holds the line and the side of the player', () => {
  const url = new URL(analysisLink(puzzle), 'https://example.com');
  assert.equal(url.pathname, '/analysis');
  assert.equal(url.searchParams.get('side'), 'white');
  assert.match(url.searchParams.get('pgn') ?? '', /Ra8/);
});
