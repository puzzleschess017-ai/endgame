import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from 'chess.js';
import { BOT_LEVELS, ChessBot, botLevel, randomMove, thinkCommands } from './bot.ts';
import { createFakeEngine } from './fakeEngine.ts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('there are 8 levels, each stronger than the one before', () => {
  assert.equal(BOT_LEVELS.length, 8);
  BOT_LEVELS.forEach((level, i) => {
    assert.equal(level.level, i + 1);
    assert.ok(level.skill >= 0 && level.skill <= 20);
    if (i > 0) {
      const before = BOT_LEVELS[i - 1];
      assert.ok(level.rating > before.rating && level.depth >= before.depth && level.skill >= before.skill);
      assert.ok(level.randomChance <= before.randomChance);
    }
  });
});

test('a level outside 1-8 is brought into range', () => {
  assert.equal(botLevel(0).level, 1);
  assert.equal(botLevel(99).level, 8);
  assert.equal(botLevel(Number.NaN).level, 1);
  assert.equal(botLevel(4.4).level, 4);
});

test('a random move is always legal, and there is none when the game is over', () => {
  for (let i = 0; i < 20; i++) {
    const uci = randomMove(START, () => i / 20);
    assert.ok(uci);
    const chess = new Chess(START);
    assert.ok(chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) }));
  }
  // Fool's mate: White is checkmated.
  assert.equal(randomMove('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'), null);
});

test('the engine is told the level, the position and how long to think', () => {
  assert.deepEqual(thinkCommands(START, botLevel(5)), [
    'setoption name Skill Level value 10',
    `position fen ${START}`,
    'go depth 7 movetime 400',
  ]);
  assert.equal(thinkCommands(START, botLevel(8), true)[2], 'go depth 60 movetime 1500');
});

test('the bot answers with the move of the engine', async () => {
  const fake = createFakeEngine({ stepMs: 1 });
  const bot = new ChessBot(async () => fake, () => 0.99);
  assert.equal(await bot.move(START, 6), 'e2e4');
  assert.ok(fake.log.includes('setoption name Skill Level value 13'));
  bot.dispose();
});

test('the bot tells the score of the position with its move', async () => {
  const bot = new ChessBot(async () => createFakeEngine({ stepMs: 1, cp: -120 }), () => 0.99);
  assert.deepEqual(await bot.think(START, 8), { move: 'e2e4', score: -120 });
  bot.dispose();
  const mating = new ChessBot(async () => createFakeEngine({ stepMs: 1, mate: 3 }), () => 0.99);
  assert.equal((await mating.think(START, 8))?.score, 9997);
  mating.dispose();
});

test('a cancelled request gives no move, and the next one still works', async () => {
  // The engine never answers the starting position by itself, so the first request waits until it is cancelled.
  const fake = createFakeEngine({ stepMs: 1, silentFor: ' w KQkq' });
  const bot = new ChessBot(async () => fake, () => 0.99);
  const first = bot.move(START, 8);
  while (!fake.log.some((line) => line.startsWith('go '))) await new Promise((r) => setTimeout(r, 1));
  bot.cancel();
  assert.equal(await first, null);
  const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  assert.equal(await bot.move(afterE4, 3), 'e7e5');
  bot.dispose();
});

test('on the beginner level the bot sometimes plays a random legal move without asking the engine', async () => {
  let made = 0;
  const bot = new ChessBot(async () => {
    made++;
    return createFakeEngine();
  }, () => 0.01);
  const uci = await bot.move(START, 1);
  assert.ok(uci && new Chess(START).move({ from: uci.slice(0, 2), to: uci.slice(2, 4) }));
  assert.equal(made, 0);
  bot.dispose();
});
