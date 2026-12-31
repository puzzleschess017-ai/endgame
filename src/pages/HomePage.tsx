import { useEffect, useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import BarChart, { type BarDatum } from '../components/BarChart';
import DailyGoalCard from '../components/DailyGoalCard';
import DailyPuzzleMini from '../components/DailyPuzzleMini';
import DailyTrainingCard from '../components/DailyTrainingCard';
import GamesCard from '../components/GamesCard';
import PremiumCard from '../components/PremiumCard';
import ContinueCard from '../components/ContinueCard';
import NextBadgeCard from '../components/NextBadgeCard';
import RatingCard from '../components/RatingCard';
import MotifRadarCard from '../components/MotifRadarCard';
import { findResume, openBadges } from '../utils/resume';
import { dailyStreak, loadDailyStore, puzzleDay } from '../utils/daily';
import { collectBadgeStats, evaluateBadges } from '../utils/badges';
import { loadMotifStats, MOTIF_STATS_EVENT } from '../utils/motifStats';
import { loadRating } from '../utils/rating';
import { PROGRESS_EVENT } from '../utils/xp';
import { PremiumCrown } from '../components/ProfileMenu';
import WelcomeIntro from '../components/WelcomeIntro';
import { useAuth } from '../auth';
import { segmentClass } from '../components/panelUi';
import { dailySeries, dayKey } from '../utils/activity';
import { useSyncState } from '../sync';
import { dateLocale } from '../i18n';
import { readSavedUsername } from '../utils/profile';
import { collectOverview } from '../utils/stats';
import { setPageTitle } from '../utils/pageTitle';

const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];

const CARD_BASE =
  'bg-[#171717] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(0,0,0,0.45)]';

/** "2026-11-24" -> a local Date at noon. */
function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

function labels(day: string, range: Range): { label: string; fullLabel: string } {
  const date = parseDay(day);
  // In the language of the page ("Sat" / "sub" / "Sa."), so the charts don't stay in English.
  const weekday = date.toLocaleDateString(dateLocale, { weekday: 'short' });
  const short = date.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' });
  return { label: range === 7 ? weekday : short, fullLabel: `${weekday} ${short}` };
}

