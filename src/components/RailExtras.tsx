// What the menu of big screens says besides the names of the pages: how many puzzles from your own games wait, and the goal streak.
import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import { useAuth } from '../auth';
import { tr } from '../i18n';
import { useSyncVersion } from '../sync';
import { ACCESS } from '../utils/access';
import { loadActivity } from '../utils/activity';
import { GOAL_EVENT, goalProgress, goalStreak, loadGoal } from '../utils/goal';
import { PROGRESS_EVENT } from '../utils/xp';

/** The puzzles found in the player's own games that are not solved yet; 0 for a guest, who may only look at them. */
export function useGamesToSolve(): number {
  const syncVersion = useSyncVersion();
  const maySolve = ACCESS[useAuth().tier].games.solve;
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!maySolve) return setCount(0);
    let gone = false;
    // The games and their rules load on their own, after the page: only the number on the icon needs them here.
    const update = () =>
      void import('../utils/ownGames')
        .then(({ chances, loadShownGames }) => {
          if (gone) return;
          const store = loadShownGames();
          setCount(store ? chances(store).filter((p) => !p.solved).length : 0);
        })
        .catch(() => undefined);
    update();
    window.addEventListener('ctg:own-games', update);
    window.addEventListener('storage', update);
    return () => {
      gone = true;
      window.removeEventListener('ctg:own-games', update);
      window.removeEventListener('storage', update);
    };
  }, [syncVersion, maySolve]);
  return count;
}

function readStreak() {
  const log = loadActivity();
  const goal = loadGoal();
  return { any: Object.keys(log).length > 0, days: goalStreak(log, goal).current, ...goalProgress(log, goal) };
}

/**
 * The goal streak of the Dashboard, a flame with the days in a row: orange once today's goal is reached, grey while it is still
 * to do. It leads there, to the daily goal. Nothing before the first puzzle, and nothing for a guest: like on Home, the results
 * of a guest stay out of sight until there is an account to keep them.
 */
export function RailStreak() {
  const syncVersion = useSyncVersion();
  const { session } = useAuth();
  const [streak, setStreak] = useState(readStreak);
  useEffect(() => {
    const update = () => setStreak(readStreak());
    update();
    const events = [PROGRESS_EVENT, GOAL_EVENT, 'storage'];
    for (const name of events) window.addEventListener(name, update);
    // A new day begins at midnight.
    const timer = window.setInterval(update, 60_000);
    return () => {
      for (const name of events) window.removeEventListener(name, update);
      window.clearInterval(timer);
    };
  }, [syncVersion]);
  if (!session || !streak.any) return null;
  const label = `${tr('Goal streak')}: ${streak.days} · ${streak.today} / ${streak.goal} ${tr('puzzles today')}`;
  return (
    <a
      href="/"
      title={label}
      aria-label={label}
      data-testid="rail-streak"
      data-reached={streak.reached}
      className="rail-streak flex items-center justify-center gap-1 h-8 px-3 rounded-full no-underline transition-colors duration-150 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
    >
      <Flame className={`w-5 h-5 ${streak.reached ? 'text-orange-400' : 'text-white/45'}`} fill={streak.reached ? 'currentColor' : 'none'} aria-hidden="true" />
      <span className={`text-[15px] font-extrabold tabular-nums ${streak.reached ? 'text-white' : 'text-white/65'}`}>{streak.days}</span>
    </a>
  );
}
