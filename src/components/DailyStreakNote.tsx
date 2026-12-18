import { Flame } from 'lucide-react';
import type { DailyStreak } from '../utils/daily';

/**
 * The daily puzzle streak: "5 days in a row" once today's puzzle is played, or a nudge to keep it while it is not.
 * Nothing before the first daily puzzle.
 */
export default function DailyStreakNote({ streak, compact = false }: { streak: DailyStreak; compact?: boolean }) {
  if (streak.current === 0 && streak.best === 0) return null;
  // Named "daily puzzle", so it is not mixed up with the goal streak and the training streak on the Dashboard.
  const days = streak.current === 1 ? 'Daily puzzle: 1 day in a row' : `Daily puzzle: ${streak.current} days in a row`;
  if (streak.current > 0 && !streak.playedToday) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300" data-testid="daily-streak">
        <Flame className="w-4 h-4" aria-hidden="true" />
        {streak.current === 1 ? "Play today's puzzle to keep your streak going" : `Play today's puzzle to keep your ${streak.current}-day streak`}
      </span>
    );
  }
  if (streak.current === 0) {
    return compact ? null : (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60" data-testid="daily-streak">
        <Flame className="w-4 h-4" aria-hidden="true" />
        {`Best daily puzzle streak: ${streak.best} ${streak.best === 1 ? 'day' : 'days'}`}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#fb923c]" data-testid="daily-streak">
      <Flame className="w-4 h-4" aria-hidden="true" />
      {days}
      {!compact && streak.best > streak.current && (
        <>
          <span className="font-semibold text-white/50" aria-hidden="true">·</span>
          <span className="font-semibold text-white/50">{`best ${streak.best}`}</span>
        </>
      )}
    </span>
  );
}
