// Plays one puzzle at a time on the board for Streak and Sprint (Woodpecker has its own, older logic).
//
// loadPuzzle() shows the puzzle: the opponent's first move is played, then the player moves.
// The hook checks every move, plays the opponent's replies, and calls onSolved when the whole line
// is found or onFailed on the first wrong move (no second try). The page decides what happens next.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import type { Key } from 'chessground/types';
import type { PendingPromotion } from '../components/ChessboardPanel';
import type { Puzzle } from '../types';
import { applyUciMove, getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { playMoveSound } from '../utils/sound';
import { previewFen, type PreviewMode } from '../utils/preview';
import { ratePuzzle } from '../utils/rating';
import { awardPuzzle, type XpGain } from '../utils/xp';
import { recordMotifResult } from '../utils/motifStats';
import { recordMistake } from '../utils/mistakeReview';


/** How long "Solved" shows where the next puzzle comes by itself (Review, Your Games). */
export const AUTO_NEXT_MS = 900;

const SETUP_MOVE_DELAY_MS = 200;
const REPLY_DELAY_MS = 280;

type Color = 'white' | 'black';

interface SolverBoard {
  fen: string;
  orientation: Color;
  turnColor: Color;
  dests: Map<Key, Key[]>;
  lastMove?: [Key, Key];
  check: Color | false;
  locked: boolean;
}

export interface FailedInfo {
  /** The move that was expected, e.g. "e2e4". */
  expectedUci: string;
  /** The same move in the usual notation, e.g. "Qh5+". */
  expectedSan: string;
}

interface Options {
  /** Which mode this is: its board waits on its own position. */
  mode: PreviewMode;
  onSolved: (puzzle: Puzzle) => void;
  onFailed: (puzzle: Puzzle, info: FailedInfo) => void;
  /** Called after a solved puzzle gave XP. */
  onXp?: (gain: XpGain) => void;
  /** Draw the arrow of the right move at once after a wrong move (default). False keeps it until showHint(). */
  hintOnFail?: boolean;
  /** Whether solving the current puzzle gives XP (default true). Read when it is solved. */
  awardXp?: () => boolean;
  /** A missed puzzle joins the review queue (src/utils/mistakeReview.ts); default true, false on the review page itself. */
  recordMistakes?: boolean;
  /** Whether the puzzles change the player's puzzle rating (src/utils/rating.ts). Only where every puzzle is new and there is no clock. */
  rated?: boolean;
}

function previewBoard(fen: string): SolverBoard {
  return {
    fen,
    orientation: 'white',
    turnColor: 'white',
    dests: new Map(),
    lastMove: undefined,
    check: false,
    locked: true,
  };
}

const colorOf = (chess: Chess): Color => (chess.turn() === 'w' ? 'white' : 'black');
const asKey = (square: string) => square as Key;

export function usePuzzleSolver({ mode, onSolved, onFailed, onXp, hintOnFail = true, awardXp, recordMistakes = true, rated = false }: Options) {
  const ratedRef = useRef(rated);
  ratedRef.current = rated;
  const recordMistakesRef = useRef(recordMistakes);
  recordMistakesRef.current = recordMistakes;
  const [board, setBoard] = useState<SolverBoard>(() => previewBoard(previewFen(mode)));
  const [syncToken, setSyncToken] = useState(0);
  const [hintArrow, setHintArrow] = useState<[Key, Key] | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);

  const chessRef = useRef(new Chess(previewFen(mode)));
  const puzzleRef = useRef<Puzzle | null>(null);
  const moveIndexRef = useRef(1);
  const settledRef = useRef(true);
  const timersRef = useRef<number[]>([]);
  const onSolvedRef = useRef(onSolved);
  onSolvedRef.current = onSolved;
  const onFailedRef = useRef(onFailed);
  onFailedRef.current = onFailed;
  const onXpRef = useRef(onXp);
  onXpRef.current = onXp;
  const hintOnFailRef = useRef(hintOnFail);
  hintOnFailRef.current = hintOnFail;
  const awardXpRef = useRef(awardXp);
  awardXpRef.current = awardXp;
  /** The arrow of the move that was missed, kept for showHint(). */
  const missedArrowRef = useRef<[Key, Key] | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const playSoundFor = useCallback((chess: Chess, captured: boolean) => {
    playMoveSound(chess.inCheck() ? 'check' : captured ? 'capture' : 'move');
  }, []);

  const loadPuzzle = useCallback(
    (puzzle: Puzzle) => {
      clearTimers();
      setPendingPromotion(null);
      setHintArrow(null);
      missedArrowRef.current = null;
      puzzleRef.current = puzzle;
      settledRef.current = false;
      moveIndexRef.current = 1;

      const chess = new Chess(puzzle.fen);
      chessRef.current = chess;
      const setupTurn = colorOf(chess);
      const player: Color = setupTurn === 'white' ? 'black' : 'white';
      setBoard({
        fen: puzzle.fen,
        orientation: player,
        turnColor: setupTurn,
        dests: new Map(),
        lastMove: undefined,
        check: chess.inCheck() ? setupTurn : false,
        locked: true,
      });

      schedule(() => {
        const setupUci = puzzle.moves[0];
        const result = applyUciMove(chess, setupUci);
        if (!result) return;
        const turn = colorOf(chess);
        playSoundFor(chess, Boolean(result.captured));
        setBoard({
          fen: chess.fen(),
          orientation: player,
          turnColor: turn,
          dests: getLegalDests(chess),
          lastMove: [asKey(setupUci.slice(0, 2)), asKey(setupUci.slice(2, 4))],
          check: chess.inCheck() ? turn : false,
          locked: false,
        });
      }, SETUP_MOVE_DELAY_MS);
    },
    [clearTimers, schedule, playSoundFor],
  );

  /** Back to the preview position (no puzzle). */
  const reset = useCallback(() => {
    clearTimers();
    setPendingPromotion(null);
    setHintArrow(null);
    puzzleRef.current = null;
    settledRef.current = true;
    const preview = previewFen(mode);
    chessRef.current = new Chess(preview);
    setBoard(previewBoard(preview));
    setSyncToken((t) => t + 1);
  }, [clearTimers, mode]);

  /** Freezes the board where it is (time is up, run was ended). */
  const lock = useCallback(() => {
    clearTimers();
    setPendingPromotion(null);
    settledRef.current = true;
    setBoard((prev) => ({ ...prev, locked: true, dests: new Map() }));
    setSyncToken((t) => t + 1);
  }, [clearTimers]);

  const executeUserMove = useCallback(
    (orig: Key, dest: Key, promotion?: 'q' | 'r' | 'b' | 'n') => {
      const puzzle = puzzleRef.current;
      if (!puzzle || settledRef.current) return;

      const test = new Chess(chessRef.current.fen());
      let result;
      try {
        result = test.move({ from: orig as Square, to: dest as Square, promotion });
      } catch {
        setSyncToken((t) => t + 1);
        return;
      }
      if (!result) {
        setSyncToken((t) => t + 1);
        return;
      }

      const index = moveIndexRef.current;
      const expectedUci = puzzle.moves[index];
      const playedUci = `${orig}${dest}${promotion ?? ''}`;
      const isLastMove = index === puzzle.moves.length - 1;
      const correct = playedUci === expectedUci || (isLastMove && (test.isCheckmate() || puzzle.alternatives?.includes(playedUci) === true));

      if (!correct) {
        settledRef.current = true;
        clearTimers();
        const before = new Chess(chessRef.current.fen());
        const expectedMove = applyUciMove(before, expectedUci);
        playMoveSound('error');
        missedArrowRef.current = [asKey(expectedUci.slice(0, 2)), asKey(expectedUci.slice(2, 4))];
        if (hintOnFailRef.current) setHintArrow(missedArrowRef.current);
        setBoard((prev) => ({
          ...prev,
          fen: chessRef.current.fen(),
          dests: new Map(),
          locked: true,
        }));
        setSyncToken((t) => t + 1);
        recordMotifResult(puzzle.themes, false);
        if (recordMistakesRef.current) recordMistake(puzzle);
        if (ratedRef.current) ratePuzzle(puzzle, false);
        onFailedRef.current(puzzle, { expectedUci, expectedSan: expectedMove?.san ?? expectedUci });
        return;
      }

      chessRef.current = test;
      setHintArrow(null);
      const turn = colorOf(test);

      if (index + 1 >= puzzle.moves.length) {
        settledRef.current = true;
        playMoveSound('success');
        setBoard((prev) => ({
          ...prev,
          fen: test.fen(),
          turnColor: turn,
          dests: new Map(),
          lastMove: [orig, dest],
          check: test.inCheck() ? turn : false,
          locked: true,
        }));
        // With the answer shown first a solve says nothing about the player: no XP and no rating.
        const unaided = awardXpRef.current?.() ?? true;
        if (ratedRef.current && unaided) ratePuzzle(puzzle, true);
        const gain = unaided ? awardPuzzle(puzzle) : null;
        if (gain) onXpRef.current?.(gain);
        recordMotifResult(puzzle.themes, true);
        onSolvedRef.current(puzzle);
        return;
      }

      playSoundFor(test, Boolean(result.captured));
      setBoard((prev) => ({
        ...prev,
        fen: test.fen(),
        turnColor: turn,
        dests: new Map(),
        lastMove: [orig, dest],
        check: test.inCheck() ? turn : false,
        locked: true,
      }));

      schedule(() => {
        const replyUci = puzzle.moves[index + 1];
        const reply = applyUciMove(test, replyUci);
        if (!reply) return;
        moveIndexRef.current = index + 2;
        const playerTurn = colorOf(test);
        playSoundFor(test, Boolean(reply.captured));
        setBoard((prev) => ({
          ...prev,
          fen: test.fen(),
          turnColor: playerTurn,
          dests: getLegalDests(test),
          lastMove: [asKey(replyUci.slice(0, 2)), asKey(replyUci.slice(2, 4))],
          check: test.inCheck() ? playerTurn : false,
          locked: false,
        }));
      }, REPLY_DELAY_MS);
    },
    [clearTimers, schedule, playSoundFor],
  );

  const onUserMove = useCallback(
    (orig: Key, dest: Key) => {
      if (board.locked || settledRef.current) return;
      if (isPromotionMove(chessRef.current, orig as Square, dest as Square)) {
        setPendingPromotion({ from: orig, to: dest, color: colorOf(chessRef.current) });
        return;
      }
      executeUserMove(orig, dest);
    },
    [board.locked, executeUserMove],
  );

  const onSelectPromotion = useCallback(
    (piece: 'q' | 'r' | 'b' | 'n') => {
      if (!pendingPromotion) return;
      const { from, to } = pendingPromotion;
      setPendingPromotion(null);
      executeUserMove(from, to, piece);
    },
    [pendingPromotion, executeUserMove],
  );

  const onCancelPromotion = useCallback(() => {
    setPendingPromotion(null);
    setSyncToken((t) => t + 1);
  }, []);

  /** Draws the arrow of the move that was missed (after a wrong move with hintOnFail false). */
  const showHint = useCallback(() => {
    if (missedArrowRef.current) setHintArrow(missedArrowRef.current);
  }, []);

  return {
    /** Which side the player moves for in the current puzzle. */
    playerColor: board.orientation,
    /** Props for <ChessboardPanel>; add boardTheme and pieceSet. */
    boardProps: {
      fen: board.fen,
      orientation: board.orientation,
      turnColor: board.turnColor,
      dests: board.dests,
      lastMove: board.lastMove,
      check: board.check,
      hintArrow,
      viewOnly: board.locked,
      syncToken,
      pendingPromotion,
      onUserMove,
      onSelectPromotion,
      onCancelPromotion,
    },
    loadPuzzle,
    reset,
    lock,
    showHint,
  };
}
