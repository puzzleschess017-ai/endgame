import { useEffect, useState } from 'react';
import { ArrowRight, Award, ChevronLeft, ChevronRight } from 'lucide-react';
import BadgeIcon from './BadgeIcon';
import type { Badge } from '../utils/badges';
import { badgeHref } from '../utils/resume';

/** The badges page (it used to be in the profile menu). */
function MyBadgesLink() {
  return (
    <a
      href="/badges"
      className="inline-flex items-center gap-2 rounded-xl border border-white/20 hover:border-white px-4 py-2.5 text-sm font-bold text-white no-underline"
      data-testid="my-badges-link"
    >
      <Award className="w-4 h-4 text-[#39ff88]" aria-hidden="true" /> My badges
    </a>
  );
}

/** The badge chosen with the arrows, kept in this browser so Home shows it next time too. */
const PICKED_KEY = 'ctg_next_badge_pick_v1';

function loadPicked(): string | null {
  try {
    return localStorage.getItem(PICKED_KEY);
  } catch {
    return null;
  }
}

function savePicked(id: string | null): void {
  try {
    if (id) localStorage.setItem(PICKED_KEY, id);
    else localStorage.removeItem(PICKED_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Home: a badge still to earn, how far it is, and where to earn it. It starts on the closest one; the arrows go through
 * all the others (the choice is remembered until that badge is earned).
 */
export default function NextBadgeCard({ badges }: { badges: Badge[] }) {
  const [pickedId, setPickedId] = useState<string | null>(() => loadPicked());
  const found = pickedId ? badges.findIndex((b) => b.id === pickedId) : -1;
  const index = found >= 0 ? found : 0;
  // A remembered badge that has been earned since: back to the closest one.
  useEffect(() => {
    if (pickedId && found < 0 && badges.length > 0) savePicked(null);
  }, [pickedId, found, badges.length]);
  const badge = badges[index] ?? null;
  const step = (delta: number) => {
    if (badges.length === 0) return;
    const next = badges[(index + delta + badges.length) % badges.length];
    // Back on the first (the closest one): nothing to remember, so it follows the closest badge again.
    const id = next === badges[0] ? null : next.id;
    setPickedId(id);
    savePicked(id);
  };
  return (
    <section
      aria-label="Next badge"
      data-testid="next-badge"
      className="bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] px-5 py-4 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white/70">Next badge</h3>
        {badges.length > 1 && (
          <div className="flex items-center gap-1" data-testid="badge-nav">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous badge"
              className="w-8 h-8 rounded-lg border border-white/15 hover:border-white/50 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
              data-testid="badge-prev"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-xs font-semibold text-white/50 tabular-nums min-w-[3.5rem] text-center" data-testid="badge-pos">{`${index + 1} / ${badges.length}`}</span>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next badge"
              className="w-8 h-8 rounded-lg border border-white/15 hover:border-white/50 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
              data-testid="badge-next"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {badge ? (
        <>
          <div className="flex items-center gap-3">
            <BadgeIcon group={badge.group} earned size={44} />
            <div className="min-w-0">
              <p className="text-lg font-bold text-white leading-tight">{badge.name}</p>
              <p className="text-sm font-medium text-white/60">{badge.description}</p>
            </div>
          </div>
          {badge.target > 1 && (
            <div className="flex flex-col gap-1">
              <div className="h-2 rounded-full bg-[#101b2f] overflow-hidden" role="progressbar" aria-label="Progress to the badge" aria-valuemin={0} aria-valuemax={badge.target} aria-valuenow={Math.min(badge.current, badge.target)}>
                <div className="h-full rounded-full bg-[#39ff88]" style={{ width: `${Math.round(badge.progress * 100)}%` }} />
              </div>
              <span className="text-xs font-semibold text-white/50 tabular-nums self-end">{`${Math.min(badge.current, badge.target)} / ${badge.target}`}</span>
            </div>
          )}
          <div className="mt-auto flex flex-wrap gap-2">
            <a
              href={badgeHref(badge)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 hover:border-white px-4 py-2.5 text-sm font-bold text-white no-underline"
            >
              Train now <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <MyBadgesLink />
          </div>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-white/70">You have earned every badge. Well done!</p>
          <div className="mt-auto">
            <MyBadgesLink />
          </div>
        </>
      )}
    </section>
  );
}
