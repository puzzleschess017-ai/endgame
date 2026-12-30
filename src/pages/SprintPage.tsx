import { PhoneTask } from '../components/PhoneBar';
import { useCallback, useEffect, useRef, useState } from 'react';
import ChessboardPanel from '../components/ChessboardPanel';
import {
  CARD_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  StatTile,
} from '../components/panelUi';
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
import { recordActivity } from '../utils/activity';
import {
  SPRINT_DURATIONS,
  SPRINT_LADDER,
  SPRINT_PENALTY_MS,
  comboBonus,
  formatClock,
  nextComboStep,
  previousComboStep,
  loadSprintBests,
  saveSprintBest,
  type SprintMinutes,
  runAccuracy,
} from '../utils/sprint';
import { setPageTitle } from '../utils/pageTitle';
import { ChallengeIntro, ChallengeResult, challengeTitle } from '../components/Challenge';
import { challengeFromAddress, newSeed, savePlayedRun, type Challenge } from '../utils/challenge';

type Phase = 'setup' | 'loading' | 'running' | 'finished';

interface RunResult {
  minutes: SprintMinutes;
  solved: number;
  wrong: number;
  accuracy: number;
  best: number;
  isNewBest: boolean;
}

/** Pause after a solved puzzle, and after a wrong one (long enough to see the right move; the clock keeps running). */
const NEXT_AFTER_SOLVED_MS = 200;
const NEXT_AFTER_WRONG_MS = 800;

/** The picture for "Share": puzzles solved, accuracy, best and the level. */
function sprintCard(minutes: SprintMinutes, solved: number, accuracy: number, best: number, isNewBest: boolean): ShareCardSpec {
  const level = levelFor(loadXp().total);
  const stats = [
    { label: 'Accuracy', value: `${accuracy}%` },
    { label: 'Best', value: String(best) },
  ];
  stats.push({ label: 'Level', value: String(level.level) });
  return {
    kicker: `Puzzle Sprint · ${minutes} min`,
    title: isNewBest ? 'New best!' : 'Time!',
    big: String(solved),
    bigLabel: solved === 1 ? 'puzzle solved' : 'puzzles solved',
    stats,
    footer: 'Can you beat it?',
  };
}

