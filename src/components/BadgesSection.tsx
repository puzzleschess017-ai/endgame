import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import BadgeIcon from './BadgeIcon';
import type { Badge } from '../utils/badges';

const SHOWN_COLLAPSED = 8;

/** All the badges: the earned ones first, then the closest to being earned, each with how far it is. */
export default function BadgesSection({ badges }: { badges: Badge[] }) {
  const [open, setOpen] = useState(false);
  const sorted = useMemo(
    () => [...badges].sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress),
    [badges],
  );
  const earned = badges.filter((b) => b.earned).length;
  const shown = open ? sorted : sorted.slice(0, SHOWN_COLLAPSED);
  return (
    <section className="flex flex-col gap-4" aria-label="Badges" data-testid="badges">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-white tracking-tight">Badges</h3>
          <p className="text-sm font-medium text-white/60" data-testid="badges-count">{`${earned} of ${badges.length} earned`}</p>
        </div>
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {shown.map((b) => (
          <li
            key={b.id}
            data-testid={`badge-${b.id}`}
            data-earned={b.earned}
            className={`bg-[#16233b] border rounded-2xl p-4 flex flex-col items-center text-center gap-2 ${b.earned ? 'border-white/15' : 'border-white/5'}`}
          >
            <BadgeIcon group={b.group} earned={b.earned} />
            <span className={`text-sm font-bold leading-tight ${b.earned ? 'text-white' : 'text-white/60'}`}>{b.name}</span>
            <span className="text-xs font-medium text-white/55 leading-snug">{b.description}</span>
            {!b.earned && b.target > 1 && b.current > 0 && (
              <span className="w-full flex flex-col gap-1 mt-auto">
                <span className="h-1.5 rounded-full bg-[#101b2f] overflow-hidden">
                  <span className="block h-full rounded-full bg-white/35" style={{ width: `${Math.round(b.progress * 100)}%` }} />
                </span>
                <span className="text-[11px] font-semibold text-white/45 tabular-nums">{`${Math.min(b.current, b.target)} / ${b.target}`}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      {badges.length > SHOWN_COLLAPSED && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="self-center inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 hover:text-white cursor-pointer"
        >
          {open ? 'Show fewer' : 'Show all badges'}
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