/** Landing page: a dashboard with the overview of your training and charts over time. */
export default function HomePage() {
  // Read again when the results of the account arrive (a sync after the page opened).
  const syncState = useSyncState();
  const syncVersion = syncState.version;
  // Read again when a result is saved on this page or in another tab (a badge, the rating).
  const [progressVersion, setProgressVersion] = useState(0);
  useEffect(() => {
    const bump = () => setProgressVersion((v) => v + 1);
    window.addEventListener(PROGRESS_EVENT, bump);
    window.addEventListener(MOTIF_STATS_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, bump);
      window.removeEventListener(MOTIF_STATS_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);
  const overview = useMemo(() => collectOverview(), [syncVersion, progressVersion]);
  const badges = useMemo(() => evaluateBadges(collectBadgeStats()), [syncVersion, progressVersion]);
  const motifStats = useMemo(() => loadMotifStats(), [syncVersion, progressVersion]);
  const rating = useMemo(() => loadRating(), [syncVersion, progressVersion]);
  const resume = useMemo(() => findResume(), [syncVersion, progressVersion]);
  const [username] = useState(() => readSavedUsername());
  const [range, setRange] = useState<Range>(7);
  const { session, tier } = useAuth();
  // The dashboard is for people with an account, even before their first session (a new account has no results yet).
  // A guest always sees the introduction: a guest may train and forget to sign in, so the results stay out of sight
  // until there is an account to keep them.
  const hasTrained = session !== null;
  // Until the account's results have been read once (a few seconds at most), the numbers are this browser's and may be
  // old (training on another device): they are shown faded, with a note, instead of jumping from 0 to the real value.
  const [accountRead, setAccountRead] = useState(() => syncState.status === 'saved' || syncState.status === 'error');
  useEffect(() => {
    if (syncState.status === 'saved' || syncState.status === 'error') setAccountRead(true);
  }, [syncState.status]);
  useEffect(() => {
    const timer = window.setTimeout(() => setAccountRead(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);
  const loadingResults = session !== null && !accountRead;

  useEffect(() => {
    setPageTitle('Woodpecker & Blindfold Chess Training | Chess Tactics Guide');
  }, []);

  const series = useMemo(() => dailySeries(overview.log, range), [overview.log, range]);
  const toData = (pick: (p: (typeof series)[number]) => number | null): BarDatum[] =>
    series.map((p) => ({ key: p.day, ...labels(p.day, range), value: pick(p) }));

  // A new account has nothing to show yet: a row of zeros and empty charts says less than one line.
  const anyTraining = Object.values(overview.log).some((day) => day.sessions > 0 || day.puzzles > 0);

  const rangeLabel = `last ${range} days`;

  const greeting = (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
    <h2 className="brand-name flex items-center gap-2.5 text-2xl sm:text-3xl text-white">
      {'Hello, '}
      {username || 'Guest'}
      {'!'}
      {tier === 'premium' && <PremiumCrown className="w-6 h-6 sm:w-7 sm:h-7" />}
    </h2>
    </div>
  );

  return (
    <AppShell username={username} heading={session ? greeting : undefined}>
      <div className={`w-full max-w-[1080px] min-[1700px]:max-w-[1400px] mx-auto flex flex-col ${hasTrained ? 'gap-5 sm:gap-6' : 'gap-8'}`} data-testid="home">

        {!hasTrained ? (
          <WelcomeIntro premium={tier === 'premium'} heroAside={<DailyPuzzleMini variant="hero" />} />
        ) : (
          <>
            <h1 className="sr-only">Home</h1>
            <div className="flex flex-col gap-4 sm:gap-5">
              <DailyTrainingCard loading={loadingResults} />
              {loadingResults ? (
                <div className={`${CARD_BASE} h-[220px] sm:h-[180px] animate-pulse`} aria-hidden="true" data-testid="daily-loading" />
              ) : (
                <DailyPuzzleMini />
              )}
              <GamesCard loading={loadingResults} />
              {!loadingResults && <PremiumCard />}
            </div>

            {loadingResults && (
              <p className="-mb-4 inline-flex items-center gap-2 text-sm font-semibold text-white/70" role="status" data-testid="results-loading">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-[#39ff88] animate-spin" aria-hidden="true" />
                Updating your results…
              </p>
            )}

            {/* Until the account's results are read, nothing of this browser's (maybe old) numbers is shown: grey cards
                hold the place, so no number jumps from an old value to the real one. */}
            {loadingResults ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true" data-testid="home-results-loading">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`${CARD_BASE} h-[180px] animate-pulse`} aria-hidden="true" />
                ))}
              </div>
            ) : (
            <div className="flex flex-col gap-8" data-testid="home-results">
            <div className="flex flex-col gap-4">
            {rating.games > 0 && <RatingCard rating={rating} />}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" data-testid="home-row">
              <DailyGoalCard log={overview.log} />
              <ContinueCard item={resume} />
              <NextBadgeCard
                badges={openBadges(badges, {
                  daily: dailyStreak(loadDailyStore(), puzzleDay()).playedToday,
                  trained: (overview.log[dayKey(Date.now())]?.sessions ?? 0) > 0,
                })}
              />
            </div>
            </div>

            {!anyTraining && (
              <p className={`${CARD_BASE} px-5 py-4 text-sm font-medium text-white/70`} data-testid="home-no-results">
                Your statistics and charts appear here after your first puzzles.
              </p>
            )}

            {anyTraining && (
            <>
            <section className="flex flex-col gap-4" aria-label="Training overview">
              <h3 className="text-xl font-bold text-white tracking-tight">Training Overview</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="overview">
                {overview.tiles.map((tile) => (
                  <div
                    key={tile.id}
                    data-testid={`tile-${tile.id}`}
                    className={`${CARD_BASE} px-5 py-4 flex flex-col gap-1.5`}
                  >
                    <span className="text-sm font-semibold text-white leading-snug">{tile.label}</span>
                    <span
                      className={`text-3xl font-bold tracking-tight tabular-nums ${tile.tone === 'good' ? 'text-[#39ff88]' : 'text-white'}`}
                      data-testid={`value-${tile.id}`}
                    >
                      {tile.value}
                    </span>
                    <span className="text-sm font-medium text-white/60 leading-snug">{tile.sub}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-4" aria-label="Training analytics">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Training Analytics</h3>
                  <p className="text-sm font-medium text-white/60">{`Performance trends across ${rangeLabel}`}</p>
                </div>
                <div className="flex gap-1 bg-[#171717] p-1 rounded-xl border border-white/10" role="group" aria-label="Time range">
                  {RANGES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={range === r}
                      onClick={() => setRange(r)}
                      className={`${segmentClass(range === r)} px-3.5`}
                    >
                      {r} Days
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <BarChart
                  id="sessions"
                  title="Daily Training Activity"
                  subtitle={`Sessions per day, ${rangeLabel}`}
                  data={toData((p) => p.sessions)}
                  color="#39ff88"
                  unit="sessions"
                  emptyText="No training in this period yet"
                  compact
                />
                <BarChart
                  id="minutes"
                  title="Training Time"
                  subtitle={`Minutes per day, ${rangeLabel}`}
                  data={toData((p) => p.minutes)}
                  color="#ffffff"
                  unit="min"
                  emptyText="No training in this period yet"
                  compact
                />
                <BarChart
                  id="puzzles"
                  title="Puzzles Solved"
                  subtitle={`Puzzles per day, ${rangeLabel}`}
                  data={toData((p) => p.puzzles)}
                  color="#fbbf24"
                  unit="puzzles"
                  emptyText="No puzzles solved in this period yet"
                  compact
                />
                <BarChart
                  id="accuracy"
                  title="Accuracy"
                  subtitle={`Correct answers per day, ${rangeLabel}`}
                  data={toData((p) => p.accuracy)}
                  color="#b3b3b3"
                  unit="%"
                  fixedMax={100}
                  formatValue={(v) => String(Math.round(v))}
                  emptyText="No answers in this period yet"
                  compact
                />
              </div>
              <MotifRadarCard stats={motifStats} />
              </div>
            </section>
            </>
            )}
            </div>
            )}

          </>
        )}
      </div>
    </AppShell>
  );
}
