import { PhoneTask } from '../components/PhoneBar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck, CheckCircle2, XCircle } from 'lucide-react';
import ChessboardPanel from '../components/ChessboardPanel';
import PremiumOffer from '../components/PremiumOffer';
import { useAuth } from '../auth';
import { dateLocale } from '../i18n';
import { ACCESS } from '../utils/access';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, StatTile } from '../components/panelUi';
import TrainerLayout from '../components/TrainerLayout';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import { readSavedUsername } from '../utils/profile';
import { markTrainingStart, recordRunEnd, recordSolvedPuzzle } from '../utils/activity';
import NextPuzzleClock from '../components/NextPuzzleClock';
import { usePuzzleDay } from '../hooks/usePuzzleDay';
import { activeCount, dayKey, dueItems, loadReview, nextDue, openReview, reviewResult, saveReview, REVIEW_EVENT, type ReviewItem } from '../utils/mistakeReview';
import { setPageTitle } from '../utils/pageTitle';

/** How long "Solved" shows before the next puzzle comes by itself. */
const AUTO_NEXT_MS = 900;

type Phase = 'start' | 'playing' | 'result' | 'done';

/** The puzzle as the solver plays it. */
function asPuzzle(item: ReviewItem): Puzzle {
  return {
    puzzleId: item.puzzle.puzzleId,
    fen: item.puzzle.fen,
    moves: item.puzzle.moves,
    rating: item.puzzle.rating,
    ratingDeviation: 0,
    popularity: 0,
    themes: item.puzzle.themes,
    numMoves: Math.max(1, Math.ceil((item.puzzle.moves.length - 1) / 2)),
    ...(item.puzzle.alternatives ? { alternatives: item.puzzle.alternatives } : {}),
  };
}

