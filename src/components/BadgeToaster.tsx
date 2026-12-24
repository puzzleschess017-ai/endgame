import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import BadgeIcon from './BadgeIcon';
import { collectBadgeStats, evaluateBadges, loadSeenBadges, newlyEarned, saveSeenBadges, type Badge } from '../utils/badges';
import { levelFor, levelTitle, loadSeenLevel, loadXp, PROGRESS_EVENT, saveSeenLevel } from '../utils/xp';
import { sync } from '../sync';

const SHOW_MS = 6000;

/**
 * Set once the toaster has caught up silently with what it saw before the rule below existed, so people whose
 * "seen" level was left behind by a sync are not shown a stale "Level up!" once more.
 */
const CAUGHT_UP_KEY = 'ctg_toasts_caught_up_v2';

/** Only on a wide screen: on a phone or tablet the message covered the board and the buttons. */
function wideScreen(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches;
}

function caughtUp(): boolean {
  try {
    return localStorage.getItem(CAUGHT_UP_KEY) === '1';
  } catch {
    return true;
  }
}

function markCaughtUp(): void {
  try {
    localStorage.setItem(CAUGHT_UP_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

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
 * "New badge!" / "Level up!": a small message when a badge or a level is earned here, at the moment it happens (a result
 * saved on this page, the "ctg:progress" event), on wide screens only. It stands in the bar at the top, beside the level:
 * at the bottom of the screen it covered a corner of the board and "Play again".
 * Results that arrive from the account (a sign-in, another device) or from another tab only move the "seen" marks on,
 * silently: the level was reached earlier, so announcing it now ("Level up! 19" in the middle of level 19) was wrong.
 */
export default function BadgeToaster() {
  const [queue, setQueue] = useState<Toast[]>([]);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let pending: number | null = null;
    const check = (announce: boolean) => {
      const { fresh, seen } = newlyEarned(evaluateBadges(collectBadgeStats()), loadSeenBadges());
      saveSeenBadges(seen);
      // A new level first; the first time, the level is only remembered.
      const level = levelFor(loadXp().total).level;
      const seenLevel = loadSeenLevel();
      saveSeenLevel(level);
      if (!announce || !wideScreen()) return;
      if (seenLevel !== null && level > seenLevel) setQueue((q) => (q.some((x) => x.id === `level-up-${level}`) ? q : [...q, levelToast(level)]));
      // Many at once (results from another device): the first two, then one message for the rest.
      const shown = fresh.length > 3 ? [...fresh.slice(0, 2), moreBadges(fresh.length - 2)] : fresh;
      if (shown.length) setQueue((q) => [...q, ...shown.filter((b) => !q.some((x) => x.id === b.id))]);
    };
    // Several results are often saved at once (the best, the activity, the XP): look once, a moment later.
    const soon = () => {
      if (pending !== null) window.clearTimeout(pending);
      pending = window.setTimeout(() => check(true), 400);
    };
    const quietly = () => check(false);
    // On opening a page: what was earned here and not shown yet (a badge from reading a lesson) is announced; the first
    // time after this change, only caught up.
    const announceNow = caughtUp();
    check(announceNow);
    if (!announceNow) markCaughtUp();
    // Results from the account (sign-in, sign-out, another device): seen, not announced.
    let version = sync.getState().version;
    const unsubscribe = sync.subscribe(() => {
      const next = sync.getState().version;
      if (next === version) return;
      version = next;
      quietly();
    });
    window.addEventListener(PROGRESS_EVENT, soon);
    window.addEventListener('storage', quietly);
    return () => {
      if (pending !== null) window.clearTimeout(pending);
      unsubscribe();
      window.removeEventListener(PROGRESS_EVENT, soon);
      window.removeEventListener('storage', quietly);
    };
  }, []);

  const current = queue[0];
  useEffect(() => {
    if (!current || window.location.pathname.startsWith('/login')) return;
    timer.current = window.setTimeout(() => setQueue((q) => q.slice(1)), SHOW_MS);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [current]);

  // Not on the login page: there it covered the Create account button. The badge waits and shows on the next page.
  const onLogin = typeof window !== 'undefined' && window.location.pathname.startsWith('/login');
  if (!current || onLogin) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="badge-toast"
      className="badge-toast fixed z-[70] inset-x-0 mx-auto bottom-5 w-[min(92vw,380px)] p-4 xl:bottom-auto xl:top-1 xl:start-auto xl:end-[530px] xl:mx-0 xl:w-[308px] min-[1360px]:w-[340px] xl:p-2 bg-[#16233b] border border-white/15 rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.55)] flex items-center gap-3.5 xl:gap-3"
    >
      <BadgeIcon group={current.group} earned size={52} />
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
