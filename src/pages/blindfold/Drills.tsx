import { useCallback, useEffect, useRef, useState } from 'react';
import PremiumOffer from '../../components/PremiumOffer';
import { RunEnd, RunHead } from '../../components/RunPanels';
import { awardAnswer } from '../../utils/xp';
import {
  CARD_CLASS,
  SEGMENT_FRAME_CLASS,
  SETUP_CARD_CLASS,
  SETUP_TEXT_CLASS,
  SettingRow,
  START_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
  StatTile,
  segmentClass,
} from '../../components/panelUi';
import TrainerLayout from '../../components/TrainerLayout';
import { UnlockLinks, LOCKED_CLASS, LockMark, UnlockNotice, useLocks } from '../../components/locks';
import { useAuth } from '../../auth';
import { canPlayDrills, clampDrill, clampDrillLimit, tierFor, unlockHint } from '../../utils/access';
import { useAppearance } from '../../hooks/useAppearance';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import {
  DRILL_DURATION_MS,
  DRILL_LIMITS,
  drillAccuracy,
  drillLabel,
  drillLimitLabel,
  hasTypedAnswers,
  loadDrillBest,
  loadDrillKind,
  loadDrillLimit,
  makeQuestion,
  saveDrillBest,
  saveDrillKind,
  saveDrillLimit,
  secondsPerAnswer,
  typedInput,
  type DrillKind,
  type DrillLimit,
  type DrillQuestion,
  type QuestionKind,
} from '../../utils/drills';
import { formatClock } from '../../utils/clock';
import { recordActivity } from '../../utils/activity';
import { playMoveSound } from '../../utils/sound';
import Reconstruct from './Reconstruct';
import { DrillPicker, GuestStart, type BlindfoldModeProps } from './shared';
import { setPageTitle } from '../../utils/pageTitle';

type Phase = 'setup' | 'running' | 'finished';

interface DrillResult {
  correct: number;
  wrong: number;
  accuracy: number;
  best: number;
  isNewBest: boolean;
  /** Endless run: no record, and the time it took. */
  endless: boolean;
  ms: number;
}

const TICK_MS = 100;

