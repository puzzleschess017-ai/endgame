import { SideDisc } from './PhoneBar';
import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Search,
  BookOpen,
  RotateCcw,
  Trophy,
  Lightbulb,
  Bookmark,
} from 'lucide-react';
import type { CycleResult, Puzzle, TrainingSession } from '../types';
import { formatDuration } from '../utils/chessHelpers';
import { cycleGoalMs } from '../utils/cycleGoal';
import { selectReview, type ReviewItem } from '../utils/review';
import GuestTrialEnd from './GuestTrialEnd';
import PremiumOffer, { PremiumOfferLink } from './PremiumOffer';
import { ACCESS } from '../utils/access';
import SessionXp, { SessionRating } from './SessionXp';
import ShareButton from './ShareButton';
import { levelFor, loadXp } from '../utils/xp';
import type { ShareCardSpec } from '../utils/shareCard';

/** The text and the picture for "Share" after a Woodpecker cycle. */
function woodpeckerShare(results: CycleResult[], totalCycles: number, puzzles: number): { text: string; card: ShareCardSpec } | null {
  const last = results[results.length - 1];
  if (!last) return null;
  const first = results[0];
  const time = formatDuration(last.totalTimeMs);
  const accuracy = `${Math.round(last.accuracy)}%`;
  const stats = [
    { label: 'Accuracy', value: accuracy },
    { label: 'Puzzles', value: String(puzzles) },
  ];
  if (first && first !== last) stats.push({ label: 'Cycle 1', value: formatDuration(first.totalTimeMs) });
  stats.push({ label: 'Level', value: String(levelFor(loadXp().total).level) });
  return {
    text: `Woodpecker Method, cycle ${last.cycleNumber} of ${totalCycles}: ${puzzles} puzzles in ${time}, ${accuracy} accuracy. https://www.chesstacticsguide.com/woodpecker`,
    card: {
      kicker: 'Woodpecker Method',
      title: `Cycle ${last.cycleNumber} of ${totalCycles}`,
      big: time,
      bigLabel: 'total time',
      stats,
      footer: 'Train the Woodpecker Method for free',
    },
  };
}

interface TrainingSidebarProps {
  session: TrainingSession;
  currentPuzzle: Puzzle;
  playerColor: 'white' | 'black';
  feedback: { type: 'idle' | 'continue' | 'error' | 'solved' | 'hint'; message: string };
  hintActive: boolean;
  onRequestHint: () => void;
  onNextPuzzle: () => void;
  paused: boolean;
  onTogglePause: () => void;
  /** How many moves of a missed puzzle's line are on the board while it is being looked through, else null. */
  solutionStep: number | null;
  onShowSolution: () => void;
  onSolutionStep: (step: number) => void;
  /** Board Analysis with this puzzle's line. */
  analysisHref: string;
  onResetSession: () => void;
  /** Puts the set away to go on with later, and opens the settings; left out where the plan does not save sets. */
  onSaveSet?: () => void;
  /** The set is one of the saved ones: its place is kept, so there is nothing to end. */
  saved?: boolean;
  /** Why the set could not be saved. */
  saveError?: string | null;
  onStartNextCycleNow: () => void;
  onRepeatSameSet: () => void;
  /** Starts a run with only the given puzzles (the missed and the slowest of the last cycle). */
  onStartReview: (items: ReviewItem[]) => void;
  /** Leaves a review for the run it came from: straight into its next cycle (true) or as it was left (false). */
  onResumeAfterReview: (startNext: boolean) => void;
  /** A guest's trial set: both cycles are played, then a free account is needed to go on. */
  guest?: boolean;
}

