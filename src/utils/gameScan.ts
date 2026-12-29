// Goes through a game and finds the combinations that were on the board, for either side (the rules are in combination.ts), and counts
// the player's blunders. Every position gets a short look (one line, a low depth); only where a chance may have come up, or a move may
// have been a blunder, does the engine look properly.
// Pure code: the engine is handed in as a function, so it is tested with a fake one.
import { Chess } from 'chess.js';
import type { EngineLine } from '../engine/uci.ts';
import { cameUp, collects, isSimple, lookAt, MATE, oneRightMove, parts, scoreOf, winChance, WINNING, WON } from './combination.ts';
import { capped, gamePositions, ownPuzzle, puzzleParts, RULES, type Check, type Combination, type OwnGame, type OwnPuzzle } from './ownGames.ts';

/** Asks the engine about a position: `lines` best lines, `depth` half-moves deep, best first. */
export type Evaluate = (fen: string, depth: number, lines: number) => Promise<EngineLine[]>;

export interface ScanOptions {
  /** Every position: a short look. */
  quickDepth: number;
  /** What looked like a blunder: is it one? And what a side had a move before its chance. */
  sureDepth: number;
  /** Where a chance may have come up: the two best moves. Most stop here: another move is as good, or it only takes what hangs. */
  pairDepth: number;
  /** What is left is a puzzle unless this last look at the two best moves says otherwise. */
  fullDepth: number;
  /** The two best moves at every further step of the combination. */
  stepDepth: number;
  /** How far from the real limits the short look, and the look at two moves, may be and still ask for the next one. */
  margin: number;
  pairMargin: number;
}

export const SCAN: ScanOptions = { quickDepth: 10, sureDepth: 11, pairDepth: 11, fullDepth: 15, stepDepth: 14, margin: 0.1, pairMargin: 0.05 };

/** The first three moves of a game are left out. */
const FIRST = 6;
/** The same right move again after at most this many half-moves is the same chance, still there. */
const STILL_THERE = 6;
/** How many half-moves a puzzle has at most. */
export const LONGEST = 9;
/** How many half-moves of the line are kept with a puzzle, to show why it wins. */
export const LINE_KEPT = 7;
/** The move played threw at least this much of the chance to win away: a blunder, by the limit Lichess uses. */
export const BLUNDER_DROP = 0.15;

/** What one game holds: the puzzles, and how many blunders the player made in it. */
export interface Scanned {
  puzzles: OwnPuzzle[];
  blunders: number;
}

/** A blunder as the chess sites count them, in any position, also one that was lost already. `before` and `after` are for the player. */
export function isBlunder(before: number, after: number, margin = 0): boolean {
  return winChance(before) - winChance(after) >= BLUNDER_DROP - margin;
}

/** The scores of the two best moves; no second one when only one move is legal. */
function pairOf(lines: EngineLine[]): { best: number; second: number | null; move: string | undefined } {
  return { best: lines[0] ? scoreOf(lines[0]) : 0, second: lines[1] ? scoreOf(lines[1]) : null, move: lines[0]?.pv[0] };
}

/** One right move in a position, and something to find. `last`: the square the enemy has just moved to. */
function isChance(chess: Chess, lines: EngineLine[], last: string, margin = 0): boolean {
  const { best, second, move } = pairOf(lines);
  return move !== undefined && oneRightMove(best, second, margin) && !isSimple(chess, lookAt(chess, move), last);
}

/** Answers within this much of the best one (of the chance to win) are as good: the one that takes back is the one to expect. */
const AS_GOOD = 0.04;
/** Other last moves within this much of the best one are right answers too. */
const RIGHT_TOO = 0.08;

/** The enemy's answer to a move of the combination: the best defence, or taking back when that is as good. */
async function answerTo(chess: Chess, first: string, pv: string | undefined, evaluate: Evaluate, options: ScanOptions): Promise<string | undefined> {
  const square = first.slice(2, 4);
  if (pv?.slice(2, 4) === square) return pv;
  const canTake = chess.moves({ verbose: true }).some((m) => m.to === square);
  if (pv && !canTake) return pv;
  const lines = await evaluate(chess.fen(), options.stepDepth - 1, canTake ? 3 : 1);
  const best = lines[0];
  if (!best) return undefined;
  const back = lines.find((l) => l.pv[0].slice(2, 4) === square && scoreOf(best) > -MATE && winChance(scoreOf(best)) - winChance(scoreOf(l)) <= AS_GOOD);
  return (back ?? best).pv[0];
}