export default function Drills({ username }: BlindfoldModeProps) {
  const { tier } = useAuth();
  const [kind, setKind] = useState<DrillKind>(() => clampDrill(tier, loadDrillKind()));
  const [limit, setLimit] = useState<DrillLimit>(() => clampDrillLimit(tier, loadDrillLimit()));
  const limitLocks = useLocks(tier);
  const [appearance, setAppearance] = useAppearance();
  const [phase, setPhase] = useState<Phase>('setup');
  const [question, setQuestion] = useState<DrillQuestion | null>(null);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [msLeft, setMsLeft] = useState(DRILL_DURATION_MS);
  const [last, setLast] = useState<{ ok: boolean; text: string } | null>(null);
  const [result, setResult] = useState<DrillResult | null>(null);
  /** What is typed in the answer box (the drills with a typed answer). */
  const [typed, setTyped] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  /** The panel is under the question (TrainerLayout): phones and tablets. */
  const stacked = useMediaQuery('(max-width: 1023px)');

  const phaseRef = useRef<Phase>('setup');
  const kindRef = useRef(kind);
  kindRef.current = kind;
  const limitRef = useRef(limit);
  limitRef.current = limit;
  const startedAtRef = useRef(0);
  const questionRef = useRef<DrillQuestion | null>(null);
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const endAtRef = useRef(0);

  const go = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  useEffect(() => {
    setPageTitle('Blindfold Chess Drills | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'Chess visualization drills with no board to look at: square colours, check and attack questions, diagonals, knight routes, piece distances, counting squares, king and pawn endgames and following moves.',
      );
  }, []);

  // A drill saved earlier (or left open by signing out) may not be allowed now.
  useEffect(() => {
    const allowed = clampDrill(tier, kind);
    if (allowed !== kind) setKind(allowed);
  }, [tier, kind]);

  // Same for the run length: "No time limit" is Premium, so a saved one is taken back to the 1 minute run.
  useEffect(() => {
    const allowed = clampDrillLimit(tier, limit);
    if (allowed !== limit) setLimit(allowed);
  }, [tier, limit]);

  useEffect(() => {
    saveDrillKind(kind);
  }, [kind]);

  useEffect(() => {
    saveDrillLimit(limit);
  }, [limit]);

  const finish = useCallback(() => {
    if (phaseRef.current !== 'running') return;
    const endless = limitRef.current === 'endless';
    const ms = endless ? Math.max(0, Math.round(performance.now() - startedAtRef.current)) : DRILL_DURATION_MS;
    // The minute run has a record; the endless run is practice and keeps none.
    const { best, isNewBest } = endless
      ? { best: 0, isNewBest: false }
      : saveDrillBest(kindRef.current, correctRef.current);
    recordActivity({
      mode: 'drills',
      ms,
      correct: correctRef.current,
      wrong: wrongRef.current,
    });
    setResult({
      correct: correctRef.current,
      wrong: wrongRef.current,
      accuracy: drillAccuracy(correctRef.current, wrongRef.current),
      best,
      isNewBest,
      endless,
      ms,
    });
    setMsLeft(0);
    go('finished');
    playMoveSound('success');
  }, []);

  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      if (limitRef.current === 'endless') {
        setMsLeft(performance.now() - startedAtRef.current); // the clock counts up
        return;
      }
      const left = endAtRef.current - performance.now();
      if (left <= 0) finish();
      else setMsLeft(left);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [phase, finish]);

  const start = useCallback(() => {
    if (!canPlayDrills(tier)) return;
    correctRef.current = 0;
    wrongRef.current = 0;
    setCorrect(0);
    setWrong(0);
    setLast(null);
    setResult(null);
    startedAtRef.current = performance.now();
    endAtRef.current = limitRef.current === 'endless' ? Infinity : startedAtRef.current + DRILL_DURATION_MS;
    setMsLeft(limitRef.current === 'endless' ? 0 : DRILL_DURATION_MS);
    const first = makeQuestion(kindRef.current as QuestionKind);
    questionRef.current = first;
    setQuestion(first);
    setTyped('');
    go('running');
  }, [tier]);

  const answer = useCallback((value: string) => {
    const q = questionRef.current;
    if (phaseRef.current !== 'running' || !q) return;
    if (endAtRef.current - performance.now() <= 0) return;
    const ok = (q.entry ? typedInput(q.entry, value) : value) === q.answer;
    if (ok) {
      correctRef.current += 1;
      setCorrect(correctRef.current);
      awardAnswer('drills');
      setLast({ ok: true, text: 'Correct' });
    } else {
      wrongRef.current += 1;
      setWrong(wrongRef.current);
      setLast({ ok: false, text: q.explanation });
    }
    playMoveSound(ok ? 'move' : 'error');
    const nextQuestion = makeQuestion(kindRef.current as QuestionKind, Math.random, q);
    questionRef.current = nextQuestion;
    setQuestion(nextQuestion);
    setTyped('');
  }, []);

  // A typed answer: a square is sent as soon as it is complete, a number with Enter (or the OK button).
  const onType = useCallback(
    (raw: string) => {
      const entry = questionRef.current?.entry;
      if (!entry) return;
      const value = typedInput(entry, raw);
      if (entry === 'square' && value.length === 2) answer(value);
      else setTyped(value);
    },
    [answer],
  );

  // The cursor goes to the answer box with every typed question, so the keyboard is all you need. The page stays where it is:
  // the player has the question in front of them.
  useEffect(() => {
    const input = inputRef.current;
    if (phase === 'running' && question?.entry && input && input !== document.activeElement) input.focus({ preventScroll: true });
  }, [phase, question]);

  // Keyboard: L/D, Y/N or 1-6, whatever the current question offers.
  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      const option = questionRef.current?.options.find((o) => o.key === event.key.toLowerCase());
      if (option) {
        event.preventDefault();
        answer(option.value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, answer]);

  const backToSetup = useCallback(() => {
    questionRef.current = null;
    setQuestion(null);
    setResult(null);
    setLast(null);
    setTyped('');
    go('setup');
  }, []);

  // The rebuild drill is not a run of quick questions: it has its own page (and its own picker).
  // A guest has no drills (the trial is a mate round): the drills page shows them the sign-up card instead.
  if (kind === 'reconstruct' && canPlayDrills(tier)) {
    return <Reconstruct username={username} kind={kind} onKindChange={setKind} />;
  }

  const best = loadDrillBest(kind);
  const endless = limit === 'endless';
  const lowTime = !endless && msLeft > 0 && msLeft <= 10_000;

  // On a phone the panel is under the question, and the keyboard covers half of the screen: with the answer box in the panel the
  // page had to go down to it, away from the question. In the drills with typed answers they stand together, over the keyboard.
  const together = stacked && hasTypedAnswers(kind);
  const answers = question && (
    <>
      {question.entry ? (
        <form
          className="flex gap-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (typed !== '') answer(typed);
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(event) => onType(event.target.value)}
            inputMode={question.entry === 'number' ? 'numeric' : 'text'}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={question.entry === 'number' ? 3 : 4}
            placeholder={question.entry === 'number' ? 'Number' : 'Square, e.g. f3'}
            aria-label={question.entry === 'number' ? 'Your answer (a number)' : 'Your answer (a square, such as f3)'}
            data-testid="answer-input"
            className="flex-1 min-w-0 rounded-xl bg-[#0d0d0d] border border-white/20 focus:border-[#39ff88] text-white text-2xl font-bold text-center px-3 min-h-[56px] outline-none placeholder:text-white/35 placeholder:text-base placeholder:font-semibold"
          />
          <button
            type="submit"
            // The cursor stays in the box, so the keyboard of a phone does not close and open again.
            onMouseDown={(event) => event.preventDefault()}
            data-testid="answer-submit"
            className="px-6 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-[#39ff88] text-white text-lg font-bold cursor-pointer min-h-[56px] focus-visible:outline-2 focus-visible:outline-[#39ff88]"
          >
            OK
          </button>
        </form>
      ) : (
        <div
          className={`grid gap-2.5 ${question.options.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}
          role="group"
          aria-label="Answers"
        >
          {question.options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => answer(option.value)}
              aria-keyshortcuts={option.key.toUpperCase()}
              className="py-4 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-[#39ff88] text-white text-lg font-bold cursor-pointer min-h-[56px] focus-visible:outline-2 focus-visible:outline-[#39ff88]"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      <p
        className={`text-center text-sm font-semibold ${together ? 'min-h-[40px]' : 'min-h-[20px]'} ${last && !last.ok ? 'text-[#ff7a7a]' : 'text-[#39ff88]'}`}
        aria-live="polite"
        data-testid="last"
      >
        {last
          ? last.ok
            ? '✓ Correct'
            : (
              // The sign stands apart: with it in the same text no language knew the sentence.
              <>
                <span aria-hidden="true">✗ </span>
                <span>{last.text}</span>
              </>
            )
          : question.entry === 'number'
            ? together
              ? 'Type the number, then press OK'
              : 'Type the number, then press Enter'
            : question.entry === 'square'
              ? 'Type the square, for example f3'
              : !together && 'Keys: ' + question.options.map((o) => o.key.toUpperCase()).join(' / ')}
      </p>
    </>
  );

  return (
    <TrainerLayout
      // At the end there is nothing to see in the place of the board: on a phone the result comes first.
      setupFirst={phase === 'setup' || (stacked && phase === 'finished')}
      playing={phase === 'running'}
      hideBoardControls
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      board={
        together && phase === 'running' && question ? (
        <div className="w-full rounded-2xl bg-[#171717] border border-white/10 flex flex-col gap-2.5 p-4" data-testid="typed-card">
          <div className="flex items-center justify-between gap-3">
            <p className="text-white/60 text-sm font-semibold">{drillLabel(question.kind)}</p>
            {/* The panel says it to a screen reader. */}
            <span className={`text-xl leading-none font-bold tabular-nums ${lowTime ? 'text-[#ff7a7a]' : 'text-white'}`} aria-hidden="true">
              {formatClock(msLeft)}
            </span>
          </div>
          {/* The same height for a short and a long question, so the answers under it do not move. */}
          <div className="min-h-[120px] flex flex-col items-center justify-center gap-2 text-center leading-snug tracking-tight">
            {question.lead && (
              <p className="text-lg font-semibold text-white/85" dir="ltr" data-testid="lead">
                {question.lead}
              </p>
            )}
            <p className="text-xl font-bold text-white" data-testid="question">
              {question.prompt}
            </p>
          </div>
          {answers}
        </div>
        ) : (
        <div className="w-full aspect-square rounded-2xl bg-[#171717] border border-white/10 flex flex-col items-center justify-center gap-3 p-6 text-center">
          {phase === 'running' && question ? (
            <>
              <p className="text-white/60 text-sm font-semibold">{drillLabel(question.kind)}</p>
              {question.lead && (
                <p className="text-xl sm:text-2xl font-semibold text-white/85 tracking-tight leading-snug" dir="ltr" data-testid="lead">
                  {question.lead}
                </p>
              )}
              <p
                className={`${question.prompt.length > 48 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'} font-bold text-white tracking-tight`}
                data-testid="question"
              >
                {question.prompt}
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-bold text-white tracking-tight">No board here</p>
              <p className="text-sm font-medium text-white/65 max-w-[320px] leading-relaxed">
                These drills train the board in your head. Pick a drill and press Start.
              </p>
            </>
          )}
        </div>
        )
      }
      panel={
        <>
          {phase === 'setup' && (
            <div className={SETUP_CARD_CLASS}>
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">Blindfold Drills</h2>
                <p className={SETUP_TEXT_CLASS}>
                  {limit === 'minute'
                    ? '60 seconds, no board: answer as many as you can.'
                    : 'No board, no time limit: answer until you finish.'}
                </p>
              </div>

              <DrillPicker kind={kind} onChange={setKind} />

              <div className="space-y-1.5">
                <SettingRow label="Time">
                <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`}>
                  {DRILL_LIMITS.map((l) => {
                    const needs = tierFor((a) => a.blindfold.drillLimits, l);
                    const locked = limitLocks.isLocked(needs);
                    return (
                      <button
                        key={l}
                        type="button"
                        data-testid={`limit-${l}`}
                        aria-pressed={limit === l}
                        aria-disabled={locked || undefined}
                        title={locked ? unlockHint(tier, needs) : undefined}
                        onClick={limitLocks.choose(l === 'endless' ? 'No time limit' : 'The 1 minute run', needs, () => setLimit(l))}
                        className={`${segmentClass(limit === l, true, true)} ${locked ? LOCKED_CLASS : ''}`}
                      >
                        {drillLimitLabel(l)}
                        {locked && <LockMark small />}
                      </button>
                    );
                  })}
                </div>
                </SettingRow>
                <UnlockNotice notice={limitLocks.notice} />
              </div>
              <UnlockLinks tier={tier} accountLink={false} />

              <p className="text-[13px] font-semibold text-white/75 tabular-nums leading-snug">
                {limit === 'endless'
                  ? 'Practice mode: your answers count in Statistics, but there is no record.'
                  : best > 0
                    ? `Your best (${drillLabel(kind)}): ${best}`
                    : 'No record yet for this drill.'}
              </p>

              {canPlayDrills(tier) ? (
                <button type="button" onClick={start} className={START_BUTTON_CLASS}>
                  Start
                </button>
              ) : (
                <GuestStart path="/blindfold/drills" />
              )}
            </div>
          )}

          {phase === 'running' && question && (
            <div className={CARD_CLASS}>
              <RunHead xpKey={`drills-${startedAtRef.current}`} onEnd={backToSetup} endLabel="End drill (not saved)" />
              {/* With the question in one card the clock is there, beside it. */}
              <div className={together ? 'sr-only' : 'flex items-baseline justify-between'}>
                <span className="text-sm font-semibold text-white">{endless ? 'Time' : 'Time left'}</span>
                <span
                  className={`text-2xl font-bold tabular-nums ${lowTime ? 'text-[#ff7a7a]' : 'text-white'}`}
                  data-testid="clock"
                >
                  {formatClock(msLeft)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <StatTile label="Correct" value={String(correct)} tone="good" />
                <StatTile label="Wrong" value={String(wrong)} tone="bad" />
              </div>

              {!together && answers}

              {endless && (
                <button type="button" data-testid="finish-drill" onClick={finish} className={PRIMARY_BUTTON_CLASS}>
                  Finish and save
                </button>
              )}
            </div>
          )}

          {phase === 'finished' && result && (
            <RunEnd
              title={result.endless ? 'Drill finished' : 'Time’s up!'}
              score={result.correct}
              scoreTestId="final-correct"
              label={<>correct answers ({drillLabel(kind)})</>}
              isNewBest={result.isNewBest}
              xpKey={`drills-${startedAtRef.current}`}
              path="/blindfold/drills"
              onAgain={start}
              back={{ label: 'Change drill', onClick: backToSetup }}
              offer={<PremiumOffer from="drills" text="Premium has all 10 drills, with or without a clock." />}
            >
              <div className="grid grid-cols-3 gap-2.5">
                <StatTile label="Accuracy" value={`${result.accuracy}%`} />
                <StatTile label="Wrong" value={String(result.wrong)} tone="bad" />
                {result.endless ? (
                  <StatTile
                    label="Per answer"
                    value={`${secondsPerAnswer(result.ms, result.correct + result.wrong)} s`}
                  />
                ) : (
                  <StatTile label="Best" value={String(result.best)} tone="good" />
                )}
              </div>
              {result.endless && (
                <p className="text-sm font-semibold text-white/70" data-testid="endless-time">
                  {formatClock(result.ms)} in total. Practice runs keep no record.
                </p>
              )}
            </RunEnd>
          )}
        </>
      }
    />
  );
}
