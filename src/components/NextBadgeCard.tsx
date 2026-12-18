import { ArrowRight, Award } from 'lucide-react';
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

/** Home: the badge closest to being earned, how far it is, and where to earn it. */
export default function NextBadgeCard({ badge }: { badge: Badge | null }) {
  return (
    <section
      aria-label="Next badge"
      data-testid="next-badge"
      className="bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] px-5 py-4 flex flex-col gap-3"
    >
      <h3 className="text-sm font-semibold text-white/70">Next badge</h3>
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
