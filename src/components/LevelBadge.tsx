import { useEffect, useState } from 'react';
import { useSyncVersion } from '../sync';
import { levelFor, loadXp, PROGRESS_EVENT } from '../utils/xp';

/**
 * The level at the top of every page, beside the language and the account buttons: a gold square with the level,
 * its chess name and a thin bar (on a phone the square alone). It follows the XP live: the bar fills up as puzzles
 * are solved. The XP of the training session is shown in the panel (SessionXp). Opens /levels.
 * Always shown, for a new guest too (Level 1, Pawn, empty bar): if it appeared only once there was XP, the top bar
 * would widen and push the buttons around the first time a guest played.
 */
/**
 * `hideUntilPlayed`: for a guest, the badge appears only once there is some XP (after a first puzzle in any mode), not on
 * the first visit.
 */
export default function LevelBadge({ compact = false, hideUntilPlayed = false }: { compact?: boolean; hideUntilPlayed?: boolean }) {
  const syncVersion = useSyncVersion();
  const [total, setTotal] = useState(() => loadXp().total);

  useEffect(() => {
    const update = () => setTotal(loadXp().total);
    window.addEventListener(PROGRESS_EVENT, update);
    return () => window.removeEventListener(PROGRESS_EVENT, update);
  }, []);

  // Results that arrive from the account.
  useEffect(() => {
    setTotal(loadXp().total);
  }, [syncVersion]);

  if (hideUntilPlayed && total <= 0) return null;
  const info = levelFor(total);
  if (compact) {
    // On a phone: the level in a small gold circle. From a tablet on the word stands beside it: a number alone looked like a notification.
    return (
      <a
        href="/levels"
        className="relative inline-flex items-center shrink-0 no-underline transition-colors rounded-full border border-white/12 bg-white/[0.04] hover:border-amber-300/50 h-9 px-1.5 md:pe-3 md:gap-1.5"
        data-testid="level-badge-compact"
        title={`${info.title} · ${info.into} / ${info.needed} XP`}
      >
        <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-1 rounded-full bg-amber-400 text-[#1a1300] text-xs font-extrabold tabular-nums" aria-hidden="true">
          {info.level}
        </span>
        <span className="max-md:hidden text-xs font-bold text-white/85 whitespace-nowrap">{info.title}</span>
        <span className="sr-only">{`Level ${info.level}`}</span>
      </a>
    );
  }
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
      className={`inline-flex items-center no-underline transition-colors ${
        compact ? '' : 'gap-3 rounded-2xl bg-[#171717] border border-white/10 pl-1.5 pr-4 py-1.5 hover:border-amber-300/50'
      }`}
      data-testid={compact ? 'level-badge-compact' : 'level-badge'}
      title={`${info.title} · ${info.into} / ${info.needed} XP`}
    >
      {square}
      {!compact && (
        <span className="flex flex-col gap-1 min-w-[120px]">
          <span className="flex items-baseline gap-1.5 text-sm font-bold text-white leading-none whitespace-nowrap">
            <span>{info.title}</span>
            <span className="text-xs font-semibold text-white/50">{`Level ${info.level}`}</span>
          </span>
          <span className="block h-1.5 rounded-full bg-[#101010] overflow-hidden" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={info.needed} aria-valuenow={info.into}>
            <span
              className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300 transition-[width] duration-500 ease-out"
              style={{ width: `${Math.round(info.progress * 100)}%` }}
            />
          </span>
        </span>
      )}
    </a>
  );
}
