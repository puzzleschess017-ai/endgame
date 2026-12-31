import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import type { Key } from 'chessground/types';
import ChessboardPanel, { type PendingPromotion } from './components/ChessboardPanel';
import SavedSets from './components/SavedSets';
import SettingsPanel from './components/SettingsPanel';
import TrainerLayout from './components/TrainerLayout';
import { ratePuzzle } from './utils/rating';
import { awardPuzzle } from './utils/xp';
import { errorText } from './utils/errorText';
import PageFaq from './components/PageFaq';
import { CARD_CLASS } from './components/panelUi';
import { EMPTY_FEN } from './utils/blindfold';
import TrainingSidebar from './components/TrainingSidebar';
import type {
  CycleResult,
  Puzzle,
  TrainingConfig,
  TrainingSession,
} from './types';
import {
  applyUciMove,
  getLegalDests,
  isPromotionMove,
  loadSessionFromStorage,
  saveSessionToStorage,
} from './utils/chessHelpers';
import { useAppearance } from './hooks/useAppearance';
import { authHeaders, useAuth } from './auth';
import { ACCESS, checkWoodpecker, defaultWoodpecker, ALL_DIFFICULTIES } from './utils/access';
import { playMoveSound } from './utils/sound';
import { recordFinishedCycles } from './utils/woodpeckerHistory';
import { markTrialUsed, trialUsed } from './utils/guestTrial';
import { nextCycle, resumeAfterReview, reviewSession, trimOldAttempts, type ReviewItem } from './utils/review';
import { deleteSet, isSaved, keepPlace, listSavedSets, loadSavedSets, playedFurther, puzzleIds, saveSet, setOf, toSession, type SavedSet } from './utils/savedSets';
import { useSyncVersion } from './sync';
import { readSavedUsername } from './utils/profile';
import { previewFen } from './utils/preview';
import { PhoneTask } from './components/PhoneBar';
import { setPageTitle } from './utils/pageTitle';
import { recordMotifResult } from './utils/motifStats';
import { recordMistake } from './utils/mistakeReview';
import { isMotif } from './utils/motifs';
import { SIGNING_OUT_EVENT } from './utils/signOut';
import { solutionPositions, analysisLink } from './utils/solution';


interface BoardState {
  fen: string;
  playerColor: 'white' | 'black';
  turnColor: 'white' | 'black';
  dests: Map<Key, Key[]>;
  lastMove?: [Key, Key];
  check: 'white' | 'black' | false;
  locked: boolean;
}

const SAVE_INTERVAL_MS = 5000;

