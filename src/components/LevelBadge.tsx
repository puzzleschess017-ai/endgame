import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth';
import { useSyncVersion } from '../sync';
import { levelFor, loadXp, PROGRESS_EVENT } from '../utils/xp';

/**
 * The level at the top of every page, beside the language and the account buttons: a gold square with the level,
 * its chess name and a thin bar (on a phone the square alone). It follows the XP live: a solved puzzle makes
 * "+12 XP" pop out of it and the bar fill up, on any training page. Opens /levels.
 * Shown once there is something to show: signed in, or a guest who has earned XP.
 */
export default function LevelBadge({ compact = false }: { compact?: boolean }) {
  const { session } = useAuth();
  const syncVersion = useSyncVersion();
  const [total, setTotal] = useState(() => loadXp().total);
  const [pop, setPop] = useState<{ id: number; amount: number } | null>(null);
  const last = useRef(total);

  useEffect(() => {
    const update = () => {
      const now = loadXp().total;
      const gained = now - last.current;
      last.current = now;
      setTotal(now);
      if (gained > 0) setPop({ id: Date.now(), amount: gained });
    };
    window.addEventListener(PROGRESS_EVENT, update);
    return () => window.removeEventListener(PROGRESS_EVENT, update);
  }, []);

  // Results that arrive from the account replace the XP without a "+": that was not earned now.
  useEffect(() => {
    const now = loadXp().total;
    last.current = now;
    setTotal(now);
  }, [syncVersion]);

  if (!session && total === 0) return null;
  const info = levelFor(total);
  const square = (
    <span
      className={`inline-flex items-center justify-center rounded-xl shrink-0 font-extrabold text-amber-300 tabular-nums ${compact ? 'w-9 h-9 text-base' : 'w-10 h-10 text-lg'}`}
      style={{ background: 'radial-gradient(circle at 30% 25%, #fbbf2455, #fbbf241a 70%)', boxShadow: 'inset 0 0 0 2px #fbbf24, 0 0 14px #fbbf2440' }}
      aria-hidden="true"
    >
      {info.level}
    </span>
  );

  return (
    <a
      href="/levels"
      className={`relative inline-flex items-center no-underline transition-colors ${
        compact ? '' : 'gap-3 rounded-2xl bg-[#16233b] border border-white/10 pl-1.5 pr-4 py-1.5 hover:border-amber-300/50'
      }`}
      data-testid={compact ? 'level-badge-compact' : 'level-badge'}
      title={`${info.title} · ${info.into} / ${info.needed} XP`}
      aria-label={`Level ${info.level}`}
    >
      {square}
      {!compact && (
        <span className="flex flex-col gap-1 min-w-[120px]">
          <span className="flex items-baseline gap-1.5 text-sm font-bold text-white leading-none">
            <span>{info.title}</span>
            <span className="text-xs font-semibold text-white/50">{`Level ${info.level}`}</span>
          </span>
          <span className="block h-1.5 rounded-full bg-[#0f1a2c] overflow-hidden" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={info.needed} aria-valuenow={info.into}>
            <span
              className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300 transition-[width] duration-500 ease-out"
              style={{ width: `${Math.round(info.progress * 100)}%` }}
            />
          </span>
        </span>
      )}
      {pop && (
        <span
          key={pop.id}
          className="xp-drop absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-300 px-2 py-0.5 text-xs font-extrabold text-[#0b1424] tabular-nums pointer-events-none z-20"
          onAnimationEnd={() => setPop(null)}
          data-testid="xp-pop"
        >
          {`+${pop.amount} XP`}
        </span>
      )}
    </a>
  );
}
