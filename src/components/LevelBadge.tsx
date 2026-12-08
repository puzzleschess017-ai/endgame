import { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { useSyncVersion } from '../sync';
import { levelFor, loadXp, PROGRESS_EVENT } from '../utils/xp';
import { isTrainingPath } from '../utils/signup';

/**
 * The level at the top of every page, beside the language and the account buttons: a gold square with the level,
 * its chess name and a thin bar (on a phone the square alone). It follows the XP live: the bar fills up as puzzles
 * are solved. The XP of the training session is shown in the panel (SessionXp). Opens /levels.
 * Shown once there is something to show: signed in, or a guest who has earned XP. On the training modes it is there from
 * the start (Level 1, Pawn), so it does not pop in and push the buttons around when the first puzzle is solved.
 */
export default function LevelBadge({ compact = false }: { compact?: boolean }) {
  const { session } = useAuth();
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

  const onTraining = typeof window !== 'undefined' && isTrainingPath(window.location.pathname);
  if (!session && total === 0 && !onTraining) return null;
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
      className={`inline-flex items-center no-underline transition-colors ${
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
    </a>
  );
}
