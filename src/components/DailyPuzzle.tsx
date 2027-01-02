import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Key } from 'chessground/types';
import { EMPTY_FEN } from '../utils/blindfold';
import { ArrowRight, CalendarDays, CheckCircle2, Eye, Mail, XCircle } from './icons';
import ChessboardPanel from './ChessboardPanel';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import TrainerLayout from './TrainerLayout';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import { readSavedUsername } from '../utils/profile';
import ShareButton from './ShareButton';
import FollowInstagram from './FollowInstagram';
import GuestTrialEnd from './GuestTrialEnd';
import RemindByEmail from './RemindByEmail';
import { useAuth } from '../auth';
import { resetIsOn } from '../auth/reset';
import { dailyMailState, onDailyMailState } from '../utils/dailyMail';
import { signUpHref } from '../utils/signup';
import { dailyShareText, dailyStreak, finalPosition, loadDailyResult, loadDailyRevealed, loadDailyStore, saveDailyResult, saveDailyRevealed, sideToPlay, untilNextPuzzle } from '../utils/daily';
import { markTrainingStart, recordActivity, recordSolvedPuzzle } from '../utils/activity';
import { addXp, DAILY_BONUS_XP, levelFor, loadXp } from '../utils/xp';
import type { ShareCardSpec } from '../utils/shareCard';
import DailyStreakNote from './DailyStreakNote';

/** The picture for "Share": the days in a row, how it went today and the level. */
function dailyCard(result: 'solved' | 'failed', days: number): ShareCardSpec {
  const level = levelFor(loadXp().total);
  const stats = [
    { label: 'Today', value: result === 'solved' ? 'Solved' : 'Missed' },
    { label: 'Level', value: String(level.level) },
  ];
  return {
    kicker: 'Daily puzzle',
    title: 'Mate in 2',
    big: String(Math.max(1, days)),
    bigLabel: days === 1 ? 'day in a row' : 'days in a row',
    stats,
    footer: 'Can you find the mate?',
  };
}

// done: solved earlier today in this browser, so the puzzle shows its final position and can not be played again.
// practiced: solved after the solution arrow was shown, so it does not count as solved.
type Phase = 'loading' | 'error' | 'playing' | 'solved' | 'failed' | 'done' | 'practiced';

/**
 * "Mate in 2" and, beside it, who plays: a small chip with a dot in the colour of the side to play. After a miss the
 * chip turns red for a moment ("Wrong move, try again"); the chip keeps its size, so nothing around it moves.
 * `oneLine`: the row above the board on a phone, where the red chip needs the whole width in most languages.
 */
function TaskLine({ side, wrong, oneLine = false }: { side: 'White' | 'Black'; wrong: boolean; oneLine?: boolean }) {
  return (
    <>
      <span className={`text-lg lg:text-xl font-bold text-white tracking-tight whitespace-nowrap ${oneLine && wrong ? 'hidden sm:inline' : ''}`}>
        Mate in 2
      </span>
      {wrong ? (
        <span
          className="inline-flex items-center gap-1.5 h-[30px] rounded-full px-3 text-sm font-bold whitespace-nowrap bg-rose-500/15 border border-rose-400/45 text-rose-200"
          role="status"
          data-testid="daily-wrong"
        >
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> Wrong move, try again
        </span>
      ) : (
        <span className="inline-flex items-center gap-2 h-[30px] rounded-full px-3 text-sm font-bold whitespace-nowrap bg-white/[0.08] border border-white/15 text-white/90">
          <span
            className={`w-3 h-3 rounded-full shrink-0 ${side === 'White' ? 'bg-white' : 'bg-[#0d0d0d] ring-1 ring-white/70'}`}
            aria-hidden="true"
          />
          {side === 'White' ? 'White to play' : 'Black to play'}
        </span>
      )}
    </>
  );
}

/**
 * Today's puzzle (the same for everybody), playable straight away: no account, no setup. Same frame as the
 * other training modes (TrainerLayout): the board on the left, the panel on the right.
 */
