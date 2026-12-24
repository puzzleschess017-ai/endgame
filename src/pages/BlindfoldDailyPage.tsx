// /blindfold/daily: one blindfold puzzle a day, the same for everybody. Look at the position, let the pieces vanish,
// type the mate in one. No account, no setup; the result is remembered in this browser for the day.
import { PhoneMemorize } from '../components/PhoneBar';
import { awardAnswer } from '../utils/xp';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Key } from 'chessground/types';
import { ArrowRight, CalendarDays, CheckCircle2, EyeOff, XCircle } from 'lucide-react';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import ShareButton from '../components/ShareButton';
import TapBoard from '../components/TapBoard';
import TrainerLayout from '../components/TrainerLayout';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import { recordActivity } from '../utils/activity';
import { checkAnswer, EMPTY_FEN, preparePosition, type BlindfoldPosition } from '../utils/blindfold';
import {
  DAILY_BLINDFOLD_STORAGE_KEY,
  dailyBlindfoldShareText,
  loadDailyResult,
  saveDailyResult,
  untilNextPuzzle,
} from '../utils/daily';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { ViewBoard } from './blindfold/shared';
import { setPageTitle } from '../utils/pageTitle';

/** Seconds the position is shown before the pieces vanish (the "I'm ready" button ends it sooner). */
export const DAILY_BLINDFOLD_MEMORIZE = 10;

type Phase = 'loading' | 'error' | 'ready' | 'memorize' | 'answer' | 'solved' | 'failed' | 'done';

const INPUT_CLASS =
  'flex-1 min-w-0 rounded-xl bg-[#101b2f] border border-white/20 px-3 py-2.5 text-base font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#39ff88]';

export default function BlindfoldDailyPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const [day, setDay] = useState<string | null>(null);
  const [position, setPosition] = useState<BlindfoldPosition | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [left, setLeft] = useState(DAILY_BLINDFOLD_MEMORIZE);
  const [text, setText] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [played, setPlayed] = useState<string | null>(null);
  const [syncToken, setSyncToken] = useState(0);
  const startedAt = useRef(0);

  useEffect(() => {
    setPageTitle('Daily Blindfold Chess Puzzle | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', 'A new blindfold chess puzzle every day: memorize the position, then find the mate in 1 without seeing the pieces. Free, no account needed.');
  }, []);

  const load = useCallback(async () => {
    setPhase('loading');
    try {
      const res = await fetch('/api/puzzles/daily-blindfold');
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { day: string; puzzle: Puzzle };
      const prepared = preparePosition(data.puzzle);
      if (!prepared) throw new Error('unusable puzzle');
      setDay(data.day);
      setPosition(prepared);
      const earlier = loadDailyResult(data.day, DAILY_BLINDFOLD_STORAGE_KEY);
      setPhase(earlier ? 'done' : 'ready');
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

  // While memorizing: count down, then hide the pieces.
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
    setLeft(DAILY_BLINDFOLD_MEMORIZE);
    setText('');
    setHint(null);
    startedAt.current = Date.now();
    setPhase('memorize');
    setSyncToken((t) => t + 1);
  };

  const finish = (result: 'solved' | 'failed', san: string) => {
    if (!day) return;
    setPlayed(san);
    saveDailyResult(day, result, DAILY_BLINDFOLD_STORAGE_KEY);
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
    const answer = checkAnswer(position.fen, value);
    if (answer.kind === 'empty') return;
    if (answer.kind === 'illegal') {
      setHint('That is not a legal move here. Check the notation (for example Qh7# or Rxe8) and try again.');
      return;
    }
    finish(answer.kind === 'correct' ? 'solved' : 'failed', answer.san);
  };

  const sideName = position ? (position.playerColor === 'white' ? 'White' : 'Black') : null;
  const showPieces = phase === 'memorize' || phase === 'solved' || phase === 'failed' || phase === 'done';
  const finished = phase === 'solved' || phase === 'failed' || phase === 'done';
  const mateMove: [Key, Key] | null = position && finished ? [position.mateUci.slice(0, 2) as Key, position.mateUci.slice(2, 4) as Key] : null;
  const dateLabel = day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    : '';
  const result = day ? loadDailyResult(day, DAILY_BLINDFOLD_STORAGE_KEY) : null;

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
          arrow={mateMove}
          syncToken={syncToken}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
          overlay={
            phase === 'answer' && position ? (
              <TapBoard fen={position.fen} orientation={position.playerColor} onMove={submit} />
            ) : undefined
          }
        />
      }
      panel={
        <section aria-label="Daily blindfold puzzle" data-testid="daily-blindfold" className={CARD_CLASS}>
          <div className="flex flex-col gap-1.5">
            <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" /> Daily blindfold puzzle{dateLabel && ` · ${dateLabel}`}
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Mate in 1{sideName && <span className="text-white/70">, {sideName} to play</span>}
            </h2>
            <p className="text-sm font-medium text-white/70 leading-relaxed">
              {`A new blindfold puzzle every day, the same one for everybody. Look at the position for ${DAILY_BLINDFOLD_MEMORIZE} seconds; then the pieces vanish and you type the checkmate.`}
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
            <button type="button" data-testid="daily-blindfold-start" onClick={begin} className={PRIMARY_BUTTON_CLASS}>
              Show the position
            </button>
          )}

          {phase === 'memorize' && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-white" aria-live="polite">
                {`The pieces vanish in ${left} s.`}
              </p>
              <button type="button" onClick={toAnswer} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}>
                <EyeOff className="w-4 h-4" aria-hidden="true" /> I&apos;m ready
              </button>
            </div>
          )}

          {phase === 'answer' && (
            <form
              className="flex flex-col gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <p className="text-sm font-semibold text-white">{`${sideName} to move. Type the checkmate.`}</p>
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
                  placeholder="Your move, e.g. Qh7#"
                  data-testid="daily-blindfold-input"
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
            <p className="flex items-center gap-2 text-lg font-bold text-[#39ff88]" data-testid="daily-blindfold-solved">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Checkmate! Well done.
            </p>
          )}

          {phase === 'failed' && position && (
            <div className="flex flex-col gap-1" data-testid="daily-blindfold-failed">
              <p className="flex items-center gap-2 text-lg font-bold text-rose-300">
                <XCircle className="w-5 h-5" aria-hidden="true" /> Not this time.
              </p>
              <p className="text-sm font-medium text-white/70">
                {played && <>Not mate ({played}). </>}
                The mate was <strong className="text-white">{position.mateSan}</strong>
              </p>
            </div>
          )}

          {phase === 'done' && (
            <p className="flex items-center gap-2 text-base font-bold text-white" data-testid="daily-blindfold-done">
              <CheckCircle2 className="w-5 h-5 text-[#39ff88]" aria-hidden="true" /> You played today&apos;s puzzle.
            </p>
          )}

          {finished && (
            <p className="text-sm font-medium text-white/70">
              The next puzzle comes in {untilNextPuzzle(new Date())}. Until then, keep going:
            </p>
          )}

          {day && finished && result && <ShareButton text={dailyBlindfoldShareText(day, result)} />}

          {finished && (
            <div className="flex flex-col gap-2">
              <a href="/blindfold" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
                Keep training: Blindfold <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a href="/blindfold/play" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
                Play blindfold vs the computer
              </a>
            </div>
          )}
        </section>
      }
    />
  );
}
