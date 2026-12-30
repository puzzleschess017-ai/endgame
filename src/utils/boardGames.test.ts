// Knight's Tour, 8 Queens and Memory Cards.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  configurable: true,
});
const tour = await import('./knightsTour.ts');
const queens = await import('./queens.ts');
const cards = await import('./memoryCards.ts');

/** A whole tour from a square, the square with the fewest ways out first; null when there is none. */
function solve(start: string, size: number): string[] | null {
  const path = [start];
  let steps = 0;
  const go = (): boolean => {
    if (path.length === size * size) return true;
    if ((steps += 1) > 400_000) return false;
    const next = tour.openJumps(path, size).sort((a, b) => tour.waysOut(a, path, size) - tour.waysOut(b, path, size));
    for (const square of next) {
      path.push(square);
      if (go()) return true;
      path.pop();
    }
    return false;
  };
  return go() ? path : null;
}

test('the knight jumps as a knight and never off the board or back', () => {
  assert.deepEqual(tour.knightJumps('a1', 8).sort(), ['b3', 'c2']);
  assert.equal(tour.knightJumps('d4', 8).length, 8);
  assert.deepEqual(tour.knightJumps('e5', 5).sort(), ['c4', 'd3']);
  assert.deepEqual(tour.openJumps(['b3', 'a1'], 8), ['c2']);
  assert.equal(tour.waysOut('c2', ['b3', 'a1'], 8), 5);
});

test('a tour can be done from every square the game starts on', () => {
  for (const { size } of tour.TOUR_BOARDS) {
    const starts = tour.tourStarts(size);
    assert.equal(starts.length, size === 5 ? 13 : size * size);
    for (const start of starts) {
      const path = solve(start, size);
      assert.ok(path, `${size} ${start}`);
      assert.equal(new Set(path).size, size * size);
      path!.slice(1).forEach((square, i) => assert.ok(tour.knightJumps(path![i], size).includes(square)));
    }
  }
});

test('the best tour of every board is its own, and only a longer one is kept', () => {
  store.clear();
  const [easy, , hard] = tour.TOUR_BOARDS;
  tour.saveTourBest(easy, 12);
  tour.saveTourBest(easy, 9);
  assert.deepEqual([tour.loadTourBest(easy), tour.loadTourBest(hard)], [12, 0]);
  assert.equal(tour.loadTourMode(), 'easy');
  tour.saveTourMode('hard');
  assert.equal(tour.loadTourMode(), 'hard');
});

test('queens attack along ranks, files and diagonals', () => {
  assert.ok(queens.attacks('a1', 'a8') && queens.attacks('a1', 'h1') && queens.attacks('a1', 'h8') && queens.attacks('c4', 'e2'));
  assert.ok(!queens.attacks('a1', 'b3') && !queens.attacks('a1', 'a1'));
  assert.deepEqual([...queens.inConflict(['a1', 'b3', 'c1'])].sort(), ['a1', 'c1']);
  assert.ok(queens.isSolved(['a2', 'b4', 'c1', 'd3'], 4));
  assert.ok(!queens.isSolved(['a2', 'b4', 'c1'], 4) && !queens.isSolved(['a1', 'b4', 'c1', 'd3'], 4));
});

test('the number of solutions the page promises is right', () => {
  for (const size of queens.QUEENS_SIZES) {
    let count = 0;
    const place = (set: string[]) => {
      if (set.length === size) {
        count += 1;
        return;
      }
      for (let rank = 1; rank <= size; rank += 1) {
        const square = `${'abcdefgh'[set.length]}${rank}`;
        if (!set.some((other) => queens.attacks(square, other))) place([...set, square]);
      }
    };
    place([]);
    assert.equal(count, queens.QUEENS_SOLUTIONS[size], String(size));
  }
});

test('a solution is counted once, whatever the order the queens were placed in', () => {
  store.clear();
  assert.ok(queens.saveSolution(['c1', 'a2', 'd3', 'b4'], 4));
  assert.equal(queens.saveSolution(['a2', 'b4', 'c1', 'd3'], 4), false);
  assert.ok(queens.saveSolution(['a3', 'b1', 'c4', 'd2'], 4));
  assert.deepEqual([queens.foundOn(4), queens.foundOn(8)], [2, 0]);
  store.set(queens.QUEENS_KEY, '{"4:2413":"solved","x":"solved","5:1":1}');
  assert.equal(Object.keys(queens.loadQueens()).length, 1);
});

test('every level of the cards has one pair more, and every piece in it twice', () => {
  assert.equal(cards.CARD_LEVELS, 11);
  for (let level = 1; level <= cards.CARD_LEVELS; level += 1) {
    const dealt = cards.dealCards(level);
    assert.equal(dealt.length, 2 * (level + 1));
    for (const piece of new Set(dealt)) assert.equal(dealt.filter((p) => p === piece).length, 2);
    assert.equal(cards.cardRows(dealt.length).reduce((a, b) => a + b, 0), dealt.length);
  }
});

test('who forgets nothing clears every level, even with the worst luck', () => {
  for (let level = 1; level <= cards.CARD_LEVELS; level += 1) {
    let worst = 0;
    for (let run = 0; run < 300; run += 1) {
      const dealt = cards.dealCards(level);
      const known = new Map<string, number>();
      let misses = 0;
      let next = 0;
      while (next < dealt.length) {
        const first = next++;
        if (known.has(dealt[first])) continue;
        if (next >= dealt.length) break;
        const second = next++;
        if (dealt[first] === dealt[second]) continue;
        misses += 1;
        // The second card was seen before: its pair is taken in the next turn, without a miss.
        if (!known.has(dealt[second])) known.set(dealt[second], second);
        known.set(dealt[first], first);
      }
      worst = Math.max(worst, misses);
    }
    assert.ok(worst < cards.missesOf(level), `${level}: ${worst}`);
  }
});

test('the cards go on with the first level not cleared, and start again after the last', () => {
  store.clear();
  assert.equal(cards.nextLevel(cards.loadCardsBest()), 1);
  cards.saveCardsBest(4);
  cards.saveCardsBest(2);
  assert.equal(cards.nextLevel(cards.loadCardsBest()), 5);
  assert.equal(cards.nextLevel(cards.CARD_LEVELS), 1);
});
