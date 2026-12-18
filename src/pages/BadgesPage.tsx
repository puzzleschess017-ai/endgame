import { useEffect, useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import BadgeIcon, { BADGE_COLORS } from '../components/BadgeIcon';
import { useSyncVersion } from '../sync';
import { readSavedUsername } from '../utils/profile';
import { BADGE_GROUPS, collectBadgeStats, evaluateBadges, sortBadges, type Badge } from '../utils/badges';
import { PROGRESS_EVENT } from '../utils/xp';
import { setPageTitle } from '../utils/pageTitle';

function BadgeCard({ b }: { b: Badge }) {
  return (
    <li
      data-testid={`badge-${b.id}`}
      data-earned={b.earned}
      className={`bg-[#16233b] border rounded-xl p-2.5 flex flex-col items-center text-center gap-1 ${b.earned ? 'border-white/15' : 'border-white/5'}`}
      title={b.description}
    >
      <BadgeIcon group={b.group} earned={b.earned} size={38} />
      <span className={`text-xs font-bold leading-tight ${b.earned ? 'text-white' : 'text-white/60'}`}>{b.name}</span>
      <span className="text-[11px] font-medium text-white/50 leading-snug">{b.description}</span>
      {!b.earned && b.target > 1 && b.current > 0 && (
        <span className="w-full flex flex-col gap-0.5 mt-auto pt-1">
          <span className="h-1 rounded-full bg-[#101b2f] overflow-hidden">
            <span className="block h-full rounded-full bg-white/35" style={{ width: `${Math.round(b.progress * 100)}%` }} />
          </span>
          <span className="text-[11px] font-semibold text-white/45 tabular-nums">{`${Math.min(b.current, b.target)} / ${b.target}`}</span>
        </span>
      )}
    </li>
  );
}

/** "My badges": every badge, grouped by what it is for, earned first in each group. Opened from the Next badge card on the Dashboard. */
export default function BadgesPage() {
  const syncVersion = useSyncVersion();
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
  const badges = useMemo(() => evaluateBadges(collectBadgeStats()), [syncVersion, progressVersion]);
  const [username] = useState(() => readSavedUsername());

  useEffect(() => {
    setPageTitle('My badges | Chess Tactics Guide');
  }, []);

  const earned = badges.filter((b) => b.earned).length;
  const share = badges.length ? Math.round((earned / badges.length) * 100) : 0;

  return (
    <AppShell username={username}>
      <div className="w-full max-w-[1000px] mx-auto flex flex-col gap-6" data-testid="badges-page">
        <div className="flex flex-col gap-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">My badges</h2>
          <p className="text-sm sm:text-base font-medium text-white/70" data-testid="badges-count">{`${earned} of ${badges.length} earned`}</p>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden max-w-md" aria-hidden="true">
            <div className="h-full rounded-full bg-[#39ff88]" style={{ width: `${share}%` }} />
          </div>
        </div>

        {BADGE_GROUPS.map(({ group, title }) => {
          const list = sortBadges(badges.filter((b) => b.group === group));
          if (list.length === 0) return null;
          const got = list.filter((b) => b.earned).length;
          return (
            <section key={group} className="flex flex-col gap-2.5" aria-label={title} data-testid={`badge-group-${group}`}>
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: BADGE_COLORS[group] }} aria-hidden="true" />
                <h3 className="text-lg font-bold text-white tracking-tight">{title}</h3>
                <span className="text-sm font-semibold text-white/50 tabular-nums">{`${got} / ${list.length}`}</span>
              </div>
              <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                {list.map((b) => (
                  <BadgeCard key={b.id} b={b} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </AppShell>
  );
}