/**
 * The whole combination from a position with one right move (`lines`: its two best). It goes on for as long as the solver has one right
 * move, and may end with taking what was won, also when that can be done in more than one way.
 */
async function follow(fen: string, lines: EngineLine[], evaluate: Evaluate, options: ScanOptions): Promise<Combination> {
  const chess = new Chess(fen);
  const moves: string[] = [];
  let alternatives: string[] = [];
  let pv = lines[0].pv;
  for (;;) {
    moves.push(pv[0]);
    chess.move(parts(pv[0]));
    if (chess.isGameOver() || moves.length >= LONGEST || alternatives.length > 0) break;
    const answer = await answerTo(chess, pv[0], pv[1], evaluate, options);
    if (!answer) break;
    const board = new Chess(chess.fen());
    board.move(parts(answer));
    if (board.isGameOver()) break;
    const next = await evaluate(board.fen(), options.stepDepth, 2);
    const { best, second } = pairOf(next);
    let go = next[0];
    if (!oneRightMove(best, second)) {
      if (best < WINNING || best >= MATE) break;
      // More than one move wins. When one of them takes what the combination won, that is the end of it, and the others are right as well.
      const right = (await evaluate(board.fen(), options.stepDepth - 1, 4)).filter((l, _i, all) => winChance(scoreOf(all[0])) - winChance(scoreOf(l)) <= RIGHT_TOO);
      const takes = right.find((l) => collects(board, lookAt(board, l.pv[0])));
      if (!takes) break;
      go = takes;
      alternatives = right.filter((l) => l !== takes).map((l) => l.pv[0]);
    }
    moves.push(answer);
    chess.move(parts(answer));
    pv = go.pv;
  }
  const line = [...moves, ...pv.slice(1)].slice(0, Math.max(moves.length, LINE_KEPT));
  return {
    moves,
    line: line.length % 2 === 1 ? line : line.slice(0, -1),
    mate: chess.isCheckmate(),
    gain: scoreOf(lines[0]),
    ...(alternatives.length > 0 ? { alternatives } : {}),
  };
}

/** A mate counts when it is played to the end, or when nothing else wins. The mate in 1 that ends a won game is nothing to find, unless it was missed. */
function isFair(found: Combination, second: number | null, before: number, played: boolean): boolean {
  if (found.gain >= MATE && !found.mate && (second ?? -MATE) >= WON) return false;
  return !(found.mate && found.moves.length === 1 && played && before >= WON);
}

/**
 * The combinations in one game and the number of blunders, or null when `stopped` said so on the way.
 * `onMove` says how far it is, for the progress bar.
 */