/** "Friday 25 December", written the way the language of the page writes it. */
function niceDay(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** The day of the next review; when it is the coming one, the same clock as beside the daily puzzle. */
function NextReview({ day }: { day: string }) {
  if (day === dayKey(new Date(), 1)) return <NextPuzzleClock className="font-bold text-white" testId="review-clock" />;
  return <span translate="no">{niceDay(day)}</span>;
}

/**
 * Review: the puzzles missed in the other modes come back on a schedule (tomorrow, after 3 days, after 7). Solved
 * each time, a puzzle is learned and leaves the queue; missed, it starts again (src/utils/mistakeReview.ts).
 */
export default function ReviewPage() {
  useEffect(() => setPageTitle('Review your mistakes'), []);
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(REVIEW_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(REVIEW_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  const [phase, setPhase] = useState<Phase>('start');
  // The puzzles of this session: those due when it started.
  const [list, setList] = useState<ReviewItem[]>([]);
  const [index, setIndex] = useState(0);
  const [lastSolved, setLastSolved] = useState<boolean | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState({ solved: 0, missed: 0 });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const all = useMemo(() => loadReview(), [version, phase]);
  // A free account has its newest mistakes open; the older ones wait (nothing is deleted) and Premium opens them all.
  const limit = ACCESS[useAuth().tier].review;
  const queue = useMemo(() => openReview(all, limit), [all, limit]);
  // The day changes at midnight UTC, with the daily puzzle: what is due then shows up without a reload.
  const today = usePuzzleDay();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const due = useMemo(() => dueItems(queue, new Date()), [queue, today]);
  const total = activeCount(queue);
  const locked = activeCount(all) - total;
  const next = nextDue(queue, new Date());
  const soon = next !== null && next === dayKey(new Date(), 1);

  const finishOne = useCallback((puzzle: Puzzle, solved: boolean) => {
    saveReview(reviewResult(loadReview(), puzzle.puzzleId, solved, new Date()));
    if (solved) recordSolvedPuzzle();
    setScore((s) => (solved ? { ...s, solved: s.solved + 1 } : { ...s, missed: s.missed + 1 }));
    setLastSolved(solved);
    setPhase('result');
  }, []);
  const onSolved = useCallback((p: Puzzle) => finishOne(p, true), [finishOne]);
  const onFailed = useCallback(
    (p: Puzzle, info: FailedInfo) => {
      setAnswer(info.expectedSan);
      finishOne(p, false);
    },
    [finishOne],
  );
  // A miss here is already in the queue: the solver does not add it again.
  const solver = usePuzzleSolver({ mode: 'review', onSolved, onFailed, recordMistakes: false });

  const play = (items: ReviewItem[], at: number) => {
    setAnswer(null);
    setLastSolved(null);
    setIndex(at);
    setPhase('playing');
    solver.loadPuzzle(asPuzzle(items[at]));
  };
  const start = () => {
    if (due.length === 0) return;
    markTrainingStart();
    setScore({ solved: 0, missed: 0 });
    setList(due);
    play(due, 0);
  };
  const goOn = () => {
    if (index + 1 < list.length) {
      play(list, index + 1);
      return;
    }
    recordRunEnd('review', score.missed);
    setPhase('done');
  };

  // A solved puzzle moves on to the next one by itself, after a moment to see "Solved"; a missed one waits for the
  // button, so the right move can be read.
  const goOnRef = useRef(goOn);
  goOnRef.current = goOn;
  useEffect(() => {
    if (phase !== 'result' || lastSolved !== true) return;
    const timer = window.setTimeout(() => goOnRef.current(), AUTO_NEXT_MS);
    return () => window.clearTimeout(timer);
  }, [phase, lastSolved, index]);

  const current = list[index];
  const training = phase === 'playing' || phase === 'result';
  const solvedText = current && current.box + 1 >= 3 ? 'Solved. This one is learned!' : 'Solved. It comes back later.';

  return (
    <TrainerLayout
      setupFirst={phase === 'start' || phase === 'done'}
      playing={phase === 'playing'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={
        // It stays after the answer, so the board does not jump up and down between two puzzles.
        !training || !current ? undefined : phase === 'result' ? (
          <PhoneTask text={lastSolved ? solvedText : 'Not this time.'} right={`${index + 1}/${list.length}`} />
        ) : (
          <PhoneTask side={solver.playerColor} text={`Find the best move for ${solver.playerColor === 'white' ? 'White' : 'Black'}`} right={`${index + 1}/${list.length}`} />
        )
      }
      board={<ChessboardPanel {...solver.boardProps} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />}
      panel={
        <div className={CARD_CLASS} data-testid="review-panel">
          {/* On a phone the panel is under the board: during the review the result and "Next puzzle" come first there. */}
          <div className={training ? 'max-lg:sr-only' : undefined}>
            <h1 className="text-xl font-bold text-white tracking-tight">Review your mistakes</h1>
            <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
              Puzzles you missed come back tomorrow, then after 3 days, then after 7. Solve one every time and it is learned.
            </p>
          </div>

          {phase === 'start' && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <StatTile label="Due today" value={String(due.length)} tone={due.length > 0 ? 'good' : undefined} />
                <StatTile label="In the queue" value={String(total)} />
              </div>
              {due.length > 0 ? (
                <button type="button" onClick={start} className={PRIMARY_BUTTON_CLASS} data-testid="review-start">
                  Start review
                </button>
              ) : (
                <p className="flex items-start gap-2 text-sm font-medium text-white/75" data-testid="review-empty">
                  <CalendarCheck className="w-4 h-4 mt-0.5 shrink-0 text-[#39ff88]" aria-hidden="true" />
                  {total === 0 ? (
                    'Nothing to review. The puzzles you miss in Woodpecker, Puzzle Streak, Puzzle Survival, Puzzle Sprint and the daily puzzle will come back here.'
                  ) : (
                    // When it is the coming day, the same clock as beside the daily puzzle: both come at midnight UTC.
                    <span>
                      {soon ? 'Nothing due today. Next review in' : 'Nothing due today. Next review:'} {soon ? <NextPuzzleClock className="font-bold text-white" testId="review-clock" /> : <span translate="no">{niceDay(next ?? '')}</span>}
                    </span>
                  )}
                </p>
              )}
              <a href="/streak" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center no-underline`}>
                Train new puzzles
              </a>
              {locked > 0 && <PremiumOffer from="review" text={`Your ${total} newest mistakes are open. ${locked} older ones wait: one opens when you learn one, and Premium opens them all.`} />}
            </>
          )}

          {training && current && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <StatTile label="Puzzle" value={`${index + 1} / ${list.length}`} />
                <StatTile label="Solved" value={String(score.solved)} tone="good" />
                <StatTile label="Missed" value={String(score.missed)} />
              </div>
              {phase === 'playing' && (
                <p className="text-center text-sm font-semibold text-white/80" aria-live="polite">
                  {`Find the best move for ${solver.playerColor === 'white' ? 'White' : 'Black'}`}
                </p>
              )}
              {phase === 'result' && (
                <div className="flex flex-col gap-2.5" role="status" data-testid="review-result">
                  {lastSolved ? (
                    <p className="flex items-center gap-2 font-bold text-[#39ff88]">
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      {solvedText}
                    </p>
                  ) : (
                    <p className="flex items-center gap-2 font-bold text-rose-300">
                      <XCircle className="w-5 h-5" aria-hidden="true" />
                      <span>
                        Not this time{answer && <>: the move was <span className="text-white">{answer}</span></>}. It comes back tomorrow.
                      </span>
                    </p>
                  )}
                  {/* After a solved one the next comes by itself in a moment: the page does not move for the button. */}
                  <button type="button" onClick={goOn} className={PRIMARY_BUTTON_CLASS} data-way-on={lastSolved ? undefined : true} data-testid="review-next">
                    {index + 1 < list.length ? 'Next puzzle' : 'Finish'}
                  </button>
                </div>
              )}
            </>
          )}

          {phase === 'done' && (
            <div className="flex flex-col gap-2.5" role="status" data-testid="review-done">
              <p className="flex items-center gap-2 text-lg font-bold text-[#39ff88]">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Review done for today
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <StatTile label="Solved" value={String(score.solved)} tone="good" />
                <StatTile label="Missed" value={String(score.missed)} />
              </div>
              <p className="text-sm font-medium text-white/70">
                {next ? (
                  <>
                    {soon ? 'Next review in' : 'Next review:'} {soon ? <NextPuzzleClock className="font-bold text-white" testId="review-clock" /> : <span translate="no">{niceDay(next)}</span>}
                  </>
                ) : (
                  'The queue is empty: every puzzle is learned.'
                )}
              </p>
              <a href="/" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center no-underline`}>
                Back to the Dashboard
              </a>
            </div>
          )}
        </div>
      }
    />
  );
}
