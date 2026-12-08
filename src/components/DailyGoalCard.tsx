import { useEffect, useState } from 'react';
import { Check, Flame } from 'lucide-react';
import { lastDays, type ActivityLog } from '../utils/activity';
import {
  GOAL_OPTIONS,
  celebrationDue,
  goalProgress,
  goalStreak,
  loadCelebrated,
  loadGoal,
  saveCelebrated,
  saveGoal,
} from '../utils/goal';

/** "Mo", "Tu"… for a day key, in English (the page translation takes it from there). */
function weekday(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12).toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2);
}

/**
 * Today's puzzles against the goal, the days in a row the goal was reached, the last seven days (a dot for each day
 * trained) and the choice of goal. Small enough to share a row with two other cards.
 */
export default function DailyGoalCard({ log }: { log: ActivityLog }) {
  const [goal, setGoal] = useState(() => loadGoal());
  const progress = goalProgress(log, goal);
  const streak = goalStreak(log, goal);
  const week = lastDays(7);
  const [celebrate, setCelebrate] = useState(false);
  // Reaching the goal (also when it was reached on another page): a short glow and a small shake, once for each goal reached.
  useEffect(() => {
    if (!celebrationDue(progress.reached, loadCelebrated(), progress.goal)) return;
    saveCelebrated(progress.goal);
    setCelebrate(true);
  }, [progress.reached, progress.goal]);
  const pick = (value: number) => {
    setGoal(value);
    saveGoal(value);
  };
  return (
    <section
      aria-label="Daily goal"
      data-testid="daily-goal"
      onAnimationEnd={() => setCelebrate(false)}
      className={`bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] px-5 py-4 flex flex-col gap-3 ${celebrate ? 'goal-celebrate' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-white/70">Daily goal</h3>
        <span
          className={`flex items-center gap-1 text-sm font-bold tabular-nums ${streak.current > 0 ? 'text-[#39ff88]' : 'text-white/60'}`}
          data-testid="goal-streak"
          title={streak.best === 1 ? 'Best: 1 day' : `Best: ${streak.best} days`}
        >
          <Flame className="w-4 h-4" aria-hidden="true" />
          <span data-testid="goal-streak-value">{streak.current}</span>
          <span className="text-xs font-semibold text-white/60">{streak.current === 1 ? 'day in a row' : 'days in a row'}</span>
        </span>
      </div>

      <p className="text-3xl font-bold tracking-tight tabular-nums text-white leading-none" data-testid="goal-text">
        {progress.today} <span className="text-white/45 text-2xl">/ {progress.goal}</span>
        <span className="ml-2 text-sm font-semibold text-white/60">puzzles today</span>
      </p>

      <div
        role="progressbar"
        aria-label="Today's progress"
        aria-valuemin={0}
        aria-valuemax={progress.goal}
        aria-valuenow={Math.min(progress.today, progress.goal)}
        className="h-2.5 rounded-full bg-[#101b2f] overflow-hidden"
      >
        <div
          data-testid="goal-bar"
          className={`h-full rounded-full transition-all duration-300 ${progress.reached ? 'bg-[#39ff88]' : 'bg-[#38bdf8]'}`}
          style={{ width: `${progress.percent}%` }}
        />
      </div>

      {/* This week: a dot for every day with training, today ringed. */}
      <ol className="flex justify-between" aria-label="This week" data-testid="goal-week">
        {week.map((day, i) => {
          const trained = (log[day]?.sessions ?? 0) > 0;
          const today = i === week.length - 1;
          return (
            <li key={day} className="flex flex-col items-center gap-1" data-trained={trained}>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center ${trained ? 'bg-[#39ff88]' : 'bg-[#101b2f] border border-white/10'} ${today ? 'ring-2 ring-white/50 ring-offset-2 ring-offset-[#16233b]' : ''}`}
              >
                {trained && <Check className="w-3 h-3 text-[#0b1424]" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className={`text-[11px] font-semibold ${today ? 'text-white' : 'text-white/45'}`}>{weekday(day)}</span>
            </li>
          );
        })}
      </ol>

      <div className="flex items-center justify-between gap-3 mt-auto">
        <p className="text-sm font-medium text-white/70" data-testid="goal-note">
          {progress.reached ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-[#39ff88]">
              <Check className="w-4 h-4" aria-hidden="true" /> Goal reached
            </span>
          ) : (
            `${progress.goal - progress.today} more to reach today's goal`
          )}
        </p>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-white/60 shrink-0">
          Goal
          <select
            value={goal}
            onChange={(e) => pick(Number(e.target.value))}
            data-testid="goal-select"
            className="rounded-lg bg-[#101b2f] border border-white/15 px-2 py-1 text-sm font-bold text-white cursor-pointer"
          >
            {(GOAL_OPTIONS as readonly number[]).includes(goal) ? null : <option value={goal}>{goal}</option>}
            {GOAL_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
