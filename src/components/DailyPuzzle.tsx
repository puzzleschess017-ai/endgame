import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import ChessboardPanel from './ChessboardPanel';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import { loadDailyResult, saveDailyResult, sideToPlay, type DailyResult } from '../utils/daily';

type Phase = 'loading' | 'error' | 'playing' | 'solved' | 'failed';

/** Today's puzzle (the same for everybody), playable straight away: no account, no setup. */
export default function DailyPuzzle({ id = 'daily-puzzle' }: { id?: string }) {
  const [appearance] = useAppearance();
  const [day, setDay] = useState<string | null>(null);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [answer, setAnswer] = useState<string | null>(null);
  const [earlier, setEarlier] = useState<DailyResult | null>(null);

  const onSolved = useCallback(() => {
    setPhase('solved');
    setDay((d) => {
      if (d) saveDailyResult(d, 'solved');
      return d;
    });
  }, []);
  const onFailed = useCallback((_p: Puzzle, info: FailedInfo) => {
    setAnswer(info.expectedSan);
    setPhase('failed');
    setDay((d) => {
      // A first try that failed is remembered; solving it later the same day still counts as solved.
      if (d && loadDailyResult(d) !== 'solved') saveDailyResult(d, 'failed');
      return d;
    });
  }, []);
  const solver = usePuzzleSolver({ mode: 'daily', onSolved, onFailed });
  const { loadPuzzle } = solver;

  const fetchDaily = useCallback(async () => {
    setPhase('loading');
    try {
      const res = await fetch('/api/puzzles/daily');
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { day: string; puzzle: Puzzle };
      setDay(data.day);
      setEarlier(loadDailyResult(data.day));
      setPuzzle(data.puzzle);
      setAnswer(null);
      setPhase('playing');
      loadPuzzle(data.puzzle);
    } catch {
      setPhase('error');
    }
  }, [loadPuzzle]);

  useEffect(() => {
    void fetchDaily();
  }, [fetchDaily]);

  const retry = () => {
    if (!puzzle) return;
    setAnswer(null);
    setPhase('playing');
    loadPuzzle(puzzle);
  };

  const side = puzzle ? sideToPlay(puzzle.fen) : null;
  const dateLabel = day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    : '';

  return (
    <section
      id={id}
      aria-label="Daily puzzle"
      data-testid="daily-puzzle"
      className="bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] p-4 sm:p-6 grid gap-5 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start"
    >
      <div className="w-full max-w-[520px] mx-auto">
        <ChessboardPanel {...solver.boardProps} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" /> Daily puzzle{dateLabel && ` · ${dateLabel}`}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Mate in 2{side && <span className="text-white/70">, {side} to play</span>}
          </h2>
          <p className="text-sm font-medium text-white/70 leading-relaxed">
            A new puzzle every day, the same one for everybody. Your opponent has just moved: find the checkmate.
          </p>
        </div>

        {phase === 'loading' && <p className="text-sm font-medium text-white/60">Loading today&apos;s puzzle…</p>}

        {phase === 'error' && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-rose-300">The puzzle could not be loaded.</p>
            <button type="button" onClick={() => void fetchDaily()} className={`${SECONDARY_BUTTON_CLASS} sm:w-auto`}>
              Try again
            </button>
          </div>
        )}

        {phase === 'playing' && earlier === 'solved' && (
          <p className="text-sm font-medium text-[#39ff88]">You already solved today&apos;s puzzle. Play it again if you like!</p>
        )}

        {phase === 'solved' && (
          <div className="flex flex-col gap-3" data-testid="daily-solved">
            <p className="flex items-center gap-2 text-lg font-bold text-[#39ff88]">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Checkmate! Well done.
            </p>
            <p className="text-sm font-medium text-white/70">Come back tomorrow for a new one, or keep going now:</p>
          </div>
        )}

        {phase === 'failed' && (
          <div className="flex flex-col gap-3" data-testid="daily-failed">
            <p className="flex items-center gap-2 text-lg font-bold text-rose-300">
              <XCircle className="w-5 h-5" aria-hidden="true" /> Not this time.
            </p>
            <p className="text-sm font-medium text-white/70">
              The arrow shows the right move{answer && <>: <strong className="text-white">{answer}</strong></>}.
            </p>
            <button type="button" onClick={retry} className={`${SECONDARY_BUTTON_CLASS} sm:w-auto flex items-center justify-center gap-2`}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Try again
            </button>
          </div>
        )}

        {(phase === 'solved' || phase === 'failed') && (
          <a href="/streak" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center gap-2 no-underline`}>
            More puzzles: Puzzle Streak <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
