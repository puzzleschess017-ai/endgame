import { useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import { levelFor, loadXp, PROGRESS_EVENT } from '../utils/xp';

/**
 * The level and its bar at the top of the training panel, while playing. When a solved puzzle gives XP, "+15 XP"
 * rises from the bar and the bar fills up, so every puzzle visibly counts.
 */
export default function LiveXp() {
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

  const info = levelFor(total);
  return (
    <div className="relative flex flex-col gap-1.5" data-testid="live-xp">
      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span className="flex items-center gap-1.5 text-white">
          <Zap className="w-4 h-4 text-amber-300" aria-hidden="true" />
          <span>{`Level ${info.level}`}</span>
          <span className="text-white/50">·</span>
          <span className="text-white/70">{info.title}</span>
        </span>
        <span className="text-xs font-medium text-white/50 tabular-nums">{`${info.into} / ${info.needed} XP`}</span>
      </div>
      <div className="h-2 rounded-full bg-[#101b2f] overflow-hidden" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={info.needed} aria-valuenow={info.into}>
        <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300 transition-[width] duration-500 ease-out" style={{ width: `${Math.round(info.progress * 100)}%` }} />
      </div>
      {pop && (
        <span
          key={pop.id}
          className="xp-pop absolute right-0 -top-1 text-sm font-extrabold text-amber-300 tabular-nums pointer-events-none"
          onAnimationEnd={() => setPop(null)}
          data-testid="xp-pop"
        >
          {`+${pop.amount} XP`}
        </span>
      )}
    </div>
  );
}
