import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import BadgeIcon from './BadgeIcon';
import { collectBadgeStats, evaluateBadges, loadSeenBadges, newlyEarned, saveSeenBadges, type Badge } from '../utils/badges';
import { levelFor, levelTitle, loadSeenLevel, loadXp, PROGRESS_EVENT, saveSeenLevel } from '../utils/xp';

const SHOW_MS = 6000;

/** The piece of each rank, for "Level up!". */
const RANK_PIECE: Record<string, string> = { Pawn: 'wP', Knight: 'wN', Bishop: 'wB', Rook: 'wR', Queen: 'wQ', King: 'wK', Grandmaster: 'wK' };

/** A message: a badge, or a new level ("Level up!"). */
type Toast = Badge & { kicker?: string };

/** "Level up! Level 12 · Bishop". */
function levelToast(level: number): Toast {
  return {
    id: `level-up-${level}`,
    group: 'level',
    kicker: 'Level up!',
    name: `Level ${level}`,
    description: levelTitle(level),
    target: 1,
    value: () => 1,
    earned: true,
    progress: 1,
    current: 1,
  };
}


/** "+3 more badges": stands for the rest when many badges arrive at once. */
function moreBadges(count: number): Badge {
  return {
    id: `more-${count}-${Date.now()}`,
    group: 'puzzles',
    name: `${count} more badges`,
    description: 'See them all on your dashboard',
    target: 1,
    value: () => 1,
    earned: true,
    progress: 1,
    current: 1,
  };
}

/**
 * "New badge!": a small message at the bottom of the screen when a badge is earned, on any page. It looks again
 * whenever a result is saved (the "ctg:progress" event) and when results arrive from another tab.
 */
export default function BadgeToaster() {
  const [queue, setQueue] = useState<Toast[]>([]);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let pending: number | null = null;
    const check = () => {
      const { fresh, seen } = newlyEarned(evaluateBadges(collectBadgeStats()), loadSeenBadges());
      saveSeenBadges(seen);
      // A new level first; the first time, the level is only remembered.
      const level = levelFor(loadXp().total).level;
      const seenLevel = loadSeenLevel();
      saveSeenLevel(level);
      if (seenLevel !== null && level > seenLevel) setQueue((q) => (q.some((x) => x.id === `level-up-${level}`) ? q : [...q, levelToast(level)]));
      // Many at once (results from another device): the first two, then one message for the rest.
      const shown = fresh.length > 3 ? [...fresh.slice(0, 2), moreBadges(fresh.length - 2)] : fresh;
      if (shown.length) setQueue((q) => [...q, ...shown.filter((b) => !q.some((x) => x.id === b.id))]);
    };
    // Several results are often saved at once (the best, the activity, the XP): look once, a moment later.
    const soon = () => {
      if (pending !== null) window.clearTimeout(pending);
      pending = window.setTimeout(check, 400);
    };
    check();
    window.addEventListener(PROGRESS_EVENT, soon);
    window.addEventListener('storage', soon);
    return () => {
      if (pending !== null) window.clearTimeout(pending);
      window.removeEventListener(PROGRESS_EVENT, soon);
      window.removeEventListener('storage', soon);
    };
  }, []);

  const current = queue[0];
  useEffect(() => {
    if (!current) return;
    timer.current = window.setTimeout(() => setQueue((q) => q.slice(1)), SHOW_MS);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [current]);

  if (!current) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="badge-toast"
      className="badge-toast fixed z-[60] inset-x-0 mx-auto bottom-5 w-[min(92vw,380px)] bg-[#16233b] border border-white/15 rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.55)] p-4 flex items-center gap-3.5"
    >
      {current.group === 'level' ? (
        // A new level shows the piece of its rank (Pawn, Knight... King) in a gold ring that glows.
        <span className="level-ring shrink-0 w-[52px] h-[52px] rounded-full flex items-center justify-center" style={{ background: 'radial-gradient(circle at 30% 25%, #fbbf2455, #fbbf241a 70%)', boxShadow: 'inset 0 0 0 2px #fbbf24' }}>
          <img src={`/pieces/cburnett/${RANK_PIECE[current.description] ?? 'wP'}.svg`} alt="" className="w-9 h-9" draggable={false} />
        </span>
      ) : (
        <BadgeIcon group={current.group} earned size={52} />
      )}
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-bold uppercase tracking-wider ${current.kicker ? 'text-amber-300' : 'text-[#39ff88]'}`}>{current.kicker ?? 'New badge!'}</p>
        <p className="text-base font-bold text-white leading-tight">{current.name}</p>
        <p className="text-xs font-medium text-white/65 leading-snug">{current.description}</p>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={() => setQueue((q) => q.slice(1))}
        className="self-start p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
