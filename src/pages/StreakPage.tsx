import { PhoneTask } from '../components/PhoneBar';
import { useCallback, useEffect, useRef, useState } from 'react';
import ChessboardPanel from '../components/ChessboardPanel';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, StatTile } from '../components/panelUi';
import { RunEnd, RunHead } from '../components/RunPanels';
import { levelFor, loadXp } from '../utils/xp';
import { errorText } from '../utils/errorText';
import type { ShareCardSpec } from '../utils/shareCard';
import TrainerLayout from '../components/TrainerLayout';
import PageFaq from '../components/PageFaq';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import type { Puzzle } from '../types';
import { useAppearance } from '../hooks/useAppearance';
import { LadderFeed } from '../utils/ladderFeed';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { markTrainingStart, recordRunEnd, recordSolvedPuzzle } from '../utils/activity';
import {
  STREAK_LADDER,
  STREAK_SKIPS_ALLOWED,
  clearStreakRun,
  loadBestStreak,
  loadStreakRun,
  saveBestStreak,
  saveStreakRun,
  streakLadderAfter,
} from '../utils/streak';
import { setPageTitle } from '../utils/pageTitle';
import { ChallengeIntro, ChallengeResult, challengeTitle } from '../components/Challenge';
import { challengeFromAddress, newSeed, savePlayedRun, type Challenge } from '../utils/challenge';

type Phase = 'setup' | 'loading' | 'running' | 'finished';
type EndReason = 'wrong' | 'ended' | 'cleared';

interface RunResult {
  streak: number;
  best: number;
  isNewBest: boolean;
  reason: EndReason;
  /** The move that was missed, in the usual notation (only after a wrong move). */
  expectedSan: string | null;
}

/** Pause after a solved puzzle before the next one appears. */
const NEXT_PUZZLE_DELAY_MS = 450;

/** The picture for "Share": the streak, the best and the level. */
function streakCard(streak: number, best: number, isNewBest: boolean): ShareCardSpec {
  const level = levelFor(loadXp().total);
  const stats = [{ label: 'Best', value: String(best) }];
  stats.push({ label: 'Level', value: String(level.level) });
  return {
    kicker: 'Puzzle Streak',
    title: isNewBest ? 'New best!' : 'Puzzles in a row',
    big: String(streak),
    bigLabel: streak === 1 ? 'puzzle in a row' : 'puzzles in a row',
    stats,
    footer: 'Can you beat it?',
  };
}