export async function scanGame(
  game: OwnGame,
  evaluate: Evaluate,
  onMove: (done: number, of: number) => void = () => {},
  stopped: () => boolean = () => false,
  options: ScanOptions = SCAN,
): Promise<Scanned | null> {
  const positions = gamePositions(game.moves);
  const count = positions.length;
  if (count === 0) return { puzzles: [], blunders: 0 };
  // The position after the last move: a game often ends with the opponent resigning in it. (Mate or a draw: no look needed.)
  const end = new Chess(positions[count - 1].fen);
  end.move(positions[count - 1].san);
  const fens = [...positions.map((p) => p.fen), ...(end.isGameOver() ? [] : [end.fen()])];
  const steps = fens.length + count;

  // From the last move back to the first: what the engine saw in the later positions helps it in the earlier ones.
  const quick: EngineLine[][] = new Array(fens.length);
  for (let i = fens.length - 1; i >= 0; i--) {
    if (stopped()) return null;
    onMove(fens.length - i, steps);
    quick[i] = await evaluate(fens[i], options.quickDepth, 1);
  }

  /** The best look at a position so far: a deeper one is never asked for twice. */
  const known = new Map<number, { depth: number; lines: number; found: EngineLine[] }>();
  const look = async (i: number, depth: number, lines: number): Promise<EngineLine[]> => {
    const before = known.get(i);
    if (before && before.depth >= depth && before.lines >= lines) return before.found;
    const found = await evaluate(fens[i], depth, lines);
    known.set(i, { depth, lines, found });
    return found;
  };
  const score = (lines: EngineLine[] | undefined) => (lines?.[0] ? scoreOf(lines[0]) : 0);
  /** What a move left to the side that made it: the score of the position after it, turned round. */
  const after = (i: number, lines: EngineLine[] | undefined) => (i + 1 < fens.length ? 0 - score(lines) : end.isCheckmate() ? 10000 : 0);

  const puzzles: OwnPuzzle[] = [];
  /** Where a side last had a chance with this move. */
  const lastWith = new Map<string, number>();
  let blunders = 0;
  for (let i = 0; i < count; i++) {
    if (stopped()) return null;
    onMove(fens.length + i + 1, steps);
    const { turn, uci, fen, san } = positions[i];

    if (turn === game.color && quick[i][0]?.pv[0] !== uci && isBlunder(score(quick[i]), after(i, quick[i + 1]), options.margin)) {
      const best = await look(i, options.sureDepth, 1);
      const next = i + 1 < fens.length ? await look(i + 1, options.sureDepth, 1) : undefined;
      if (best[0]?.pv[0] !== uci && isBlunder(score(best), after(i, next))) blunders += 1;
    }

    if (i < FIRST || !cameUp(score(quick[i]), score(quick[i - 2]), options.margin)) continue;
    const chess = new Chess(fen);
    const last = positions[i - 1].uci.slice(2, 4);
    if (!isChance(chess, await look(i, options.pairDepth, 2), last, options.pairMargin)) continue;
    if (stopped()) return null;
    const lines = await look(i, options.fullDepth, 2);
    if (!isChance(chess, lines, last)) continue;
    const { best, second } = pairOf(lines);
    const before = score(await look(i - 2, options.sureDepth, 1));
    if (!cameUp(best, before)) continue;
    const found = await follow(fen, lines, evaluate, options);
    const same = `${turn}${found.moves[0]}`;
    const again = i - (lastWith.get(same) ?? -Infinity) <= STILL_THERE;
    lastWith.set(same, i);
    if (again) continue;
    const played = uci === found.moves[0] || (found.mate && found.moves.length === 1 && san.endsWith('#'));
    if (!isFair(found, second, before, played)) continue;
    const left = played ? null : after(i, i + 1 < fens.length ? await look(i + 1, options.fullDepth - 2, 1) : undefined);
    // What was played instead wins as well: nothing was missed.
    if (left !== null && !found.mate && winChance(best) - winChance(left) < RIGHT_TOO) continue;
    puzzles.push(ownPuzzle(game, positions, i, found, left));
  }
  return stopped() ? null : { puzzles, blunders };
}

/** A puzzle found by the rules of before, looked at again by those of today. What the player has solved stays as it is. */
export async function recheckPuzzle(p: OwnPuzzle, evaluate: Evaluate, options: ScanOptions = SCAN): Promise<Check> {
  if (p.solved) return { ...p, checked: RULES };
  try {
    const chess = new Chess(p.fen);
    chess.move(parts(p.moves[0]));
    const fen = chess.fen();
    const lines = await evaluate(fen, options.fullDepth, 2);
    if (!isChance(chess, lines, p.moves[0].slice(2, 4))) return null;
    const found = await follow(fen, lines, evaluate, options);
    if (!isFair(found, pairOf(lines).second, 0, p.group === 'found')) return null;
    chess.move(p.played);
    const left = chess.isGameOver() ? (chess.isCheckmate() ? 10000 : 0) : 0 - scoreOf((await evaluate(chess.fen(), options.fullDepth - 2, 1))[0]);
    const { mateIn: _mate, tactic: _tactic, alternatives: _alternatives, left: _left, ...rest } = p;
    return { ...rest, moves: [p.moves[0], ...found.moves], ...puzzleParts(fen, found), ...(p.group === 'missed' ? { left: capped(left) } : {}) };
  } catch {
    return null;
  }
}
