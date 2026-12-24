// /daily?blindfold=1: today's daily puzzle (the same mate in 2 as /daily), played blindfold. Look at the position, the
// pieces vanish, then type the moves; the opponent's reply is shown as text. Remembered in this browser for the day,
// apart from the normal daily puzzle.
import { PhoneMemorize } from '../components/PhoneBar';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Key } from 'chessground/types';
import { ArrowRight, CheckCircle2, EyeOff, XCircle } from 'lucide-react';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import TapBoard from '../components/TapBoard';
import TrainerLayout from '../components/TrainerLayout';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import { recordActivity } from '../utils/activity';
import { checkStep, EMPTY_FEN, preparePosition, solutionLine, stepView, type BlindfoldPosition } from '../utils/blindfold';
import { loadDailyResult, saveDailyResult, untilNextPuzzle } from '../utils/daily';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { awardAnswer } from '../utils/xp';
import { ViewBoard } from './blindfold/shared';

export const DAILY_BLIND_SAME_STORAGE_KEY = 'ctg_daily_blind_same_v1';
/** Seconds the position is shown before the pieces vanish ("I'm ready" ends it sooner). */
const MEMORIZE = 15;

type Phase = 'loading' | 'error' | 'ready' | 'memorize' | 'answer' | 'solved' | 'failed' | 'done';

const INPUT_CLASS =
  'flex-1 min-w-0 rounded-xl bg-[#101b2f] border border-white/20 px-3 py-2.5 text-base font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#39ff88]';

