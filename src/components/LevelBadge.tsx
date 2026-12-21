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
export default function LevelBadge({ compact = false }: { compact?: boolean }) {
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

  const info = levelFor(total);
  // A pill as in the design: "Level" and the level in a small gold circle; on a phone the circle alone. The chess name
  // and the XP of the level are in its tooltip; /levels shows the bar.
  return (
    <a
      href="/levels"
      className={`inline-flex items-center shrink-0 no-underline transition-colors rounded-full border border-white/12 bg-white/[0.04] hover:border-amber-300/50 ${
        compact ? 'h-9 px-1.5' : 'h-9 gap-2 pl-3.5 pr-1.5'
      }`}
      data-testid={compact ? 'level-badge-compact' : 'level-badge'}
      title={`${info.title} · ${info.into} / ${info.needed} XP`}
      aria-label={`Level ${info.level}`}
    >
      {!compact && <span className="text-sm font-semibold text-white">{'Level'}</span>}
      <span
        className="inline-flex items-center justify-center min-w-[24px] h-6 px-1 rounded-full bg-amber-400 text-[#1a1300] text-xs font-extrabold tabular-nums"
        aria-hidden="true"
      >
        {info.level}
      </span>
    </a>
  );
}