export default function App() {
  const [username] = useState<string>(() => readSavedUsername());

  const { tier } = useAuth();
  // /woodpecker?motif=pin (the Dashboard's "Train this motif") opens the setup with that motif chosen.
  const [config, setConfig] = useState<TrainingConfig>(() => {
    const base = defaultWoodpecker(tier);
    const query = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const asked = query?.get('motif') ?? null;
    if (!isMotif(asked)) return base;
    const withMotif: TrainingConfig = { ...base, puzzleMode: 'classic', motif: asked };
    // The Dashboard's motif drills also pass the difficulty (only one this tier may use is taken).
    const difficulty = query?.get('difficulty');
    const chosen = ALL_DIFFICULTIES.find((d) => d === difficulty);
    return chosen && checkWoodpecker(tier, { ...withMotif, difficulty: chosen }).ok ? { ...withMotif, difficulty: chosen } : withMotif;
  });
  const [session, setSession] = useState<TrainingSession | null>(() => loadSessionFromStorage());
  const [appearance, setAppearance] = useAppearance();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncToken, setSyncToken] = useState(0);
  const [hintArrow, setHintArrow] = useState<[Key, Key] | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'idle' | 'continue' | 'error' | 'solved' | 'hint';
    message: string;
  }>({ type: 'idle', message: 'Find the best move' });

  // The player stopped the clock; the board is covered so the time stays honest.
  const [paused, setPaused] = useState(false);
  // The line of a missed puzzle, being looked through: how many of its moves are on the board. The clock stops.
  const [solutionStep, setSolutionStep] = useState<number | null>(null);
  // The puzzle already written down as missed, so it is not counted twice.
  const missRecordedRef = useRef('');

  // "Start training" on Home (?start=1): until the first puzzle is there, neither the setup nor its sample position is
  // shown, because they would only flash by.
  const [autoStarting, setAutoStarting] = useState(
    () =>
      tier === 'guest' && !session && !trialUsed('woodpecker') && new URLSearchParams(window.location.search).get('start') === '1',
  );
  const firstPreview = autoStarting ? EMPTY_FEN : previewFen('woodpecker');
  const [boardState, setBoardState] = useState<BoardState>({
    fen: firstPreview,
    playerColor: 'white',
    turnColor: 'white',
    dests: new Map(),
    check: false,
    locked: true,
  });

  const chessRef = useRef<Chess>(new Chess(previewFen('woodpecker')));
  const moveIndexRef = useRef<number>(1);
  const timersRef = useRef<number[]>([]);
  const lastTickRef = useRef<number>(Date.now());
  const sessionRef = useRef<TrainingSession | null>(session);
  sessionRef.current = session;

  const clearScheduledTimeouts = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  // Signing out (here or in another tab) closes the choices that need an account.
  useEffect(() => {
    if (!checkWoodpecker(tier, config).ok) setConfig((c) => ({ ...defaultWoodpecker(tier), ...(c.motif ? { motif: c.motif } : {}) }));
  }, [tier, config]);

  // The tab title: the server writes it for the first page load, and a click from another page does not load it again.
  useEffect(() => {
    setPageTitle('Woodpecker Method Online: Free Chess Puzzles | Chess Tactics Guide');
  }, []);

  // Persist the session when it changes. The timer changes it twice a second, and writing the whole session
  // (all puzzles) that often costs more than it is worth, so timer-only changes are saved at most every 5 s.
  // The last state is also written when the tab is hidden or closed, and when the visitor signs out.
  const lastSaveRef = useRef(0);
  const saveTimeoutRef = useRef<number | null>(null);
  useEffect(() => {
    const flush = () => {
      if (saveTimeoutRef.current !== null) {
        window.clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
      lastSaveRef.current = Date.now();
      saveSessionToStorage(sessionRef.current);
    };
    const wait = SAVE_INTERVAL_MS - (Date.now() - lastSaveRef.current);
    if (wait <= 0) flush();
    else if (saveTimeoutRef.current === null) saveTimeoutRef.current = window.setTimeout(flush, wait);
  }, [session]);
  useEffect(() => {
    const flush = () => saveSessionToStorage(sessionRef.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener(SIGNING_OUT_EVENT, flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener(SIGNING_OUT_EVENT, flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, []);

  // A guest's trial is one set: once its first cycle is done no new set can be started, but this one goes on to its
  // second cycle. Seeing the time drop is what the method is about; the free account is asked for after that.
  const [trialDone, setTrialDone] = useState(() => trialUsed('woodpecker'));
  useEffect(() => {
    if (tier === 'guest' && session && session.cycleResults.length > 0 && !trialDone) {
      markTrialUsed('woodpecker');
      setTrialDone(true);
    }
  }, [tier, session?.cycleResults.length, trialDone]);

  // Home shows Woodpecker progress, so every finished cycle is also written to the long-term history.
  useEffect(() => {
    recordFinishedCycles(session);
  }, [session?.id, session?.cycleResults.length]);

  useEffect(() => {
    const handleUnload = () => {
      saveSessionToStorage(sessionRef.current);
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, []);

  // Live training timer (only active once inside the training workspace)
  useEffect(() => {
    if (!session || session.status !== 'training' || paused || solutionStep !== null) return;
    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      // The clock stops while the tab is hidden (another tab, a minimised window): browsers keep running the
      // interval about once a second in the background, which would add time nobody spent on the puzzle.
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (delta <= 0 || delta > 5000) return;

      setSession((prev) => {
        if (!prev || prev.status !== 'training') return prev;
        return {
          ...prev,
          cycleElapsedMs: prev.cycleElapsedMs + delta,
          puzzleElapsedMs: prev.puzzleElapsedMs + delta,
        };
      });
    }, 500);

    return () => window.clearInterval(interval);
  }, [
    session?.status,
    session?.id,
    session?.currentCycle,
    session?.currentPuzzleIndex,
    paused,
    solutionStep !== null,
  ]);

  // Load current puzzle onto the chessboard when puzzle index, cycle, or auth view changes
  const currentPuzzle: Puzzle | null =
    session && session.puzzles[session.currentPuzzleIndex]
      ? session.puzzles[session.currentPuzzleIndex]
      : null;

  useEffect(() => {
    clearScheduledTimeouts();
    setPendingPromotion(null);
    setHintArrow(null);
    setPaused(false);
    setSolutionStep(null);

    if (!session || session.status !== 'training' || !currentPuzzle) {
      if (!session && !autoStarting) {
        const preview = previewFen('woodpecker');
        chessRef.current = new Chess(preview);
        setBoardState({
          fen: preview,
          playerColor: 'white',
          turnColor: 'white',
          dests: new Map(),
          lastMove: undefined,
          check: false,
          locked: true,
        });
      }
      return;
    }

    const initialChess = new Chess(currentPuzzle.fen);
    chessRef.current = initialChess;
    moveIndexRef.current = 1;

    const setupTurn = initialChess.turn() === 'w' ? 'white' : 'black';
    const expectedPlayerColor = setupTurn === 'white' ? 'black' : 'white';

    setFeedback({
      type: 'idle',
      message: `Find the best move for ${expectedPlayerColor === 'white' ? 'White' : 'Black'}`,
    });

    setBoardState({
      fen: currentPuzzle.fen,
      playerColor: expectedPlayerColor,
      turnColor: setupTurn,
      dests: new Map(),
      lastMove: undefined,
      check: initialChess.inCheck() ? setupTurn : false,
      locked: true,
    });

    scheduleTimeout(() => {
      const setupUci = currentPuzzle.moves[0];
      const moveResult = applyUciMove(initialChess, setupUci);
      if (!moveResult) return;

      const nextTurn = initialChess.turn() === 'w' ? 'white' : 'black';
      setBoardState({
        fen: initialChess.fen(),
        playerColor: nextTurn,
        turnColor: nextTurn,
        dests: getLegalDests(initialChess),
        lastMove: [setupUci.slice(0, 2) as Key, setupUci.slice(2, 4) as Key],
        check: initialChess.inCheck() ? nextTurn : false,
        locked: false,
      });

      if (initialChess.inCheck()) {
        playMoveSound('check');
      } else if (moveResult.captured) {
        playMoveSound('capture');
      } else {
        playMoveSound('move');
      }
    }, 200);

    return () => {
      clearScheduledTimeouts();
    };
  }, [
    session?.id,
    session?.status,
    session?.currentCycle,
    session?.currentPuzzleIndex,
    currentPuzzle,
    clearScheduledTimeouts,
    autoStarting,
  ]);

  const startNextCycle = useCallback(() => {
    clearScheduledTimeouts();
    setSession((prev) => (prev ? nextCycle(prev) : prev));
  }, [clearScheduledTimeouts]);

  const advanceToNextPuzzle = useCallback(
    (overrideCounts?: { correct: number; incorrect: number }) => {
      clearScheduledTimeouts();
      setSession((prev) => {
        if (!prev) return prev;
        const correct = overrideCounts ? overrideCounts.correct : prev.cycleCorrect;
        const incorrect = overrideCounts ? overrideCounts.incorrect : prev.cycleIncorrect;
        const nextIndex = prev.currentPuzzleIndex + 1;
        const done = prev.puzzles[prev.currentPuzzleIndex];
        const attempts = done
          ? [
              ...(prev.cycleAttempts ?? []),
              { id: done.puzzleId, failed: prev.currentPuzzleFailed, ms: Math.max(0, Math.round(prev.puzzleElapsedMs)) },
            ]
          : (prev.cycleAttempts ?? []);

        if (nextIndex < prev.puzzles.length) {
          return {
            ...prev,
            cycleAttempts: attempts,
            currentPuzzleIndex: nextIndex,
            puzzleElapsedMs: 0,
            currentPuzzleFailed: false,
          };
        }

        const total = prev.puzzles.length;
        const accuracy = total > 0 ? (correct / total) * 100 : 0;
        const cycleResult: CycleResult = {
          cycleNumber: prev.currentCycle,
          correct,
          incorrect,
          totalTimeMs: prev.cycleElapsedMs,
          accuracy,
          completedAt: Date.now(),
          attempts,
        };
        const updatedResults = trimOldAttempts([...prev.cycleResults, cycleResult]);
        const isFinalCycle = prev.currentCycle >= prev.config.totalCycles;

        return {
          ...prev,
          cycleCorrect: correct,
          cycleIncorrect: incorrect,
          cycleResults: updatedResults,
          cycleAttempts: [],
          status: isFinalCycle ? 'all_complete' : 'cycle_complete',
        };
      });
    },
    [clearScheduledTimeouts]
  );

  const recordMiss = useCallback((s: TrainingSession, puzzle: Puzzle) => {
    const key = `${s.id}:${s.currentCycle}:${s.currentPuzzleIndex}`;
    if (missRecordedRef.current === key) return;
    missRecordedRef.current = key;
    recordMotifResult(puzzle.themes, false);
    // Missed (a wrong move, the hint or the solution): it also comes back in Review.
    recordMistake(puzzle);
  }, []);

  const executeUserMove = useCallback(
    (orig: Key, dest: Key, promotion?: 'q' | 'r' | 'b' | 'n') => {
      if (!session || session.status !== 'training' || !currentPuzzle) return;

      const testChess = new Chess(chessRef.current.fen());
      let moveResult;
      try {
        moveResult = testChess.move({
          from: orig as Square,
          to: dest as Square,
          promotion,
        });
      } catch {
        setSyncToken((t) => t + 1);
        return;
      }

      if (!moveResult) {
        setSyncToken((t) => t + 1);
        return;
      }

      const mIdx = moveIndexRef.current;
      const expectedUci = currentPuzzle.moves[mIdx];
      const playedUci = `${orig}${dest}${promotion ?? ''}`;
      const isLastMove = mIdx === currentPuzzle.moves.length - 1;
      const isCorrect =
        playedUci === expectedUci || (isLastMove && (testChess.isCheckmate() || currentPuzzle.alternatives?.includes(playedUci) === true));

      if (!isCorrect) {
        playMoveSound('error');
        setFeedback({
          type: 'error',
          message: 'Incorrect move — try again',
        });
        // The rating counts the first try only: a second miss, or the puzzle in a later cycle, changes nothing.
        ratePuzzle(currentPuzzle, false);

        setSession((prev) => {
          if (!prev || prev.currentPuzzleFailed) return prev;
          return {
            ...prev,
            cycleIncorrect: prev.cycleIncorrect + 1,
            currentPuzzleFailed: true,
          };
        });

        setBoardState((prev) => ({ ...prev, locked: true }));
        scheduleTimeout(() => {
          const validChess = chessRef.current;
          const playerCol = validChess.turn() === 'w' ? 'white' : 'black';
          setBoardState((prev) => ({
            ...prev,
            fen: validChess.fen(),
            turnColor: playerCol,
            dests: getLegalDests(validChess),
            check: validChess.inCheck() ? playerCol : false,
            locked: false,
          }));
          setSyncToken((t) => t + 1);
        }, 250);
        return;
      }

      // Move is correct!
      chessRef.current = testChess;
      setHintArrow(null);

      if (mIdx + 1 >= currentPuzzle.moves.length) {
        playMoveSound('success');
        const oppColor = testChess.turn() === 'w' ? 'white' : 'black';
        setBoardState((prev) => ({
          ...prev,
          fen: testChess.fen(),
          turnColor: oppColor,
          dests: new Map(),
          lastMove: [orig, dest],
          check: testChess.inCheck() ? oppColor : false,
          locked: true,
        }));
        setFeedback({ type: 'solved', message: 'Puzzle solved' });
        // A missed puzzle stays on the board, so the line can be looked through before going on.
        if (session.currentPuzzleFailed) {
          recordMiss(session, currentPuzzle);
          setSolutionStep(currentPuzzle.moves.length);
          return;
        }
        // XP only for a puzzle solved without a mistake or the hint arrow.
        ratePuzzle(currentPuzzle, true);
        awardPuzzle(currentPuzzle);
        recordMotifResult(currentPuzzle.themes, true);

        const nextCorrect = session.cycleCorrect + 1;
        const nextIncorrect = session.cycleIncorrect;

        setSession((prev) => (prev ? { ...prev, cycleCorrect: prev.cycleCorrect + 1 } : prev));

        // The same pause as Puzzle Streak (NEXT_PUZZLE_DELAY_MS), so both modes feel equally quick.
        scheduleTimeout(() => {
          advanceToNextPuzzle({ correct: nextCorrect, incorrect: nextIncorrect });
        }, 450);
        return;
      }

      if (testChess.inCheck()) {
        playMoveSound('check');
      } else if (moveResult.captured) {
        playMoveSound('capture');
      } else {
        playMoveSound('move');
      }

      const oppTurn = testChess.turn() === 'w' ? 'white' : 'black';
      setBoardState((prev) => ({
        ...prev,
        fen: testChess.fen(),
        turnColor: oppTurn,
        dests: new Map(),
        lastMove: [orig, dest],
        check: testChess.inCheck() ? oppTurn : false,
        locked: true,
      }));
      setFeedback({ type: 'continue', message: 'Best move — continue the sequence' });

      scheduleTimeout(() => {
        const oppUci = currentPuzzle.moves[mIdx + 1];
        const oppResult = applyUciMove(testChess, oppUci);
        if (!oppResult) return;

        moveIndexRef.current = mIdx + 2;
        const playerTurn = testChess.turn() === 'w' ? 'white' : 'black';

        if (testChess.inCheck()) {
          playMoveSound('check');
        } else if (oppResult.captured) {
          playMoveSound('capture');
        } else {
          playMoveSound('move');
        }

        setBoardState((prev) => ({
          ...prev,
          fen: testChess.fen(),
          turnColor: playerTurn,
          dests: getLegalDests(testChess),
          lastMove: [oppUci.slice(0, 2) as Key, oppUci.slice(2, 4) as Key],
          check: testChess.inCheck() ? playerTurn : false,
          locked: false,
        }));
        setFeedback({
          type: 'idle',
          message: `Your turn (${playerTurn === 'white' ? 'White' : 'Black'})`,
        });
      }, 280);
    },
    [session, currentPuzzle, scheduleTimeout, advanceToNextPuzzle, recordMiss]
  );

  const handleUserMoveLatest = (orig: Key, dest: Key) => {
      if (boardState.locked || !session || session.status !== 'training') return;
      if (isPromotionMove(chessRef.current, orig as Square, dest as Square)) {
        const promoColor = chessRef.current.turn() === 'w' ? 'white' : 'black';
        setPendingPromotion({
          from: orig,
          to: dest,
          color: promoColor,
        });
        return;
      }
      executeUserMove(orig, dest);
  };
  const handleUserMoveRef = useRef(handleUserMoveLatest);
  handleUserMoveRef.current = handleUserMoveLatest;
  const handleUserMove = useCallback((orig: Key, dest: Key) => handleUserMoveRef.current(orig, dest), []);

  // Through a ref, like handleUserMove: executeUserMove changes with every tick of the clock (twice a second), and a
  // new function would make the board render again each time, which can make a piece's move less smooth on a phone.
  const selectPromotionLatest = (piece: 'q' | 'r' | 'b' | 'n') => {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    setPendingPromotion(null);
    executeUserMove(from, to, piece);
  };
  const selectPromotionRef = useRef(selectPromotionLatest);
  selectPromotionRef.current = selectPromotionLatest;
  const handleSelectPromotion = useCallback((piece: 'q' | 'r' | 'b' | 'n') => selectPromotionRef.current(piece), []);

  const handleCancelPromotion = useCallback(() => {
    setPendingPromotion(null);
    setSyncToken((t) => t + 1);
  }, []);

  const handleRequestHint = useCallback(() => {
    if (!currentPuzzle || !session || session.status !== 'training') return;
    const expected = currentPuzzle.moves[moveIndexRef.current];
    if (!expected || expected.length < 4) return;
    setHintArrow([expected.slice(0, 2) as Key, expected.slice(2, 4) as Key]);

    // Using the hint means the puzzle was not solved unaided, so it counts as
    // incorrect (once per puzzle), exactly like a wrong move does.
    ratePuzzle(currentPuzzle, false);
    setSession((prev) => {
      if (!prev || prev.currentPuzzleFailed) return prev;
      return {
        ...prev,
        cycleIncorrect: prev.cycleIncorrect + 1,
        currentPuzzleFailed: true,
      };
    });
    setFeedback((prev) =>
      prev.type === 'error' || prev.type === 'solved'
        ? prev
        : { type: 'hint', message: 'Hint used — this puzzle counts as incorrect' },
    );
  }, [currentPuzzle, session]);

  /** Puts the position after `step` moves of the puzzle's line on the board. */
  const showSolutionStep = useCallback(
    (step: number) => {
      if (!currentPuzzle) return;
      const positions = solutionPositions(currentPuzzle);
      const at = Math.max(1, Math.min(positions.length - 1, step));
      const { fen, lastMove, turnColor, check } = positions[at];
      setSolutionStep(at);
      setBoardState((prev) => ({ ...prev, fen, lastMove, turnColor, check: check ? turnColor : false, dests: new Map(), locked: true }));
      setSyncToken((t) => t + 1);
    },
    [currentPuzzle],
  );

  /** "Show solution" after a mistake: the rest of the line plays by itself, then it can be stepped through. */
  const handleShowSolution = useCallback(() => {
    if (!currentPuzzle || !session || session.status !== 'training' || !session.currentPuzzleFailed) return;
    clearScheduledTimeouts();
    setPendingPromotion(null);
    setHintArrow(null);
    recordMiss(session, currentPuzzle);
    setFeedback({ type: 'hint', message: 'This is the solution' });
    const from = moveIndexRef.current;
    showSolutionStep(from);
    for (let step = from + 1; step <= currentPuzzle.moves.length; step++) {
      scheduleTimeout(() => {
        showSolutionStep(step);
        playMoveSound('move');
      }, (step - from) * 700);
    }
  }, [currentPuzzle, session, clearScheduledTimeouts, recordMiss, showSolutionStep, scheduleTimeout]);

  const handleSolutionStep = useCallback(
    (step: number) => {
      clearScheduledTimeouts();
      showSolutionStep(step);
    },
    [clearScheduledTimeouts, showSolutionStep],
  );

  const handleNextPuzzle = useCallback(() => {
    // Skipping a puzzle after a wrong move is a miss too.
    if (session?.currentPuzzleFailed && currentPuzzle) recordMiss(session, currentPuzzle);
    advanceToNextPuzzle();
  }, [session, currentPuzzle, recordMiss, advanceToNextPuzzle]);

  const handleStartTraining = useCallback(async () => {
    const allowed = checkWoodpecker(tier, config);
    if (!allowed.ok) {
      setLoadError(allowed.reason);
      return;
    }
    if (tier === 'guest' && trialUsed('woodpecker')) {
      setTrialDone(true);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        count: String(config.puzzleCount),
        difficulty: config.difficulty,
        mode: config.puzzleMode ?? 'endgame',
      });
      if (config.motif) params.set('motif', config.motif);
      const res = await fetch(`/api/puzzles/sample?${params.toString()}`, { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load puzzles. Check your connection.');
      }
      if (!Array.isArray(data.puzzles) || data.puzzles.length === 0) {
        throw new Error('Could not load puzzles. Check your connection.');
      }

      const newSession: TrainingSession = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()),
        config: { ...config },
        puzzles: data.puzzles,
        currentCycle: 1,
        currentPuzzleIndex: 0,
        cycleCorrect: 0,
        cycleIncorrect: 0,
        cycleElapsedMs: 0,
        puzzleElapsedMs: 0,
        currentPuzzleFailed: false,
        status: 'training',
        cycleResults: [],
        cycleAttempts: [],
      };
      setSession(newSession);
    } catch (err) {
      setLoadError(errorText(err, 'Could not load puzzles. Check your connection.'));
    } finally {
      setLoading(false);
    }
  }, [config, tier]);

  // ---- Saved sets (Premium) ----

  const syncVersion = useSyncVersion();
  const [setsVersion, setSetsVersion] = useState(0);
  const noteSets = useCallback(() => setSetsVersion((v) => v + 1), []);
  const [opening, setOpening] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const savedSets = useMemo(() => listSavedSets(), [syncVersion, setsVersion]);
  const saved = useMemo(() => isSaved(session), [session?.id, syncVersion, setsVersion]);

  // The place of a saved set goes to the account at the end of a cycle, now and then while playing, and when the page is left.
  useEffect(() => {
    if (session && (session.status !== 'training' || session.currentPuzzleIndex % 5 === 0)) keepPlace(session);
  }, [session?.id, session?.status, session?.currentCycle, session?.currentPuzzleIndex]);
  useEffect(() => {
    const keep = () => {
      if (document.visibilityState === 'hidden') keepPlace(sessionRef.current);
    };
    document.addEventListener('visibilitychange', keep);
    return () => {
      document.removeEventListener('visibilitychange', keep);
      keepPlace(sessionRef.current);
    };
  }, []);
  // Played further on another device: it goes on from there.
  useEffect(() => {
    setSession((prev) => (prev ? (playedFurther(prev, loadSavedSets()) ?? prev) : prev));
  }, [syncVersion]);

  const handleOpenSet = useCallback(async (set: SavedSet) => {
    setOpening(set.id);
    setLoadError(null);
    try {
      if (typeof set.puzzles !== 'string') {
        setSession(toSession(set, set.puzzles));
        return;
      }
      const ids = puzzleIds(set);
      const res = await fetch('/api/puzzles/set', { method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) });
      const data = (await res.json()) as { puzzles?: Puzzle[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not load puzzles. Check your connection.');
      if (!Array.isArray(data.puzzles) || data.puzzles.length === 0) throw new Error('Could not load puzzles. Check your connection.');
      // A puzzle that is no longer in the database is left out, and with it what was noted about single puzzles.
      const whole = data.puzzles.length === ids.length;
      setSession(toSession(whole ? set : { ...set, done: '', last: undefined }, data.puzzles));
    } catch (err) {
      setLoadError(errorText(err, 'Could not load puzzles. Check your connection.'));
    } finally {
      setOpening(null);
    }
  }, []);

  const handleResetSession = useCallback(() => {
    setSaveError(null);
    clearScheduledTimeouts();
    setPendingPromotion(null);
    setHintArrow(null);
    setSession(null);
    saveSessionToStorage(null);
  }, [clearScheduledTimeouts]);

  const handleSaveSet = useCallback(() => {
    const current = sessionRef.current;
    if (!current) return;
    // What another device played further stays.
    const further = playedFurther(setOf(current) ?? current, loadSavedSets()) !== null;
    if (!further && !saveSet(current)) {
      setSaveError('There is no room for more saved sets. Delete one first.');
      return;
    }
    noteSets();
    handleResetSession();
  }, [handleResetSession, noteSets]);

  const handleRepeatSameSet = useCallback(() => {
    clearScheduledTimeouts();
    const again = (prev: TrainingSession): TrainingSession => {
      return {
        ...prev,
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()),
        currentCycle: 1,
        currentPuzzleIndex: 0,
        cycleCorrect: 0,
        cycleIncorrect: 0,
        cycleElapsedMs: 0,
        puzzleElapsedMs: 0,
        currentPuzzleFailed: false,
        status: 'training',
        cycleResults: [],
        cycleAttempts: [],
      };
    };
    const before = sessionRef.current;
    if (!before) return;
    const next = again(before);
    // A saved set stays saved: it is the same set from the start (under a new id, which its cycles are counted by).
    if (isSaved(before)) {
      deleteSet(before.id);
      saveSet(next);
      noteSets();
    }
    setSession(next);
  }, [clearScheduledTimeouts, noteSets]);

  /**
   * "Practise these": one cycle with only the missed and the slowest puzzles of the cycle that just ended. The
   * run it started from waits (as it is) and comes back afterwards; a review started from a review keeps
   * pointing at that same run.
   */
  // /woodpecker?motif=fork&start=1 (the Dashboard's motif drills) starts the set at once, unless a set is running. For a
  // guest ?start=1 alone does it too: "Start training" on Home opens the first puzzle, not a page of settings.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || typeof window === 'undefined') return;
    autoStarted.current = true;
    const query = new URLSearchParams(window.location.search);
    if (query.get('start') !== '1') return;
    window.history.replaceState(null, '', window.location.pathname);
    if (!sessionRef.current && (config.motif || tier === 'guest')) void handleStartTraining().finally(() => setAutoStarting(false));
  }, [config.motif, tier, handleStartTraining]);

  const handleStartReview = useCallback(
    (items: ReviewItem[]) => {
      if (!session || items.length === 0) return;
      clearScheduledTimeouts();
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
      setSession(reviewSession(session, items, id, session.resume ?? (session.review ? undefined : session)));
    },
    [session, clearScheduledTimeouts],
  );

  /** Back to the run a review came from: straight into its next cycle (startNext), or as it was left. */
  const handleResumeAfterReview = useCallback(
    (startNext: boolean) => {
      if (!session) return;
      const back = resumeAfterReview(session, startNext);
      if (!back) return;
      clearScheduledTimeouts();
      setPendingPromotion(null);
      setHintArrow(null);
      setSession(back);
    },
    [session, clearScheduledTimeouts],
  );

  return (
    <TrainerLayout
      setupFirst={(!session || !currentPuzzle) && !autoStarting}
      playing={session?.status === 'training'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={(!session || !currentPuzzle) && !autoStarting ? <PageFaq path="/woodpecker" collapsible /> : undefined}
      // On a phone the panel is under the board: who is to move is said above it too.
      phoneBar={
        session?.status === 'training' && currentPuzzle ? (
          <PhoneTask
            side={boardState.playerColor}
            text={feedback.message || `Find the best move for ${boardState.playerColor === 'white' ? 'White' : 'Black'}`}
            right={`${session.currentPuzzleIndex + 1}/${session.puzzles.length}`}
          />
        ) : autoStarting ? (
          <PhoneTask text="Loading puzzles…" />
        ) : undefined
      }
      board={
        <div className="relative">
          <ChessboardPanel
            fen={boardState.fen}
            orientation={boardState.playerColor}
            turnColor={boardState.turnColor}
            dests={boardState.dests}
            lastMove={boardState.lastMove}
            check={boardState.check}
            hintArrow={hintArrow}
            viewOnly={boardState.locked || !session || session.status !== 'training'}
            syncToken={syncToken}
            boardTheme={appearance.boardTheme}
            pieceSet={appearance.pieceSet}
            onUserMove={handleUserMove}
            pendingPromotion={pendingPromotion}
            onSelectPromotion={handleSelectPromotion}
            onCancelPromotion={handleCancelPromotion}
          />
          {paused && session?.status === 'training' && (
            <div className="absolute inset-0 z-40 rounded-xl bg-[#0d0d0d] border border-white/10 flex flex-col items-center justify-center gap-3 text-center p-4" data-testid="paused">
              <div className="text-xl font-bold text-white">Paused</div>
              <div className="text-sm font-medium text-white/75">The clock is stopped</div>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="min-h-[44px] rounded-xl bg-[#39ff88] hover:bg-[#5cff9d] px-6 text-sm font-bold text-[#0d0d0d] cursor-pointer"
              >
                Resume
              </button>
            </div>
          )}
        </div>
      }
      panel={
        <>
          {autoStarting && (!session || !currentPuzzle) ? (
            <div className={CARD_CLASS} role="status" data-testid="auto-start">
              <p className="py-10 text-center text-sm font-semibold text-white/75">Loading puzzles…</p>
            </div>
          ) : !session || !currentPuzzle ? (
            <SettingsPanel
              config={config}
              onChange={setConfig}
              onStart={handleStartTraining}
              loading={loading}
              error={loadError}
              tier={tier}
              trialUsed={trialDone}
            >
              <SavedSets
                sets={savedSets}
                opening={opening}
                onOpen={(set) => void handleOpenSet(set)}
                onDelete={(id) => {
                  deleteSet(id);
                  noteSets();
                }}
              />
            </SettingsPanel>
          ) : (
            <TrainingSidebar
              session={session}
              currentPuzzle={currentPuzzle}
              playerColor={boardState.playerColor}
              feedback={feedback}
              hintActive={Boolean(hintArrow)}
              onRequestHint={handleRequestHint}
              onNextPuzzle={handleNextPuzzle}
              paused={paused}
              onTogglePause={() => setPaused((p) => !p)}
              solutionStep={solutionStep}
              onShowSolution={handleShowSolution}
              onSolutionStep={handleSolutionStep}
              analysisHref={solutionStep !== null ? analysisLink(currentPuzzle) : ''}
              onResetSession={handleResetSession}
              // A set that is saved keeps its place also after Premium.
              onSaveSet={(ACCESS[tier].woodpecker.save || saved) && setOf(session) ? handleSaveSet : undefined}
              saved={saved}
              saveError={saveError}
              onStartNextCycleNow={startNextCycle}
              onRepeatSameSet={handleRepeatSameSet}
              onStartReview={handleStartReview}
              onResumeAfterReview={handleResumeAfterReview}
              guest={tier === 'guest'}
            />
          )}
        </>
      }
    />
  );
}