export default function DailyPuzzle({ id = 'daily-puzzle' }: { id?: string }) {
  const [appearance, setAppearance] = useAppearance();
  const { tier } = useAuth();
  const [username] = useState(() => readSavedUsername());
  const [day, setDay] = useState<string | null>(null);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [answer, setAnswer] = useState<string | null>(null);
  // Solved without a miss first (null: solved on an earlier visit, not known).
  const [firstTry, setFirstTry] = useState<boolean | null>(null);
  // The solution arrow was shown today: a solve after it is practice only (no XP, not solved, not counted).
  const [revealed, setRevealed] = useState(false);
  const revealedRef = useRef(false);
  revealedRef.current = revealed;
  const [arrowShown, setArrowShown] = useState(false);

  // The time on the puzzle counts from when the page shows it (src/utils/activity.ts).
  useEffect(() => markTrainingStart(), []);

  const onSolved = useCallback(() => {
    if (revealedRef.current) {
      setPhase('practiced');
      return;
    }
    setPhase('solved');
    setDay((d) => {
      if (d) {
        // Counted in the puzzles solved, once a day (and once per visit: setDay can run twice in dev).
        if (loadDailyResult(d) !== 'solved') {
          recordSolvedPuzzle();
          recordActivity({ mode: 'daily', ms: 0, correct: 0, wrong: 0, puzzles: 0 });
        }
        setFirstTry(loadDailyResult(d) !== 'failed');
        // The daily bonus, once a day (the puzzle's own XP comes from the solver).
        if (loadDailyResult(d) !== 'solved') addXp(DAILY_BONUS_XP);
        saveDailyResult(d, 'solved');
      }
      return d;
    });
  }, []);
  // A miss changes nothing on the page: the move goes back after a moment, "Wrong move" shows above the board for a
  // few seconds, and the puzzle is played on until it is solved (only the mate moves the page down to the result).
  const [misses, setMisses] = useState(0);
  const [wrongShown, setWrongShown] = useState(false);
  const onFailed = useCallback((_p: Puzzle, info: FailedInfo) => {
    setAnswer(info.expectedSan);
    setMisses((n) => n + 1);
    setDay((d) => {
      // A first try that failed is remembered; solving it later the same day still counts as solved.
      if (d && loadDailyResult(d) !== 'solved') saveDailyResult(d, 'failed');
      return d;
    });
  }, []);
  // A miss does not give the answer away: "Try again", or "Show arrow" (then a solve no longer counts).
  const solver = usePuzzleSolver({
    mode: 'daily',
    onSolved,
    onFailed,
    hintOnFail: false,
    rated: true,
    awardXp: () => !revealedRef.current,
  });
  const { loadPuzzle } = solver;

  const fetchDaily = useCallback(async () => {
    setPhase('loading');
    try {
      const res = await fetch('/api/puzzles/daily');
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { day: string; puzzle: Puzzle };
      setDay(data.day);
      setPuzzle(data.puzzle);
      setAnswer(null);
      setArrowShown(false);
      setRevealed(loadDailyRevealed(data.day));
      if (loadDailyResult(data.day) === 'solved') {
        setPhase('done');
        return;
      }
      setPhase('playing');
      loadPuzzle(data.puzzle);
    } catch {
      setPhase('error');
    }
  }, [loadPuzzle]);

  useEffect(() => {
    void fetchDaily();
  }, [fetchDaily]);

  const taskRef = useRef<HTMLDivElement | null>(null);
  const retry = () => {
    if (!puzzle || (day && loadDailyResult(day) === 'solved')) return;
    setPhase('playing');
    loadPuzzle(puzzle);
    // The arrow, once shown, stays on the board for the next try.
    if (arrowShown) window.setTimeout(() => solver.showHint(), 0);
  };
  const retryRef = useRef(retry);
  retryRef.current = retry;

  // After a miss: the wrong move stays a moment, then the position comes back; "Wrong move" shows for a while.
  useEffect(() => {
    if (misses === 0) return;
    setWrongShown(true);
    const back = window.setTimeout(() => retryRef.current(), 700);
    const hide = window.setTimeout(() => setWrongShown(false), 2600);
    return () => {
      window.clearTimeout(back);
      window.clearTimeout(hide);
    };
  }, [misses]);

  const showArrow = () => {
    if (day) saveDailyRevealed(day);
    setRevealed(true);
    setArrowShown(true);
    setWrongShown(false);
    solver.showHint();
  };

  const side = puzzle ? sideToPlay(puzzle.fen) : null;
  // Someone who solved it already sees the mate on a board that does not move.
  const solvedBoard = useMemo(() => {
    if (phase !== 'done' || !puzzle) return null;
    const end = finalPosition(puzzle.fen, puzzle.moves);
    return {
      fen: end.fen,
      orientation: end.orientation,
      turnColor: end.check || end.orientation,
      dests: new Map<Key, Key[]>(),
      lastMove: end.lastMove as [Key, Key] | undefined,
      check: end.check,
      hintArrow: null,
      viewOnly: true,
      syncToken: 0,
      pendingPromotion: null,
      onUserMove: () => {},
      onSelectPromotion: () => {},
      onCancelPromotion: () => {},
    };
  }, [phase, puzzle]);
  // Until the puzzle is there the board is empty: another position on it, for a moment, looked like the puzzle itself.
  const waiting = phase === 'loading' && !puzzle;
  const mail = useSyncExternalStore(onDailyMailState, dailyMailState);
  /** The green button is the one for the email. */
  const mailOffered = tier !== 'guest' && (mail === 'off' || mail === 'new');
  // Only where the server can send emails.
  const [guestMail, setGuestMail] = useState(false);
  useEffect(() => {
    if (tier === 'guest') void resetIsOn().then(setGuestMail);
    else setGuestMail(false);
  }, [tier]);
  const finished = phase === 'solved' || phase === 'failed' || phase === 'done' || phase === 'practiced';
  // Read again when the puzzle is played: the day just played counts.
  const streak = useMemo(() => (day ? dailyStreak(loadDailyStore(), day) : null), [day, phase]);
  // On a phone the result sits under the board, below the bottom of the screen: once the puzzle is over it slides
  // into view, so "Checkmate!" and the next step are seen (most visitors come from Instagram on a phone).
  const resultRef = useRef<HTMLDivElement | null>(null);
  const justPlayed = phase === 'solved' || phase === 'failed' || phase === 'practiced';
  useEffect(() => {
    if (!justPlayed) return;
    if (!window.matchMedia?.('(max-width: 1023px)').matches) return;
    const t = window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }, 650);
    return () => window.clearTimeout(t);
  }, [justPlayed, phase]);
  const dateLabel = day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    : '';

  return (
    <TrainerLayout
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      board={
        <>
          {/* On a phone the task is said above the board, where the eye already is (the panel is under the board). It stays
              after the mate: taking it away moved the page up a line just before the result slid into view. */}
          {/* Shown from the start (empty until the puzzle is known), so the board never moves down under a finger. */}
          <div ref={taskRef} className="scroll-mt-3 lg:hidden flex items-center justify-center gap-2.5 min-h-[34px] -mb-1" data-testid="daily-task-mobile">
            {side && <TaskLine side={side} wrong={wrongShown} oneLine />}
          </div>
          <ChessboardPanel {...(solvedBoard ?? solver.boardProps)} {...(waiting ? { fen: EMPTY_FEN, viewOnly: true } : {})} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />
        </>
      }
      panel={
      <section id={id} aria-label="Daily puzzle" data-testid="daily-puzzle" className={`${CARD_CLASS} ${finished ? '!gap-3.5' : ''}`}>
        <div className="flex flex-col gap-1.5">
          <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" /> Daily puzzle{dateLabel && ` · ${dateLabel}`}
          </span>
          <h2 className="flex flex-wrap items-center gap-2.5 text-xl font-bold text-white tracking-tight">
            {side ? <TaskLine side={side} wrong={wrongShown} /> : 'Mate in 2'}
          </h2>
          {/* Once it is played, what to do next needs the room. */}
          {!finished && (
            <p className="text-sm font-medium text-white/70 leading-relaxed">
              A new puzzle every day, the same one for everybody. Your opponent has just moved: find the checkmate.
            </p>
          )}
        </div>

        {phase === 'loading' && <p className="text-sm font-medium text-white/60">Loading today&apos;s puzzle…</p>}

        {phase === 'error' && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-rose-300">The puzzle could not be loaded.</p>
            <button type="button" onClick={() => void fetchDaily()} className={SECONDARY_BUTTON_CLASS}>
              Try again
            </button>
          </div>
        )}

        {(phase === 'solved' || phase === 'done') && (
          // One card for the result: what happened, the streak, and when the next puzzle comes.
          <div
            ref={resultRef}
            className="scroll-mt-28 lg:scroll-mt-3 flex flex-col gap-2 rounded-xl border border-[#39ff88]/35 bg-[#39ff88]/[0.07] px-4 py-3.5"
            data-testid={phase === 'solved' ? 'daily-solved' : 'daily-done'}
          >
            <p className="flex items-center gap-2 text-lg font-bold text-[#39ff88]">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              {phase === 'solved' ? 'Checkmate! Well done.' : <>You solved today&apos;s puzzle!</>}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              {streak && <DailyStreakNote streak={streak} compact />}
              <span className="text-[13px] font-medium text-white/60">
                The next puzzle comes in {untilNextPuzzle(new Date())}.
              </span>
            </div>
          </div>
        )}

        {phase === 'playing' && misses > 0 && !arrowShown && (
          // After a miss: nothing moves; a quiet line, and the arrow for someone who is stuck.
          <div className="flex flex-col gap-2" data-testid="daily-missed">
            <p className="text-sm font-medium text-white/70">
              {revealed ? 'You saw the solution today, so a solve now is practice only.' : 'Not that one. Keep trying, or show the right move (then it no longer counts as solved).'}
            </p>
            <button type="button" onClick={showArrow} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="daily-show-arrow">
              <Eye className="w-4 h-4" aria-hidden="true" /> Show arrow
            </button>
          </div>
        )}

        {phase === 'playing' && arrowShown && (
          <p className="text-sm font-medium text-white/70" data-testid="daily-arrow-note">
            The arrow shows the right move{answer && <>: <strong className="text-white">{answer}</strong></>}.{' '}
            <span className="block mt-1">Solving it now is practice: it does not count as solved.</span>
          </p>
        )}

        {phase === 'practiced' && (
          <div ref={resultRef} className="scroll-mt-28 lg:scroll-mt-3 flex flex-col gap-2" data-testid="daily-practiced">
            <p className="flex items-center gap-2 text-lg font-bold text-white">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Checkmate, with the arrow&apos;s help.
            </p>
            <p className="text-sm font-medium text-white/70">
              It does not count as solved. A new puzzle comes in {untilNextPuzzle(new Date())}.
            </p>
          </div>
        )}

        {(phase === 'failed' || phase === 'practiced') && streak && (
          <div className="flex flex-col items-center gap-1.5">
            <DailyStreakNote streak={streak} />
          </div>
        )}

        {/* The moment somebody wants the next one: it comes by email. A guest needs an account for that, and the box for the emails is ticked
            there, since this is what was asked for. */}
        {finished && tier !== 'guest' && <RemindByEmail label="Email me tomorrow's puzzle" />}
        {finished && guestMail && (
          <a href={`${signUpHref('/daily')}&mail=1`} rel="nofollow" data-testid="daily-guest-mail" className={`${SECONDARY_BUTTON_CLASS} !px-2.5 !text-[15px] flex items-center justify-center gap-2 text-center no-underline`}>
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Email me tomorrow's puzzle</span>
          </a>
        )}

        {/* A guest who just solved it is at the best moment to hear what an account keeps. */}
        {tier === 'guest' && phase === 'solved' && (
          <GuestTrialEnd
            path="/daily"
            text="Create a free account to keep your daily puzzles, your streak and all your training results on every device."
          />
        )}

        {/* One green button on the screen: for a guest who just solved it that is "Create a free account". One puzzle a day
            here, so the way to more of them is Instagram. */}
        {finished && (
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href="/woodpecker"
              className={`${(tier === 'guest' && phase === 'solved') || mailOffered ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS} !px-2.5 !text-sm flex items-center justify-center gap-1.5 text-center no-underline`}
            >
              Keep training <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <FollowInstagram />
          </div>
        )}

        {day && finished && (
          <ShareButton
            compact
            text={dailyShareText(day, phase === 'solved' || phase === 'done' ? 'solved' : 'failed', phase === 'solved' ? firstTry : null)}
            card={dailyCard(phase === 'solved' || phase === 'done' ? 'solved' : 'failed', streak?.current ?? 0)}
          />
        )}

        <a href="/daily/archive" className="self-center text-sm font-semibold text-white/60 hover:text-white underline underline-offset-4" data-testid="daily-archive-link">
          Past puzzles and their solutions
        </a>
      </section>
      }
    />
  );
}