export default function SprintPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());

  const [phase, setPhase] = useState<Phase>('setup');
  const [solved, setSolved] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [note, setNote] = useState<{ kind: 'solved' | 'wrong'; text: string } | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsRetry, setNeedsRetry] = useState(false);
  const [minutes, setMinutes] = useState<SprintMinutes>(() => challengeFromAddress('sprint')?.minutes ?? 3);
  const [leftMs, setLeftMs] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  /** "+5 s" for a moment after a combo step, "−10 s" after a mistake. */
  const [timeFlash, setTimeFlash] = useState<{ text: string; good: boolean; id: number } | null>(null);

  /** The challenge of a friend, from the link (/sprint?vs=...). */
  const [challenge, setChallenge] = useState<Challenge | null>(() => challengeFromAddress('sprint'));
  const challengeRef = useRef(challenge);
  const seedRef = useRef(0);

  const phaseRef = useRef<Phase>('setup');
  const runIdRef = useRef(0);
  const feedRef = useRef<LadderFeed | null>(null);
  const solvedRef = useRef(0);
  const wrongRef = useRef(0);
  const runStartedAtRef = useRef(Date.now());
  const nextTimerRef = useRef<number | undefined>(undefined);
  const clockTimerRef = useRef<number | undefined>(undefined);
  const endsAtRef = useRef(0);
  const minutesRef = useRef<SprintMinutes>(minutes);
  const comboRef = useRef(0);
  const bestComboRef = useRef(0);

  const setPhaseBoth = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  useEffect(() => {
    setPageTitle('Puzzle Sprint | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'Puzzle Sprint: solve as many chess puzzles as you can in 3 or 5 minutes. They get harder one by one, and every mistake costs 10 seconds.',
      );
  }, []);

  const clearTimers = useCallback(() => {
    window.clearTimeout(nextTimerRef.current);
    window.clearInterval(clockTimerRef.current);
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const solver = usePuzzleSolver({
    mode: 'sprint',
    onSolved: () => handleSolvedRef.current(),
    onFailed: (p, info) => handleFailedRef.current(p, info),
  });

  const finishRun = useCallback((_reason: 'time') => {
    if (phaseRef.current !== 'running') return;
    clearTimers();
    runIdRef.current += 1; // anything still loading belongs to a finished run
    solver.lock();
    const solvedCount = solvedRef.current;
    const wrongCount = wrongRef.current;
    const runMinutes = minutesRef.current;
    const { best, isNewBest } = saveSprintBest(runMinutes, solvedCount);
    savePlayedRun({ mode: 'sprint', seed: seedRef.current, minutes: runMinutes }, solvedCount, challengeRef.current !== null);
    setLeftMs(Math.max(0, endsAtRef.current - Date.now()));
    recordActivity({
      mode: 'sprint',
      ms: Math.max(0, Date.now() - runStartedAtRef.current),
      correct: solvedCount,
      wrong: wrongCount,
      puzzles: solvedCount,
    });
    setResult({
      minutes: runMinutes,
      solved: solvedCount,
      wrong: wrongCount,
      accuracy: runAccuracy(solvedCount, wrongCount),
      best,
      isNewBest,
    });
    setPhaseBoth('finished');
    playMoveSound('success');
  }, [clearTimers, solver]);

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
        finishRun('time'); // the ladder ran out of puzzles
        return;
      }
      setPuzzle(next);
      setNote(null);
      solver.loadPuzzle(next);
    } catch (err) {
      if (runId !== runIdRef.current) return;
      setError(errorText(err, 'Could not load the next puzzle.'));
      setNeedsRetry(true);
    }
  }, [finishRun, solver]);
  const finishRunRef = useRef(finishRun);
  finishRunRef.current = finishRun;
  const showNextPuzzleRef = useRef(showNextPuzzle);
  showNextPuzzleRef.current = showNextPuzzle;

  const scheduleNext = useCallback((delayMs: number) => {
    const runId = runIdRef.current;
    window.clearTimeout(nextTimerRef.current);
    nextTimerRef.current = window.setTimeout(() => {
      if (runId === runIdRef.current) void showNextPuzzleRef.current();
    }, delayMs);
  }, []);

  const handleSolvedRef = useRef<() => void>(() => undefined);
  handleSolvedRef.current = () => {
    if (phaseRef.current !== 'running') return;
    solvedRef.current += 1;
    setSolved(solvedRef.current);
    comboRef.current += 1;
    setCombo(comboRef.current);
    bestComboRef.current = Math.max(bestComboRef.current, comboRef.current);
    setBestCombo(bestComboRef.current);
    // A combo step gives time back.
    const bonus = comboBonus(comboRef.current);
    if (bonus > 0) {
      endsAtRef.current += bonus;
      setLeftMs(Math.max(0, endsAtRef.current - Date.now()));
      setTimeFlash({ text: `+${bonus / 1000} s`, good: true, id: Date.now() });
    }
    setNote({ kind: 'solved', text: 'Correct!' });
    scheduleNext(NEXT_AFTER_SOLVED_MS);
  };

  const handleFailedRef = useRef<(p: Puzzle, info: FailedInfo) => void>(() => undefined);
  handleFailedRef.current = (_p, info) => {
    if (phaseRef.current !== 'running') return;
    wrongRef.current += 1;
    setWrong(wrongRef.current);
    // No lives: a wrong move costs time, and the combo starts again from 0.
    comboRef.current = 0;
    setCombo(0);
    setTimeFlash({ text: `−${SPRINT_PENALTY_MS / 1000} s`, good: false, id: Date.now() });
    endsAtRef.current -= SPRINT_PENALTY_MS;
    const left = endsAtRef.current - Date.now();
    setLeftMs(Math.max(0, left));
    if (left <= 0) {
      finishRun('time');
      return;
    }
    setNote({ kind: 'wrong', text: `Wrong move: −10 seconds. The best move was ${info.expectedSan}.` });
    scheduleNext(NEXT_AFTER_WRONG_MS);
  };

  const startRun = useCallback(async () => {
    if (phaseRef.current === 'loading') return;
    clearTimers();
    runIdRef.current += 1;
    const runId = runIdRef.current;
    // Every run has a seed, so its puzzles can be sent to a friend afterwards.
    seedRef.current = challengeRef.current?.seed ?? newSeed();
    const feed = new LadderFeed({ ...SPRINT_LADDER, seed: seedRef.current });
    feedRef.current = feed;
    solvedRef.current = 0;
    wrongRef.current = 0;
    comboRef.current = 0;
    bestComboRef.current = 0;
    setCombo(0);
    setBestCombo(0);
    setTimeFlash(null);
    setSolved(0);
    setWrong(0);
    setResult(null);
    setError(null);
    setNeedsRetry(false);
    setNote(null);
    setPuzzle(null);
    solver.reset();
    setPhaseBoth('loading');
    try {
      await feed.prepare(); // the run only starts once the first puzzles are here
    } catch (err) {
      if (runId !== runIdRef.current) return;
      setError(errorText(err, 'Could not load puzzles. Check your connection.'));
      setPhaseBoth('setup');
      return;
    }
    if (runId !== runIdRef.current) return;
    runStartedAtRef.current = Date.now();
    // The clock starts with the first puzzle, once the puzzles are loaded.
    endsAtRef.current = Date.now() + minutesRef.current * 60_000;
    setLeftMs(minutesRef.current * 60_000);
    clockTimerRef.current = window.setInterval(() => {
      const left = endsAtRef.current - Date.now();
      setLeftMs(Math.max(0, left));
      if (left <= 0) finishRunRef.current('time');
    }, 200);
    setPhaseBoth('running');
    void showNextPuzzleRef.current();
  }, [clearTimers, solver]);

  const backToSetup = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    solver.reset();
    setPuzzle(null);
    setResult(null);
    setError(null);
    setNote(null);
    setPhaseBoth('setup');
  }, [clearTimers, solver]);

  /** Out of the challenge, to puzzles of one's own; the address loses it too. */
  const leaveChallenge = () => {
    challengeRef.current = null;
    setChallenge(null);
    window.history.replaceState(window.history.state, '', window.location.pathname);
  };

  const bests = loadSprintBests();
  const best = bests[minutes] ?? 0;
  const pickMinutes = (m: SprintMinutes) => {
    setMinutes(m);
    minutesRef.current = m;
  };
  const sideName = solver.playerColor === 'white' ? 'White' : 'Black';
  const status = error
    ? ''
    : note
      ? note.text
      : puzzle
        ? `Find the best move for ${sideName}`
        : 'Loading the next puzzle…';

  return (
    <TrainerLayout
      setupFirst={phase === 'setup'}
      playing={phase === 'running'}
      footer={phase === 'setup' ? <PageFaq path="/sprint" collapsible /> : undefined}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={phase === 'running' ? <PhoneTask side={puzzle ? solver.playerColor : undefined} text={status || ' '} right={formatClock(leftMs)} /> : undefined}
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
            <ChallengeIntro challenge={challenge} name="Puzzle Sprint" loading={phase === 'loading'} error={error} onStart={() => void startRun()} onLeave={leaveChallenge} />
          )}

          {(phase === 'setup' || phase === 'loading') && !challenge && (
            <div className={CARD_CLASS}>
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">Puzzle Sprint</h2>
                <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
                  Solve as many puzzles as you can before the clock runs out. They start easy and get harder one by one.
                </p>
              </div>

              <p className="text-sm font-medium text-white/80 leading-relaxed">
                {'There are no lives: every wrong move costs 10 seconds and resets the combo. Solve puzzles in a row to fill the combo bar and win time back. Your score is the number of puzzles you solved.'}
              </p>
              <p className="text-sm font-medium text-white/80 leading-relaxed">After the run you can challenge a friend to the same puzzles.</p>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-white">Time</span>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Time">
                  {SPRINT_DURATIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={minutes === m}
                      onClick={() => pickMinutes(m)}
                      disabled={phase === 'loading'}
                      data-testid={`sprint-${m}`}
                      className={`rounded-xl border px-3 py-3 text-base font-bold cursor-pointer ${
                        minutes === m
                          ? 'border-[#39ff88] bg-[#39ff88]/10 text-[#39ff88]'
                          : 'border-white/15 text-white/85 hover:border-white/40'
                      }`}
                    >
                      {`${m} min`}
                    </button>
                  ))}
                </div>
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
                {best > 0 ? `Your best (${minutes} min): ${best}` : 'No record yet.'}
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
              <RunHead xpKey={`sprint-${runStartedAtRef.current}`} onEnd={challenge ? () => finishRun('time') : backToSetup} endLabel={challenge ? 'End run' : 'End run (not saved)'} />
              <div
                className={`text-center text-5xl font-bold tabular-nums leading-none ${leftMs <= 10_000 ? 'text-[#ff7a7a]' : 'text-white'}`}
                data-testid="sprint-clock"
                role="timer"
                aria-label={`${formatClock(leftMs)} left`}
              >
                {formatClock(leftMs)}
              </div>
              <p className="-mt-2 h-5 text-center text-sm font-bold" aria-live="polite">
                {timeFlash && (
                  <span
                    key={timeFlash.id}
                    className={`inline-block sprint-flash ${timeFlash.good ? 'text-[#39ff88]' : 'text-[#ff7a7a]'}`}
                    data-testid="sprint-flash"
                  >
                    {timeFlash.text}
                  </span>
                )}
              </p>
              <div className="flex flex-col gap-1.5" data-testid="sprint-combo">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span className="text-white">{`Combo ${combo}`}</span>
                  <span className="text-[#39ff88] tabular-nums">{`+${nextComboStep(combo).bonusMs / 1000} s`}</span>
                </div>
                <div
                  className="h-2.5 rounded-full bg-[#0d0d0d] border border-white/10 overflow-hidden"
                  role="progressbar"
                  aria-label="Combo"
                  aria-valuemin={previousComboStep(combo)}
                  aria-valuemax={nextComboStep(combo).at}
                  aria-valuenow={combo}
                >
                  <div
                    className="h-full bg-[#39ff88] transition-[width] duration-200"
                    style={{
                      width: `${((combo - previousComboStep(combo)) / (nextComboStep(combo).at - previousComboStep(combo))) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <StatTile label="Solved" value={String(solved)} tone="good" />
                <StatTile label="Wrong" value={String(wrong)} tone="bad" />
                {challenge ? (
                  <StatTile label="To beat" value={String(challenge.score)} />
                ) : (
                  <StatTile label="Puzzle rating" value={puzzle ? String(puzzle.rating) : '–'} />
                )}
              </div>

              <p
                className={`text-center text-sm font-semibold min-h-[20px] ${
                  note?.kind === 'wrong' ? 'text-[#ff7a7a]' : 'text-white/80'
                }`}
                aria-live="polite"
                data-testid="status"
              >
                {status}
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
            </div>
          )}

          {phase === 'finished' && result && (
            <RunEnd
              title={challenge ? challengeTitle(result.solved, challenge.score) : 'Time!'}
              subtitle={`Puzzle Sprint · ${result.minutes} min`}
              score={result.solved}
              scoreTestId="final-solved"
              label={result.solved === 1 ? 'puzzle solved' : 'puzzles solved'}
              isNewBest={result.isNewBest}
              toBeat={challenge ? undefined : { mine: result.solved, best: result.best }}
              xpKey={`sprint-${runStartedAtRef.current}`}
              path="/sprint"
              onAgain={() => {
                if (challenge) leaveChallenge();
                void startRun();
              }}
              againLabel={challenge ? 'Play new puzzles' : undefined}
              back={challenge ? undefined : { label: 'Change the time', onClick: backToSetup }}
              challenge={!challenge && result.solved > 0 ? { mode: 'sprint', seed: seedRef.current, minutes: result.minutes, score: result.solved } : undefined}
              share={
                result.solved > 0 && !challenge
                  ? {
                      text: `I solved ${result.solved} ${result.solved === 1 ? 'puzzle' : 'puzzles'} in ${result.minutes} minutes in Puzzle Sprint. Can you beat it? https://www.chesstacticsguide.com/sprint`,
                      card: sprintCard(result.minutes, result.solved, result.accuracy, result.best, result.isNewBest),
                    }
                  : undefined
              }
            >
              {challenge ? (
                <ChallengeResult challenge={challenge} mine={result.solved} />
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  <StatTile label="Accuracy" value={`${result.accuracy}%`} />
                  <StatTile label="Best combo" value={String(bestCombo)} />
                  <StatTile label="Best" value={String(result.best)} tone="good" />
                </div>
              )}
            </RunEnd>
          )}
        </>
      }
    />
  );
}