export default function DailyBlindfoldSame() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const [day, setDay] = useState<string | null>(null);
  const [position, setPosition] = useState<BlindfoldPosition | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [left, setLeft] = useState(MEMORIZE);
  const [step, setStep] = useState(0);
  const [moves, setMoves] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [wrongSan, setWrongSan] = useState<string | null>(null);
  const [syncToken, setSyncToken] = useState(0);
  const startedAt = useRef(0);

  const load = useCallback(async () => {
    setPhase('loading');
    try {
      const res = await fetch('/api/puzzles/daily');
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { day: string; puzzle: Puzzle };
      const prepared = preparePosition(data.puzzle);
      if (!prepared) throw new Error('unusable puzzle');
      setDay(data.day);
      setPosition(prepared);
      setPhase(loadDailyResult(data.day, DAILY_BLIND_SAME_STORAGE_KEY) ? 'done' : 'ready');
      setSyncToken((t) => t + 1);
    } catch {
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toAnswer = useCallback(() => {
    setPhase('answer');
    setSyncToken((t) => t + 1);
  }, []);

  useEffect(() => {
    if (phase !== 'memorize') return;
    if (left <= 0) {
      toAnswer();
      return;
    }
    const timer = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, left, toAnswer]);

  const begin = () => {
    setLeft(MEMORIZE);
    setStep(0);
    setMoves([]);
    setText('');
    setHint(null);
    setWrongSan(null);
    startedAt.current = Date.now();
    setPhase('memorize');
    setSyncToken((t) => t + 1);
  };

  const finish = (result: 'solved' | 'failed') => {
    if (!day) return;
    saveDailyResult(day, result, DAILY_BLIND_SAME_STORAGE_KEY);
    if (result === 'solved') awardAnswer('blindfold');
    recordActivity({
      mode: 'blindfold',
      ms: Date.now() - startedAt.current,
      correct: result === 'solved' ? 1 : 0,
      wrong: result === 'solved' ? 0 : 1,
      puzzles: result === 'solved' ? 1 : 0,
    });
    playMoveSound(result === 'solved' ? 'success' : 'error');
    setPhase(result);
    setSyncToken((t) => t + 1);
  };

  const submit = (value: string = text) => {
    if (phase !== 'answer' || !position) return;
    const view = stepView(position, step);
    const answer = checkStep(view.fen, value, view.expectedUci);
    if (answer.kind === 'empty') return;
    if (answer.kind === 'illegal') {
      setHint('That is not a legal move here. Check the notation (for example Qh7+ or Rxe8) and try again.');
      return;
    }
    setHint(null);
    if (answer.kind === 'mate') {
      setMoves((list) => [...list, answer.san]);
      finish('solved');
    } else if (answer.kind === 'wrong') {
      setWrongSan(answer.san);
      finish('failed');
    } else {
      // The right move: the opponent answers (as text) and the next move is asked.
      const reply = position.solution[step * 2 + 1];
      setMoves((list) => [...list, answer.san, reply.san]);
      setStep(step + 1);
      setText('');
      playMoveSound('move');
    }
  };

  const sideName = position ? (position.playerColor === 'white' ? 'White' : 'Black') : null;
  const otherName = sideName === 'White' ? 'Black' : 'White';
  const showPieces = phase === 'memorize' || phase === 'solved' || phase === 'failed' || phase === 'done';
  const finished = phase === 'solved' || phase === 'failed' || phase === 'done';
  const firstMove: [Key, Key] | null =
    position && finished ? [position.solution[0].uci.slice(0, 2) as Key, position.solution[0].uci.slice(2, 4) as Key] : null;
  const isLast = position ? step === position.mateIn - 1 : true;

  return (
    <TrainerLayout
      setupFirst={phase === 'ready'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={phase === 'memorize' ? <PhoneMemorize seconds={left} onReady={toAnswer} /> : undefined}
      board={
        <ViewBoard
          fen={position && showPieces ? position.fen : EMPTY_FEN}
          orientation={position?.playerColor ?? 'white'}
          lastMove={position && phase === 'memorize' ? position.lastMove : undefined}
          arrow={firstMove}
          syncToken={syncToken}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
          overlay={
            phase === 'answer' && position ? (
              <TapBoard fen={stepView(position, step).fen} orientation={position.playerColor} onMove={submit} />
            ) : undefined
          }
        />
      }
      panel={
        <section aria-label="Daily puzzle blindfold" data-testid="daily-blind-same" className={CARD_CLASS}>
          <div className="flex flex-col gap-1.5">
            <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> Daily puzzle · Blindfold
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Mate in {position?.mateIn ?? 2}
              {sideName && <span className="text-white/70">, {sideName} to play</span>}
            </h2>
            <p className="text-sm font-medium text-white/70 leading-relaxed">
              {`Today's daily puzzle, without seeing the pieces. Look at the position for ${MEMORIZE} seconds; then the pieces vanish and you type your moves. ${otherName}'s replies are shown as text.`}
            </p>
          </div>

          {phase === 'loading' && <p className="text-sm font-medium text-white/60">Loading today&apos;s puzzle…</p>}

          {phase === 'error' && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-rose-300">The puzzle could not be loaded.</p>
              <button type="button" onClick={() => void load()} className={SECONDARY_BUTTON_CLASS}>
                Try again
              </button>
            </div>
          )}

          {phase === 'ready' && (
            <button type="button" data-testid="daily-blind-same-start" onClick={begin} className={PRIMARY_BUTTON_CLASS}>
              Show the position
            </button>
          )}

          {phase === 'memorize' && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-white" aria-live="polite">{`The pieces vanish in ${left} s.`}</p>
              <button type="button" onClick={toAnswer} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}>
                <EyeOff className="w-4 h-4" aria-hidden="true" /> I&apos;m ready
              </button>
            </div>
          )}

          {phase === 'answer' && position && (
            <form
              className="flex flex-col gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              {moves.length > 0 && (
                <p className="text-sm font-medium text-white/80" data-testid="daily-blind-same-moves">
                  {`So far: ${moves.join(' ')} (${otherName} played ${moves[moves.length - 1]}).`}
                </p>
              )}
              <p className="text-sm font-semibold text-white">
                {`${sideName} to move. Move ${step + 1} of ${position.mateIn}: ${isLast ? 'type the checkmate.' : 'type your move.'}`}
              </p>
              <div className="flex gap-2 max-sm:flex-col">
                <input
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value);
                    setHint(null);
                  }}
                  autoFocus={window.matchMedia('(pointer: fine)').matches}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-label="Your move"
                  placeholder={isLast ? 'Your move, e.g. Qh7#' : 'Your move, e.g. Qh7+'}
                  data-testid="daily-blind-same-input"
                  className={INPUT_CLASS}
                />
                <button type="submit" disabled={!text.trim()} className={`${PRIMARY_BUTTON_CLASS} !w-auto max-sm:!w-full px-4`}>
                  Check answer
                </button>
              </div>
              {hint && (
                <p role="alert" className="text-xs font-semibold text-[#ff9a9a]">
                  {hint}
                </p>
              )}
            </form>
          )}

          {phase === 'solved' && (
            <p className="flex items-center gap-2 text-lg font-bold text-[#39ff88]" data-testid="daily-blind-same-solved">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Checkmate blindfold! Well done.
            </p>
          )}

          {phase === 'failed' && position && (
            <div className="flex flex-col gap-1" data-testid="daily-blind-same-failed">
              <p className="flex items-center gap-2 text-lg font-bold text-rose-300">
                <XCircle className="w-5 h-5" aria-hidden="true" /> Not this time.
              </p>
              <p className="text-sm font-medium text-white/70">
                {wrongSan && <>You played {wrongSan}. </>}
                The solution was <strong className="text-white">{solutionLine(position)}</strong>
              </p>
            </div>
          )}

          {phase === 'done' && position && (
            <div className="flex flex-col gap-1" data-testid="daily-blind-same-done">
              <p className="flex items-center gap-2 text-base font-bold text-white">
                <CheckCircle2 className="w-5 h-5 text-[#39ff88]" aria-hidden="true" /> You played today&apos;s puzzle blindfold.
              </p>
              <p className="text-sm font-medium text-white/70">
                Solution: <strong className="text-white">{solutionLine(position)}</strong>
              </p>
            </div>
          )}

          {finished && (
            <p className="text-sm font-medium text-white/70">The next puzzle comes in {untilNextPuzzle(new Date())}.</p>
          )}

          {finished && (
            <div className="flex flex-col gap-2">
              <a href="/" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
                Back to Home <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a href="/blindfold" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
                Keep training: Blindfold
              </a>
            </div>
          )}
        </section>
      }
    />
  );
}
