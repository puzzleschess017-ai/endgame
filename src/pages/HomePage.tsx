import { useEffect, useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import BarChart, { type BarDatum } from '../components/BarChart';
import DailyGoalCard from '../components/DailyGoalCard';
import DailyPuzzleMini from '../components/DailyPuzzleMini';
import { ArrowRight, CalendarDays, EyeOff, Flame } from 'lucide-react';
import { dailyStreak, loadDailyStore, puzzleDay } from '../utils/daily';
import ReviewBanner from '../components/ReviewBanner';
import { loadReview } from '../utils/mistakeReview';
import ContinueCard from '../components/ContinueCard';
import { findResume } from '../utils/resume';
import { PROGRESS_EVENT } from '../utils/xp';
import { PremiumCrown } from '../components/ProfileMenu';
import WelcomeIntro from '../components/WelcomeIntro';
import { useAuth } from '../auth';
import { dailySeries } from '../utils/activity';
import { useSyncVersion } from '../sync';
import { readSavedUsername } from '../utils/profile';
import FloatingSocial from '../components/FloatingSocial';
import { collectOverview } from '../utils/stats';
import { loadBestStreak } from '../utils/streak';
import { setPageTitle } from '../utils/pageTitle';

const CARD_BASE =
  'bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)]';

/** "2026-11-24" -> a local Date at noon. */
function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/** Landing page: what to do next (continue, today's goal, quick starts) and this week at a glance. The full numbers are on Statistics. */
export default function HomePage() {
  // Read again when the results of the account arrive (a sync after the page opened).
  const syncVersion = useSyncVersion();
  // Read again when a result is saved on this page or in another tab (a badge, the rating).
  const [progressVersion, setProgressVersion] = useState(0);
  useEffect(() => {
    const bump = () => setProgressVersion((v) => v + 1);
    window.addEventListener(PROGRESS_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);
  const overview = useMemo(() => collectOverview(), [syncVersion, progressVersion]);
  const reviewQueue = useMemo(() => loadReview(), [syncVersion, progressVersion]);
  const resume = useMemo(() => findResume(), [syncVersion, progressVersion]);
  const daily = useMemo(() => dailyStreak(loadDailyStore(), puzzleDay()), [syncVersion, progressVersion]);
  const bestStreak = useMemo(() => loadBestStreak(), [syncVersion, progressVersion]);
  const weekSeries = useMemo(() => dailySeries(overview.log, 7), [overview.log]);
  const weekData: BarDatum[] = weekSeries.map((p) => {
    const date = parseDay(p.day);
    const weekday = date.toLocaleDateString('en-GB', { weekday: 'short' });
    return { key: p.day, label: weekday, fullLabel: `${weekday} ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, value: p.puzzles };
  });
  const week = useMemo(() => {
    const puzzles = weekSeries.reduce((n, p) => n + p.puzzles, 0);
    const days = weekSeries.filter((p) => p.accuracy !== null);
    // Accuracy over the week: each day weighted by its puzzles.
    const weighted = days.reduce((n, p) => n + (p.accuracy ?? 0) * p.puzzles, 0);
    const weight = days.reduce((n, p) => n + p.puzzles, 0);
    return { puzzles, accuracy: weight > 0 ? Math.round(weighted / weight) : null };
  }, [weekSeries]);
  const quickStart = [
    { href: '/daily', icon: CalendarDays, title: 'Daily puzzle', sub: daily.playedToday ? 'Done for today' : 'Not solved yet' },
    { href: '/streak', icon: Flame, title: 'Puzzle Streak', sub: bestStreak > 0 ? `Best: ${bestStreak}` : 'How far can you go?' },
    { href: '/blindfold', icon: EyeOff, title: 'Blindfold', sub: 'Mates without seeing the board' },
  ];
  const [username] = useState(() => readSavedUsername());
  const { session, tier } = useAuth();
  // The dashboard is for people with an account, even before their first session (a new account has no results yet).
  // A guest always sees the introduction: a guest may train and forget to sign in, so the results stay out of sight
  // until there is an account to keep them.
  const hasTrained = session !== null;

  useEffect(() => {
    setPageTitle('Woodpecker & Blindfold Chess Training | Chess Tactics Guide');
  }, []);


  const greeting = (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
    <h2 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-bold text-white tracking-tight">
      {'Hello, '}
      {username || 'Guest'}
      {'!'}
      {tier === 'premium' && <PremiumCrown className="w-6 h-6 sm:w-7 sm:h-7" />}
    </h2>
    </div>
  );

  return (
    <AppShell username={username} heading={session ? greeting : undefined} showLogin={!session}>
      <div className="w-full max-w-[1080px] mx-auto flex flex-col gap-8" data-testid="home">

        {!hasTrained ? (
          <WelcomeIntro signedIn={session !== null} premium={tier === 'premium'} heroAside={<DailyPuzzleMini variant="hero" />} />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="home-row">
              <div className="md:col-span-2 flex flex-col [&>*]:flex-1">
                <ContinueCard item={resume} />
              </div>
              <DailyGoalCard log={overview.log} />
            </div>

            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="Quick start" data-testid="quick-start">
              {quickStart.map((q) => (
                <a
                  key={q.href}
                  href={q.href}
                  className={`${CARD_BASE} group px-5 py-4 flex items-center gap-4 no-underline hover:border-[#39ff88]/50 transition-colors`}
                >
                  <q.icon className="w-6 h-6 text-[#39ff88] shrink-0" aria-hidden="true" />
                  <span className="flex flex-col min-w-0">
                    <span className="text-base font-bold text-white">{q.title}</span>
                    <span className="text-sm font-medium text-white/60 truncate">{q.sub}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-white/40 ml-auto shrink-0 group-hover:text-[#39ff88]" aria-hidden="true" />
                </a>
              ))}
            </section>

            <ReviewBanner queue={reviewQueue} />

            <section className="flex flex-col gap-4" aria-label="This week" data-testid="this-week">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h3 className="text-xl font-bold text-white tracking-tight">This week</h3>
                <span className="text-sm font-medium text-white/60">
                  {week.accuracy !== null ? `${week.puzzles} puzzles · ${week.accuracy}% accuracy` : `${week.puzzles} puzzles`}
                </span>
              </div>
              <BarChart
                id="week"
                title="Puzzles Solved"
                subtitle="Puzzles per day, last 7 days"
                data={weekData}
                color="#39ff88"
                unit="puzzles"
                emptyText="No puzzles solved this week yet"
              />
              <a href="/statistics" className="self-start inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] no-underline hover:underline">
                All statistics <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </section>
          </>
        )}
      </div>
      <FloatingSocial />
    </AppShell>
  );
}