export default function TrainingSidebar({
  session,
  currentPuzzle,
  playerColor,
  feedback,
  hintActive,
  onRequestHint,
  onNextPuzzle,
  paused,
  onTogglePause,
  solutionStep,
  onShowSolution,
  onSolutionStep,
  analysisHref,
  onResetSession,
  onSaveSet,
  saved = false,
  saveError = null,
  onStartNextCycleNow,
  onRepeatSameSet,
  onStartReview,
  onResumeAfterReview,
  guest = false,
}: TrainingSidebarProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const endSession = (
    <EndSession confirm={confirmReset} setConfirm={setConfirmReset} onReset={onResetSession} onSave={onSaveSet} saved={saved} error={saveError} offer={!guest && !onSaveSet && !(session.review && !session.resume)} />
  );

  const totalPuzzles = session.puzzles.length;
  const attemptedCount = session.cycleCorrect + session.cycleIncorrect;
  const accuracyPct =
    attemptedCount > 0 ? ((session.cycleCorrect / attemptedCount) * 100).toFixed(1) : null;

  if (session.status === 'cycle_complete') {
    const latestResult: CycleResult | undefined =
      session.cycleResults[session.cycleResults.length - 1];
    const nextCycleNum = session.currentCycle + 1;
    const correct = latestResult?.correct ?? session.cycleCorrect;
    const accuracy = latestResult?.accuracy ?? Number(accuracyPct ?? 0);
    const share = woodpeckerShare(session.cycleResults, session.config.totalCycles, totalPuzzles);
    const previous = session.cycleResults.length > 1 ? session.cycleResults[session.cycleResults.length - 2] : undefined;
    const faster = previous && latestResult ? previous.totalTimeMs - latestResult.totalTimeMs : 0;

    const goal = session.review ? null : cycleGoalMs(session.cycleResults.slice(0, -1), totalPuzzles);
    const nextGoal = session.review ? null : cycleGoalMs(session.cycleResults, totalPuzzles);

    // One look: what the cycle gave, then the next step; the details come after.
    return (
      <div className="bg-[#171717] border border-white/10 rounded-2xl p-5 flex flex-col gap-3.5 shadow-[0_16px_44px_rgba(0,0,0,0.45)]" data-testid="cycle-complete">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-8 h-8 text-[#39ff88] shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <div className="text-xs font-bold text-[#39ff88] uppercase tracking-wider">Cycle Complete</div>
            <h2 className="text-xl font-bold text-white">
              {`Cycle ${latestResult?.cycleNumber ?? session.currentCycle} of ${session.config.totalCycles}`}
            </h2>
          </div>
          {/* The XP of this set so far, the same pill as while playing. */}
          <div className="shrink-0 flex flex-col items-end gap-1.5">
            <SessionXp sessionKey={`woodpecker-${session.id}`} />
            <SessionRating sessionKey={`woodpecker-${session.id}`} />
          </div>
        </div>

        <div className="grid grid-cols-3 rounded-xl bg-[#0d0d0d] border border-white/10 divide-x divide-white/10" data-testid="cycle-stats">
          <div className="px-3 py-2 text-center">
            <div className="text-xl font-bold text-[#39ff88] tabular-nums">{`${correct}/${totalPuzzles}`}</div>
            <div className="text-xs font-semibold text-white/60 mt-0.5">Solved</div>
          </div>
          <div className="px-3 py-2 text-center">
            <div className="text-xl font-bold text-white tabular-nums">{`${Math.round(accuracy)}%`}</div>
            <div className="text-xs font-semibold text-white/60 mt-0.5">Accuracy</div>
          </div>
          <div className="px-3 py-2 text-center">
            <div className="text-xl font-bold text-white tabular-nums">{formatDuration(latestResult?.totalTimeMs ?? session.cycleElapsedMs)}</div>
            <div className="text-xs font-semibold text-white/60 mt-0.5">Time</div>
          </div>
        </div>
        {faster >= 1000 && (
          <p className="-mt-1.5 text-sm font-semibold text-[#39ff88] text-center tabular-nums" data-testid="faster">
            {`${formatDuration(faster)} faster than the last cycle`}
          </p>
        )}

        {nextGoal !== null && (
          <div className="-mt-1 rounded-xl border border-white/10 bg-[#0d0d0d] px-3 py-2 flex items-center justify-between gap-3" data-testid="next-goal">
            <span className="text-xs font-semibold text-white/75">
              {goal !== null && latestResult && latestResult.totalTimeMs <= goal && <span className="block text-[#39ff88]">Goal reached</span>}
              <span className="block">Time goal for the next cycle</span>
            </span>
            <span className="text-lg font-bold text-white tabular-nums">{formatDuration(nextGoal)}</span>
          </div>
        )}

        {guest && (
          <p className="text-sm font-semibold text-white/80 leading-snug" data-testid="guest-next-cycle">
            {`Now the same ${totalPuzzles} puzzles again. Try to beat your time.`}
          </p>
        )}
        <button
          type="button"
          onClick={onStartNextCycleNow}
          data-testid="start-next-cycle"
          data-way-on
          className="w-full py-3 px-4 rounded-xl btn-shine bg-[#39ff88] hover:bg-[#5cff9d] text-[#0d0d0d] font-bold text-sm flex items-center justify-center gap-2 transition-all duration-150 shadow-[0_4px_16px_rgba(57,255,136,0.2)] cursor-pointer min-h-[44px] whitespace-nowrap"
        >
          <span>{`Start Cycle ${nextCycleNum}`}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        {!guest && <ReviewBox result={latestResult} onStart={onStartReview} midRun />}

        {session.cycleResults.length > 1 && <CycleHistoryTable results={session.cycleResults} />}

        {share && <ShareButton text={share.text} card={share.card} compact />}

        {!guest && endSession}
      </div>
    );
  }

  if (session.status === 'all_complete' && session.review) {
    const result: CycleResult | undefined = session.cycleResults[session.cycleResults.length - 1];
    const parent = session.resume;
    const goOn = parent?.status === 'cycle_complete';

    return (
      <div className="bg-[#171717] border border-white/10 rounded-2xl p-5 flex flex-col gap-3.5 shadow-[0_16px_44px_rgba(0,0,0,0.45)]" data-testid="review-complete">
        <div>
          <div className="text-xs font-bold text-[#39ff88] uppercase tracking-wider">Review Complete</div>
          <h2 className="text-xl font-bold text-white mt-1">
            {result ? `${result.correct} of ${result.correct + result.incorrect} solved` : 'Review finished'}
          </h2>
          {parent && (
            <p className="text-sm font-medium text-white/80 mt-1.5">
              {parent.status === 'cycle_complete'
                ? `This review is not one of your ${parent.config.totalCycles} cycles (${parent.cycleResults.length} done).`
                : `This review is not one of your ${parent.config.totalCycles} cycles (they are all done).`}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#0d0d0d] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs font-semibold text-white/70">Accuracy</div>
            <div className="text-xl font-bold text-white tabular-nums mt-0.5">{(result?.accuracy ?? 0).toFixed(1)}%</div>
          </div>
          <div className="bg-[#0d0d0d] border border-white/10 rounded-xl p-3.5">
            <div className="text-xs font-semibold text-white/70">Total Time</div>
            <div className="text-xl font-bold text-white tabular-nums mt-0.5">{formatDuration(result?.totalTimeMs ?? 0)}</div>
          </div>
        </div>

        <ReviewBox result={result} onStart={onStartReview} />

        <div className="flex flex-col gap-2.5 pt-1">
          {parent && (
            <button
              type="button"
              data-testid="review-resume"
              data-way-on
              onClick={() => onResumeAfterReview(true)}
              className="w-full py-3 px-4 rounded-xl btn-shine bg-[#39ff88] hover:bg-[#5cff9d] text-[#0d0d0d] font-bold text-sm flex items-center justify-center gap-2 transition-all duration-150 shadow-[0_4px_16px_rgba(57,255,136,0.2)] cursor-pointer min-h-[44px]"
            >
              <span>
                {goOn
                  ? `Continue with Cycle ${parent.currentCycle + 1} of ${parent.config.totalCycles}`
                  : 'Back to your results'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onResetSession}
            className="w-full py-3 px-4 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-white text-white text-sm font-semibold transition-all duration-150 cursor-pointer min-h-[44px]"
          >
            {parent ? 'End Training & New Settings' : 'New Settings'}
          </button>
        </div>
      </div>
    );
  }

  if (session.status === 'all_complete') {
    const first = session.cycleResults[0];
    const last = session.cycleResults[session.cycleResults.length - 1];
    const faster = first && last && first !== last ? first.totalTimeMs - last.totalTimeMs : 0;
    const share = woodpeckerShare(session.cycleResults, session.config.totalCycles, session.puzzles.length);

    // The result in one look, then straight to what comes next; the details after.
    return (
      <div className="bg-[#171717] border border-white/10 rounded-2xl p-5 flex flex-col gap-3.5 shadow-[0_16px_44px_rgba(0,0,0,0.45)]" data-testid="all-complete">
        <div className="flex items-center gap-3">
          <Trophy className="w-8 h-8 text-amber-300 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <div className="text-xs font-bold text-[#39ff88] uppercase tracking-wider">Training Complete</div>
            <h2 className="text-xl font-bold text-white">{`All ${session.config.totalCycles} Cycles Finished`}</h2>
          </div>
          <div className="shrink-0 flex flex-col items-end gap-1.5">
            <SessionXp sessionKey={`woodpecker-${session.id}`} />
            <SessionRating sessionKey={`woodpecker-${session.id}`} />
          </div>
        </div>

        {first && last && (
          <div className="grid grid-cols-3 rounded-xl bg-[#0d0d0d] border border-white/10 divide-x divide-white/10" data-testid="set-stats">
            <div className="px-3 py-2 text-center">
              <div className="text-xl font-bold text-white/70 tabular-nums">{formatDuration(first.totalTimeMs)}</div>
              <div className="text-xs font-semibold text-white/60 mt-0.5">Cycle 1</div>
            </div>
            <div className="px-3 py-2 text-center">
              <div className="text-xl font-bold text-[#39ff88] tabular-nums">{formatDuration(last.totalTimeMs)}</div>
              <div className="text-xs font-semibold text-white/60 mt-0.5">{`Cycle ${last.cycleNumber}`}</div>
            </div>
            <div className="px-3 py-2 text-center">
              <div className="text-xl font-bold text-white tabular-nums">{`${Math.round(last.accuracy)}%`}</div>
              <div className="text-xs font-semibold text-white/60 mt-0.5">Accuracy</div>
            </div>
          </div>
        )}
        {faster >= 1000 && (
          <p className="-mt-1.5 text-sm font-semibold text-[#39ff88] text-center tabular-nums">{`${formatDuration(faster)} faster than cycle 1`}</p>
        )}

        {/* A guest has now seen their own time drop: the moment to keep it. */}
        {guest ? (
          <GuestTrialEnd
            path="/woodpecker"
            text={`That is the Woodpecker Method. Create a free account to keep your times and train with sets of up to ${Math.max(...ACCESS.free.woodpecker.counts)} puzzles and ${Math.max(...ACCESS.free.woodpecker.cycles)} cycles.`}
          />
        ) : (
          <>
            {/* Side by side, so that the offer and the review under them fit on the screen too. */}
            <div className="grid grid-cols-2 gap-2" data-way-on>
              <button
                type="button"
                onClick={onRepeatSameSet}
                className="w-full py-2.5 px-3 rounded-xl btn-shine bg-[#39ff88] hover:bg-[#5cff9d] text-[#0d0d0d] font-bold text-sm transition-all duration-150 shadow-[0_4px_16px_rgba(57,255,136,0.2)] cursor-pointer min-h-[44px]"
              >
                Repeat Same Puzzle Set
              </button>
              <button
                type="button"
                onClick={onResetSession}
                className="w-full py-2.5 px-3 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-white text-white text-sm font-semibold transition-all duration-150 cursor-pointer min-h-[44px]"
              >
                New Settings
              </button>
              {onSaveSet && !saved && (
                <button type="button" onClick={onSaveSet} className={`${QUIET_CLASS} col-span-2 justify-self-center`} data-testid="save-set">
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save this set for later</span>
                </button>
              )}
              {session.own && (
                <a href="/games" data-testid="back-to-games" className="col-span-2 justify-self-center text-[13px] font-semibold text-white/75 hover:text-white underline underline-offset-4">
                  Back to your games
                </a>
              )}
            </div>

            <PremiumOffer
              from="woodpecker"
              text="Premium adds endgame sets, and sets made from the chances you missed in your own games."
            />

            <ReviewBox result={last} onStart={onStartReview} />
          </>
        )}

        {/* Of two cycles the times stand above already. */}
        {session.cycleResults.length > 2 && <CycleHistoryTable results={session.cycleResults} />}

        {share && <ShareButton text={share.text} card={share.card} compact />}
      </div>
    );
  }

  // Active training view
  const cycleNumbers = Array.from({ length: session.config.totalCycles }, (_, i) => i + 1);
  const puzzleSolved = feedback.type === 'solved';
  const goalMs = session.review ? null : cycleGoalMs(session.cycleResults, totalPuzzles);
  const overGoal = goalMs !== null && session.cycleElapsedMs > goalMs;
  const lineLength = currentPuzzle.moves.length;
  const secondary =
    'flex-1 py-2.5 px-3 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-white disabled:opacity-40 disabled:hover:border-white/20 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer min-h-[42px] whitespace-nowrap';

  return (
    <div className="bg-[#171717] border border-white/10 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_16px_44px_rgba(0,0,0,0.45)]">
      <div className="flex items-center gap-2">
        <SessionXp sessionKey={`woodpecker-${session.id}`} />
        <SessionRating sessionKey={`woodpecker-${session.id}`} />
      </div>
      {/* Cycle Progress Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold text-white tabular-nums">
            {`Cycle ${session.currentCycle} of ${session.config.totalCycles}`}
            {session.review && <span className="ml-2 text-xs font-bold text-[#39ff88] uppercase tracking-wider">Review</span>}
            {session.own && <span className="ml-2 text-xs font-bold text-white uppercase tracking-wider">Your Games</span>}
          </span>
          <span className="font-semibold text-white/80 tabular-nums">
            Puzzle {session.currentPuzzleIndex + 1} / {totalPuzzles}
          </span>
        </div>

        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${session.config.totalCycles}, minmax(0, 1fr))` }}
          aria-label="Cycle progress"
        >
          {cycleNumbers.map((c) => {
            const isCompleted = c < session.currentCycle;
            const isCurrent = c === session.currentCycle;
            const pct = isCurrent
              ? Math.round((session.currentPuzzleIndex / totalPuzzles) * 100)
              : isCompleted
                ? 100
                : 0;
            return (
              <div
                key={c}
                className="h-2 rounded-full bg-[#0d0d0d] overflow-hidden"
                title={`Cycle ${c}`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isCompleted || isCurrent ? 'bg-[#39ff88]' : 'bg-transparent'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Turn & Move Feedback Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl px-3.5 py-2.5 border text-sm flex items-center gap-2.5 min-h-[46px] ${
          feedback.type === 'error'
            ? 'bg-[#401a22] border-[#8f3848] text-[#ffd2cc]'
            : feedback.type === 'hint'
              ? 'bg-amber-400/10 border-amber-300/50 text-amber-100'
              : feedback.type === 'solved' || feedback.type === 'continue'
              ? 'bg-[#39ff88]/12 border-[#39ff88]/60 text-white'
              : 'bg-[#0d0d0d] border-white/10 text-white'
        }`}
      >
        {feedback.type === 'error' ? (
          <AlertCircle className="w-4 h-4 shrink-0 text-[#ff7b7b]" />
        ) : feedback.type === 'hint' ? (
          <Lightbulb className="w-4 h-4 shrink-0 text-amber-300" aria-hidden="true" />
        ) : feedback.type === 'solved' || feedback.type === 'continue' ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#39ff88]" />
        ) : (
          <SideDisc side={playerColor === 'white' ? 'white' : 'black'} />
        )}
        <span className="font-semibold leading-snug">{feedback.message}</span>
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        {paused ? (
          <button type="button" onClick={onTogglePause} className={secondary}>
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Resume</span>
          </button>
        ) : (
          <>
            {solutionStep !== null && (
              <div className="w-full flex items-center gap-2.5" data-testid="solution-controls">
                <button type="button" onClick={() => onSolutionStep(solutionStep - 1)} disabled={solutionStep <= 1} aria-label="Previous move" title="Previous move" className={secondary}>
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => onSolutionStep(solutionStep + 1)} disabled={solutionStep >= lineLength} aria-label="Next move" title="Next move" className={secondary}>
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
                <a href={analysisHref} target="_blank" rel="noopener" data-testid="analyse-puzzle" className={secondary}>
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>Analyse</span>
                </a>
              </div>
            )}

            {!puzzleSolved && solutionStep === null && (
              <button
                type="button"
                onClick={onRequestHint}
                disabled={hintActive}
                title="Using the arrow counts this puzzle as incorrect"
                className={secondary}
              >
                <Eye className="w-4 h-4" />
                <span>{hintActive ? 'Arrow Shown' : 'Show Arrow'}</span>
              </button>
            )}

            {session.currentPuzzleFailed && solutionStep === null && !puzzleSolved && (
              <button type="button" onClick={onShowSolution} data-testid="show-solution" className={secondary}>
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Show solution</span>
              </button>
            )}

            {(puzzleSolved || session.currentPuzzleFailed) && (
              <button
                type="button"
                onClick={onNextPuzzle}
                className="flex-1 py-2.5 px-3.5 rounded-xl btn-still bg-[#39ff88] hover:bg-[#5cff9d] text-[#0d0d0d] text-sm font-bold flex items-center justify-center gap-1.5 transition-all duration-150 shadow-[0_4px_14px_rgba(57,255,136,0.2)] cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                <span>Next Puzzle</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </>
        )}
      </div>

      {/* Live Statistics */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5">
          <div className="text-[11px] font-semibold text-white/70">Correct</div>
          <div className="text-lg font-bold text-[#39ff88] tabular-nums mt-0.5">
            {session.cycleCorrect}
          </div>
        </div>
        <div className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5">
          <div className="text-[11px] font-semibold text-white/70">Incorrect</div>
          <div className="text-lg font-bold text-[#ff7b7b] tabular-nums mt-0.5">
            {session.cycleIncorrect}
          </div>
        </div>
        <div className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5">
          <div className="text-[11px] font-semibold text-white/70">Accuracy</div>
          <div className="text-lg font-bold text-white tabular-nums mt-0.5">
            {accuracyPct === null ? '–' : `${accuracyPct}%`}
          </div>
        </div>
      </div>

      <div className="flex items-stretch gap-2.5">
        <div className="flex-1 grid grid-cols-2 gap-2.5">
          <div className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2">
            <div className="text-[11px] font-semibold text-white/70">Puzzle Time</div>
            <div className="text-sm font-bold text-white tabular-nums">{formatDuration(session.puzzleElapsedMs)}</div>
          </div>
          <div className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2">
            <div className="text-[11px] font-semibold text-white/70">Cycle Time</div>
            <div className={`text-sm font-bold tabular-nums ${overGoal ? 'text-[#ff7b7b]' : 'text-white'}`}>
              {formatDuration(session.cycleElapsedMs)}
              {goalMs !== null && (
                <span className="ml-1.5 text-[11px] font-semibold text-white/60" data-testid="cycle-goal">
                  <span>Goal</span> {formatDuration(goalMs)}
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? 'Resume' : 'Pause'}
          title={paused ? 'Resume' : 'Pause'}
          data-testid="pause"
          className="shrink-0 w-12 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-white text-white flex items-center justify-center cursor-pointer"
        >
          {paused ? <Play className="w-5 h-5" aria-hidden="true" /> : <Pause className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      {session.cycleResults.length > 0 && <CycleHistoryTable results={session.cycleResults} />}

      {session.review && session.resume && (
        <button
          type="button"
          data-testid="review-leave"
          onClick={() => onResumeAfterReview(false)}
          className="w-full py-2.5 px-3.5 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-white text-white text-sm font-semibold cursor-pointer min-h-[42px]"
        >
          Leave review and go back to your cycles
        </button>
      )}

      {endSession}
    </div>
  );
}

/** Every cycle's score and time, folded away so the result screen fits without scrolling. */
function CycleHistoryTable({ results }: { results: CycleResult[] }) {
  if (results.length === 0) return null;
  return (
    <details className="group border border-white/10 rounded-xl overflow-hidden bg-[#0d0d0d]" data-testid="cycle-history">
      <summary className="list-none cursor-pointer select-none px-3 py-2 text-xs font-semibold text-white/75 hover:text-white flex items-center justify-between">
        <span>{`All cycles (${results.length})`}</span>
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">▾</span>
      </summary>
      <table className="w-full text-xs text-left">
        <thead className="bg-[#141414] text-white/70 border-y border-white/10">
          <tr>
            <th className="py-2.5 px-3 font-semibold">Cycle</th>
            <th className="py-2.5 px-3 font-semibold">Score</th>
            <th className="py-2.5 px-3 font-semibold">Accuracy</th>
            <th className="py-2.5 px-3 font-semibold text-right">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10 tabular-nums font-medium">
          {results.map((r) => (
            <tr key={r.cycleNumber} className="text-white">
              <td className="py-2 px-3 font-bold">#{r.cycleNumber}</td>
              <td className="py-2 px-3">
                {r.correct}/{r.correct + r.incorrect}
              </td>
              <td className="py-2 px-3">{r.accuracy.toFixed(1)}%</td>
              <td className="py-2 px-3 text-right">{formatDuration(r.totalTimeMs)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** The missed and the slowest puzzles of a cycle, with a button to practise only them. */
function ReviewBox({ result, onStart, midRun }: { result: CycleResult | undefined; onStart: (items: ReviewItem[]) => void; midRun?: boolean }) {
  const review = selectReview(result?.attempts);
  if (review.items.length === 0) return null;
  const slowest = review.items.filter((i) => i.reason === 'slow').reduce((m, i) => Math.max(m, i.ms), 0);
  const parts = [
    review.missed > 0 ? `${review.missed} missed` : 'No puzzle missed',
    review.slow > 0 ? `${review.slow} slowest (up to ${formatDuration(slowest)})` : '',
  ].filter(Boolean);
  return (
    <div data-testid="review-box" className="rounded-xl border border-white/10 bg-[#0d0d0d] p-3 flex max-sm:flex-wrap items-center gap-x-3 gap-y-2.5">
      <div className="flex-1 min-w-0 max-sm:basis-40">
        <div className="text-sm font-bold text-white">Review</div>
        <p className="text-xs font-medium text-white/75 leading-snug tabular-nums">{parts.join(' · ')}</p>
        {midRun && <p className="text-xs font-medium text-white/55">One cycle, then you go on with your cycles.</p>}
      </div>
      <button
        type="button"
        data-testid="review-start"
        onClick={() => onStart(review.items)}
        className="shrink-0 max-sm:grow py-2 px-3 rounded-xl bg-[#171717] border border-[#39ff88]/60 hover:border-[#39ff88] text-white text-sm font-bold cursor-pointer min-h-[40px] whitespace-nowrap"
      >
        {`Practise these ${review.items.length}${midRun ? ' now' : ''}`}
      </button>
    </div>
  );
}

interface EndSessionProps {
  confirm: boolean;
  setConfirm: (v: boolean) => void;
  onReset: () => void;
  onSave?: () => void;
  saved: boolean;
  error: string | null;
  /** Not for a review, which is not a set. */
  offer: boolean;
}

const QUIET_CLASS = 'min-h-[36px] text-xs font-semibold text-white/75 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';

/** The ways out of a set: "Save for later" (Premium), and "End Session & Change Settings" with a confirmation. */
function EndSession({ confirm: confirmReset, setConfirm: setConfirmReset, onReset: onResetSession, onSave, saved, error, offer }: EndSessionProps) {
  return (
    <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
      {!confirmReset ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          {onSave && (
            <button type="button" onClick={onSave} className={QUIET_CLASS} data-testid="save-set">
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{saved ? 'Save and change settings' : 'Save this set for later'}</span>
            </button>
          )}
          {!(onSave && saved) && (
            <button type="button" onClick={() => setConfirmReset(true)} className={QUIET_CLASS} data-testid="end-session">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>End Session &amp; Change Settings</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 w-full justify-between">
            <span className="text-xs font-semibold text-[#ffd2cc]">End current training?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetSession();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#8f3848] hover:bg-[#a94255] text-white cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0d0d0d] border border-white/20 text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
          {offer && (
            <p className="text-xs font-semibold text-white/75">
              <PremiumOfferLink from="woodpecker-save" text="Premium saves your sets for later" />
            </p>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-xs font-semibold text-[#ffd2cc]">
          {error}
        </p>
      )}
    </div>
  );
}