export default function StreakPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());

  const [phase, setPhase] = useState<Phase>('setup');
  const [streak, setStreak] = useState(0);
  const [skipsLeft, setSkipsLeft] = useState(STREAK_SKIPS_ALLOWED);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsRetry, setNeedsRetry] = useState(false);

  /** The challenge of a friend, from the link (/streak?vs=...). */
  const [challenge, setChallenge] = useState<Challenge | null>(() => challengeFromAddress('streak'));
  const challengeRef = useRef(challenge);
  /** 0: a run saved before runs had a seed; it can not be sent to a friend. */
  const seedRef = useRef(0);

  const phaseRef = useRef<Phase>('setup');
  const runIdRef = useRef(0);
  const feedRef = useRef<LadderFeed | null>(null);
  const streakRef = useRef(0);
  const skipsRef = useRef(STREAK_SKIPS_ALLOWED);
  const advanceTimerRef = useRef<number | undefined>(undefined);
  const advancingRef = useRef(false);
  /** Puzzles taken from the ladder so far in this run (the next feed after a return starts there). */
  const rungRef = useRef(0);
  const puzzleRef = useRef<Puzzle | null>(null);

  const setPhaseBoth = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  /** Remembers the run in progress, so leaving the page and coming back does not lose the streak. */
  const persistRun = () => {
    // A challenge is not kept: a run of one's own that is still going stays where it was.
    if (phaseRef.current !== 'running' || challengeRef.current) return;
    saveStreakRun({
      streak: streakRef.current,
      skipsLeft: skipsRef.current,
      rung: rungRef.current,
      ...(seedRef.current ? { seed: seedRef.current } : {}),
      puzzle: puzzleRef.current,
      activeMs: Date.now() - runStartedAtRef.current,
    });
  };

  useEffect(() => {
    setPageTitle('Puzzle Streak | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'Puzzle Streak: solve chess puzzles that get harder one by one. One wrong move ends your streak.',
      );
  }, []);

  const finishRun = useCallback((reason: EndReason, info?: FailedInfo) => {
    if (phaseRef.current !== 'running') return;
    window.clearTimeout(advanceTimerRef.current);
    runIdRef.current += 1; // anything still loading belongs to a finished run
    advancingRef.current = false;
    if (!challengeRef.current) clearStreakRun();
    if (seedRef.current) savePlayedRun({ mode: 'streak', seed: seedRef.current }, streakRef.current, challengeRef.current !== null);
    const { best, isNewBest } = saveBestStreak(streakRef.current);
    // The solved puzzles were counted one by one (handleSolved); the end of the run adds the session.
    recordRunEnd('streak', reason === 'wrong' ? 1 : 0);
    setResult({
      streak: streakRef.current,
      best,
      isNewBest,
      reason,
      expectedSan: info?.expectedSan ?? null,
    });
    setAdvancing(false);
    setNeedsRetry(false);
    setPhaseBoth('finished');
  }, []);

  const handleSolved = useCallback(() => {
    if (phaseRef.current !== 'running') return;
    streakRef.current += 1;
    setStreak(streakRef.current);
    // Counted at once, so leaving in the middle of a run loses nothing.
    recordSolvedPuzzle();
    puzzleRef.current = null;
    persistRun();
    advancingRef.current = true;
    setAdvancing(true);
    const runId = runIdRef.current;
    advanceTimerRef.current = window.setTimeout(() => {
      if (runId === runIdRef.current) void showNextPuzzleRef.current();
    }, NEXT_PUZZLE_DELAY_MS);
  }, []);

  const handleFailed = useCallback(
    (_puzzle: Puzzle, info: FailedInfo) => {
      finishRun('wrong', info);
    },
    [finishRun],
  );

  const solver = usePuzzleSolver({ mode: 'streak', onSolved: handleSolved, onFailed: handleFailed, rated: true });

  /** Loads the next puzzle of this run. Safe to call again after an error. */
  const showNextPuzzle = useCallback(async () => {
    const feed = feedRef.current;
    if (!feed || phaseRef.current !== 'running') return;
    const runId = runIdRef.current;
    setNeedsRetry(false);
    setError(null);
    try {
      const next = await feed.next();
      if (runId !== runIdRef.current || phaseRef.current !== 'running') return;
      if (!next) {
        finishRun('cleared');
        return;
      }
      setPuzzle(next);
      rungRef.current += 1;
      puzzleRef.current = next;
      persistRun();
      advancingRef.current = false;
      setAdvancing(false);
      solver.loadPuzzle(next);
    } catch (err) {
      if (runId !== runIdRef.current) return;
      setError(errorText(err, 'Could not load the next puzzle.'));
      setNeedsRetry(true);
    }
  }, [finishRun, solver]);
  const runStartedAtRef = useRef(Date.now());
  const showNextPuzzleRef = useRef(showNextPuzzle);
  showNextPuzzleRef.current = showNextPuzzle;

  const startRun = useCallback(async () => {
    if (phaseRef.current === 'loading') return;
    window.clearTimeout(advanceTimerRef.current);
    runIdRef.current += 1;
    const runId = runIdRef.current;
    // Every run has a seed, so its puzzles can be sent to a friend afterwards.
    seedRef.current = challengeRef.current?.seed ?? newSeed();
    const feed = new LadderFeed({ ...STREAK_LADDER, seed: seedRef.current });
    feedRef.current = feed;
    streakRef.current = 0;
    rungRef.current = 0;
    puzzleRef.current = null;
    if (!challengeRef.current) clearStreakRun();
    skipsRef.current = STREAK_SKIPS_ALLOWED;
    setStreak(0);
    setSkipsLeft(STREAK_SKIPS_ALLOWED);
    setResult(null);
    setError(null);
    setNeedsRetry(false);
    advancingRef.current = false;
    setAdvancing(false);
    setPuzzle(null);
    solver.reset();
    setPhaseBoth('loading');
    try {
      await feed.prepare();
    } catch (err) {
      if (runId !== runIdRef.current) return;
      setError(errorText(err, 'Could not load puzzles. Check your connection.'));
      setPhaseBoth('setup');
      return;
    }
    if (runId !== runIdRef.current) return;
    runStartedAtRef.current = Date.now();
    markTrainingStart();
    setPhaseBoth('running');
    void showNextPuzzleRef.current();
  }, [solver]);

  const backToStart = useCallback(() => {
    clearStreakRun();
    window.clearTimeout(advanceTimerRef.current);
    runIdRef.current += 1;
    solver.reset();
    setPuzzle(null);
    setResult(null);
    setError(null);
    setPhaseBoth('setup');
  }, [solver]);

  const skipPuzzle = useCallback(() => {
    if (phaseRef.current !== 'running' || skipsRef.current <= 0 || advancingRef.current) return;
    skipsRef.current -= 1;
    setSkipsLeft(skipsRef.current);
    persistRun();
    playMoveSound('move');
    void showNextPuzzleRef.current();
  }, []);

  const endRun = useCallback(() => {
    solver.lock();
    finishRun('ended');
  }, [finishRun, solver]);

  useEffect(() => () => window.clearTimeout(advanceTimerRef.current), []);

  // Coming back to a run that was still going: same streak, same skips, same puzzle.
  const resumedRef = useRef(false);
  useEffect(() => {
    if (resumedRef.current) return;
    resumedRef.current = true;
    if (challengeRef.current) return;
    const saved = loadStreakRun();
    if (!saved) return;
    runIdRef.current += 1;
    feedRef.current = new LadderFeed({ ...streakLadderAfter(saved.rung), seed: saved.seed });
    seedRef.current = saved.seed ?? 0;
    streakRef.current = saved.streak;
    skipsRef.current = saved.skipsLeft;
    rungRef.current = saved.rung;
    puzzleRef.current = saved.puzzle;
    runStartedAtRef.current = Date.now() - saved.activeMs;
    markTrainingStart();
    setStreak(saved.streak);
    setSkipsLeft(saved.skipsLeft);
    setResult(null);
    setPhaseBoth('running');
    if (saved.puzzle) {
      setPuzzle(saved.puzzle);
      solver.loadPuzzle(saved.puzzle);
    } else {
      void showNextPuzzleRef.current();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Out of the challenge, to puzzles of one's own. A run of one's own that is still going is taken up again. */
  const leaveChallenge = (start: boolean) => {
    if (loadStreakRun()) {
      window.location.assign(window.location.pathname);
      return;
    }
    challengeRef.current = null;
    setChallenge(null);
    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (start) void startRun();
  };

  const best = loadBestStreak();
  const sideName = solver.playerColor === 'white' ? 'White' : 'Black';

  return (
    <TrainerLayout
      setupFirst={phase === 'setup'}
      playing={phase === 'running'}
      footer={phase === 'setup' ? <PageFaq path="/streak" collapsible /> : undefined}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={phase === 'running' && !error ? (
        <PhoneTask
          side={puzzle ? solver.playerColor : undefined}
          text={advancing ? 'Correct!' : puzzle ? `Find the best move for ${sideName}` : 'Loading the next puzzle…'}
          right={streak}
        />
      ) : undefined}
      board={
        <ChessboardPanel
          {...solver.boardProps}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
        />
      }
      panel={
        <>
          {(phase === 'setup' || phase === 'loading') && challenge && (
            <ChallengeIntro challenge={challenge} name="Puzzle Streak" loading={phase === 'loading'} error={error} onStart={() => void startRun()} onLeave={() => leaveChallenge(false)} />
          )}

          {(phase === 'setup' || phase === 'loading') && !challenge && (
            <div className={CARD_CLASS}>
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">Puzzle Streak</h2>
                <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
                  Puzzles start easy and get harder with every one you solve. How long can your streak last?
                </p>
                <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">After the run you can challenge a friend to the same puzzles.</p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5"
                >
                  {error}
                </div>
              )}

              <p className="text-sm font-semibold text-white/75 tabular-nums">
                {best > 0 ? `Your best streak: ${best}` : 'No record yet.'}
              </p>

              <button
                type="button"
                onClick={() => void startRun()}
                disabled={phase === 'loading'}
                className={PRIMARY_BUTTON_CLASS}
              >
                {phase === 'loading' ? 'Loading puzzles…' : 'Start'}
              </button>
            </div>
          )}

          {phase === 'running' && (
            <div className={CARD_CLASS}>
              <RunHead rated xpKey={`streak-${runStartedAtRef.current}`} onEnd={endRun} endLabel="End run" />
              <div className="text-center">
                <div className="text-xs font-semibold text-white/65">Current streak</div>
                <div
                  className="text-7xl font-bold tracking-tight text-[#39ff88] leading-none mt-2 tabular-nums"
                  data-testid="streak"
                >
                  {streak}
                </div>
                <div className="text-xs font-semibold text-white/60 mt-2 tabular-nums">
                  {challenge ? `To beat: ${challenge.score}` : best > 0 ? `Best: ${best}` : 'No record yet'}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <StatTile label="Puzzle rating" value={puzzle ? String(puzzle.rating) : '–'} />
                <StatTile label="You play" value={puzzle ? sideName : '–'} />
                <StatTile label="Skips left" value={String(skipsLeft)} tone={skipsLeft > 0 ? 'good' : undefined} />
              </div>

              <p className="text-center text-sm font-semibold text-white/80" aria-live="polite" data-testid="status">
                {error
                  ? ''
                  : advancing
                    ? 'Correct!'
                    : puzzle
                      ? `Find the best move for ${sideName}`
                      : 'Loading the next puzzle…'}
              </p>

              {error && (
                <div
                  role="alert"
                  className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5 flex flex-col gap-2"
                >
                  <span>{error}</span>
                  {needsRetry && (
                    <button type="button" onClick={() => void showNextPuzzle()} className={SECONDARY_BUTTON_CLASS}>
                      Try again
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={skipPuzzle}
                disabled={skipsLeft <= 0 || advancing || !puzzle}
                className={SECONDARY_BUTTON_CLASS}
              >
                {skipsLeft > 0 ? 'Skip this puzzle' : 'No skips left'}
              </button>
            </div>
          )}

          {phase === 'finished' && result && (
            <RunEnd
              title={challenge ? challengeTitle(result.streak, challenge.score) : result.reason === 'wrong' ? 'Streak over' : result.reason === 'cleared' ? 'You solved them all!' : 'Run ended'}
              score={result.streak}
              scoreTestId="final-streak"
              label={result.streak === 1 ? 'puzzle in a row' : 'puzzles in a row'}
              isNewBest={result.isNewBest}
              toBeat={challenge ? undefined : { mine: result.streak, best: result.best }}
              xpKey={`streak-${runStartedAtRef.current}`}
              rated
              path="/streak"
              onAgain={() => (challenge ? leaveChallenge(true) : void startRun())}
              againLabel={challenge ? 'Play new puzzles' : undefined}
              back={challenge ? undefined : { label: 'Back', onClick: backToStart }}
              challenge={!challenge && result.streak > 0 && seedRef.current ? { mode: 'streak', seed: seedRef.current, score: result.streak } : undefined}
              share={
                result.streak > 0 && !challenge
                  ? {
                      text: `I solved ${result.streak} ${result.streak === 1 ? 'puzzle' : 'puzzles'} in a row in Puzzle Streak. Can you beat it? https://www.chesstacticsguide.com/streak`,
                      card: streakCard(result.streak, result.best, result.isNewBest),
                    }
                  : undefined
              }
            >
              {challenge && <ChallengeResult challenge={challenge} mine={result.streak} />}
              {!result.isNewBest && !challenge && <p className="text-sm font-semibold text-white/75 tabular-nums">{`Your best streak: ${result.best}`}</p>}
              {result.expectedSan && (
                <p className="text-sm font-semibold text-white/80" data-testid="expected-move">
                  The best move was <span className="text-[#39ff88]">{result.expectedSan}</span> (shown on the board).
                </p>
              )}
            </RunEnd>
          )}
        </>
      }
    />
  );
}
