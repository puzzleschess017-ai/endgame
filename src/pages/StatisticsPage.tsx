import { useEffect, useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import { MenuIcon, MODE_ITEMS } from '../components/menuItems';
import { useAuth } from '../auth';
import { useSyncVersion } from '../sync';
import { readSavedUsername } from '../utils/profile';
import { collectHomeStats } from '../utils/stats';
import LineChart from '../components/LineChart';
import { formatDuration } from '../utils/chessHelpers';
import { loadWoodpeckerHistory } from '../utils/woodpeckerHistory';
import { formatRating, isProvisional, loadRating } from '../utils/rating';
import { dateLocale } from '../i18n';
import { accuracyAxis, groupSets, speedSummary, type ProgressSet } from '../utils/progress';
import { setPageTitle } from '../utils/pageTitle';

const SETS_SHOWN = 20;
/** The last days with rated puzzles on the chart of the rating. */
const RATING_DAYS_SHOWN = 30;

function setLabel(set: ProgressSet): string {
  const date = new Date(set.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const cycles = set.cycles.length;
  return `${date} · ${set.puzzleCount} puzzles · ${cycles} ${cycles === 1 ? 'cycle' : 'cycles'}`;
}

const CARD_BASE =
  'bg-[#171717] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(0,0,0,0.45)]';

/** Personal records of every mode and the last Woodpecker cycles. */
export default function StatisticsPage() {
  const { session } = useAuth();
  const syncVersion = useSyncVersion();
  const stats = useMemo(() => collectHomeStats(), [syncVersion]);
  const [username] = useState(() => readSavedUsername());
  const sets = useMemo(() => groupSets(loadWoodpeckerHistory()).slice(0, SETS_SHOWN), [syncVersion]);
  const [chosenSet, setChosenSet] = useState<string | null>(null);
  const rating = useMemo(() => loadRating(), [syncVersion]);
  const ratingDays = Object.keys(rating.days).sort().slice(-RATING_DAYS_SHOWN);
  const ratingValues = ratingDays.map((d) => rating.days[d]);
  const progressSet = sets.find((s) => s.id === chosenSet) ?? sets[0];

  useEffect(() => {
    setPageTitle('Statistics | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', 'Your personal records in every chess training mode, saved on your account or in your browser.');
  }, []);

  const { recentCycles } = stats;

  return (
    <AppShell username={username}>
      <div className="w-full max-w-[860px] mx-auto flex flex-col gap-6" data-testid="statistics">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Statistics</h1>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-white/70">
            {session
              ? 'Your best results in every mode. They are saved on your account and follow you to every device.'
              : 'Your best results in every mode. As a guest they are saved in this browser only: create a free account to keep them on every device.'}
          </p>
        </div>

        <section className={`${CARD_BASE} p-6 flex flex-col gap-5`} data-testid="records" aria-label="Your records">
          <h2 className="text-lg font-bold text-white tracking-tight">Your records</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
            {MODE_ITEMS.map((item) => {
              const lines = stats.modes[item.id] ?? [];
              return (
                <div key={item.id} data-testid={`section-${item.id}`} className="flex flex-col gap-2">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                    <MenuIcon id={item.id} size={22} />
                    {item.label}
                  </h3>
                  {lines.length === 0 ? (
                    <p className="text-sm font-medium text-white/50" data-testid={`empty-${item.id}`}>
                      No results yet
                    </p>
                  ) : (
                    <dl className="flex flex-col gap-1.5">
                      {lines.map((line) => (
                        <div key={line.label} className="flex items-baseline justify-between gap-3 text-sm">
                          <dt className="font-medium text-white/70">{line.label}</dt>
                          <dd className="font-bold text-white tabular-nums text-right">{line.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {rating.games > 0 && (
          <section className={`${CARD_BASE} p-6 flex flex-col gap-4`} data-testid="rating" aria-label="Your puzzle rating">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Your puzzle rating</h2>
                <p className="text-4xl font-bold tracking-tight tabular-nums text-violet-300 mt-1" data-testid="rating-value">{formatRating(rating)}</p>
              </div>
              {rating.peak > 0 && <p className="text-sm font-semibold text-white/70 tabular-nums">{`Best: ${rating.peak}`}</p>}
            </div>
            {ratingDays.length >= 2 && (
              <LineChart
                id="rating"
                title="Day by day"
                subtitle="Your rating at the end of each day you trained"
                points={ratingDays.map((day, i) => {
                  const [y, m, d] = day.split('-').map(Number);
                  const label = new Date(y, m - 1, d, 12).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' });
                  // Four dates at most under the line, or they run into each other on a phone.
                  return { key: day, label: i % Math.ceil(ratingDays.length / 4) === 0 ? label : '', fullLabel: label, value: rating.days[day] };
                })}
                color="#a78bfa"
                unit=""
                xTitle="Date"
                min={Math.floor((Math.min(...ratingValues) - 20) / 50) * 50}
                max={Math.ceil((Math.max(...ratingValues) + 20) / 50) * 50}
              />
            )}
            <p className="text-sm font-medium text-white/60 leading-relaxed">
              It goes up when you solve a puzzle and down when you miss one. Puzzles of Puzzle Streak, Woodpecker and the daily puzzle count, each one once. Puzzle Sprint does not count, because there you race the clock.
              {isProvisional(rating) && <> <span>The question mark goes away after a few more puzzles.</span></>}
            </p>
          </section>
        )}

        {progressSet && (
          <section className={`${CARD_BASE} p-6 flex flex-col gap-4`} data-testid="progress" aria-label="Woodpecker progress">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Woodpecker progress</h2>
                <p className="text-sm font-medium text-white/60" data-testid="progress-summary">
                  {speedSummary(progressSet) ?? 'Finish a second cycle of the same puzzles to see your progress.'}
                </p>
              </div>
              {sets.length > 1 && (
                <label className="flex flex-col gap-1 text-xs font-semibold text-white/60">
                  Set of puzzles
                  <select
                    value={progressSet.id}
                    onChange={(e) => setChosenSet(e.target.value)}
                    className="rounded-lg bg-[#0b0b0b] border border-white/15 px-3 py-2 text-sm font-semibold text-white"
                    data-testid="progress-set"
                  >
                    {sets.map((s) => (
                      <option key={s.id} value={s.id}>
                        {setLabel(s)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <LineChart
                id="speed"
                title="Speed"
                subtitle="Seconds per puzzle in each cycle, lower is faster"
                points={progressSet.cycles.map((c) => ({
                  key: `c${c.cycle}`,
                  label: String(c.cycle),
                  fullLabel: `Cycle ${c.cycle} (${formatDuration(c.timeMs)})`,
                  value: c.seconds,
                }))}
                color="#ffffff"
                unit="s per puzzle"
                xTitle="Cycle"
                badge={`Latest: ${progressSet.cycles[progressSet.cycles.length - 1].seconds.toFixed(1)} s`}
                formatValue={(v) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
              />
              <LineChart
                id="accuracy"
                title="Accuracy"
                subtitle="Puzzles solved without a mistake in each cycle"
                points={progressSet.cycles.map((c) => ({
                  key: `c${c.cycle}`,
                  label: String(c.cycle),
                  fullLabel: `Cycle ${c.cycle} (${c.solved}/${c.total})`,
                  value: Math.round(c.accuracy),
                }))}
                color="#b3b3b3"
                unit="%"
                xTitle="Cycle"
                {...accuracyAxis(progressSet.cycles.map((c) => c.accuracy))}
                badge={`Latest: ${Math.round(progressSet.cycles[progressSet.cycles.length - 1].accuracy)}%`}
                formatValue={(v) => `${Math.round(v)}`}
              />
            </div>
          </section>
        )}

        {recentCycles.length > 0 && (
          <section className={`${CARD_BASE} p-6 flex flex-col gap-3`} data-testid="recent" aria-label="Recent Woodpecker cycles">
            <h2 className="text-lg font-bold text-white tracking-tight">Recent Woodpecker cycles</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold text-white/50">
                  <th className="py-1.5 font-semibold">Date</th>
                  <th className="py-1.5 font-semibold">Solved</th>
                  <th className="py-1.5 font-semibold">Accuracy</th>
                  <th className="py-1.5 font-semibold text-right">Time</th>
                </tr>
              </thead>
              <tbody>
                {recentCycles.map((cycle, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="py-2 font-medium text-white/70">{cycle.date}</td>
                    <td className="py-2 font-bold text-white tabular-nums">{cycle.puzzles}</td>
                    <td className="py-2 font-bold text-white tabular-nums">{cycle.accuracy}</td>
                    <td className="py-2 font-bold text-white tabular-nums text-right">{cycle.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </AppShell>
  );
}
