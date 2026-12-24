import { useEffect, useRef, useState } from 'react';
import { loadXp, PROGRESS_EVENT } from '../utils/xp';

/** The XP at the start of each session, by its key, kept while the page is open (a Woodpecker set spans cycles). */
const startOf = new Map<string, number>();

/** Notes the XP at the start of a session whose pill is shown only at its end (a run that gives all its XP when it is over). */
export function startSessionXp(sessionKey: string): void {
  startOf.set(sessionKey, loadXp().total);
}

/**
 * "124 XP": the XP earned in this training session, at the top of the panel, in the gold of the level bar at the top. It grows with a small bump as puzzles
 * are solved. `sessionKey` names the session (a Woodpecker set, one Streak or Survival run): a new key starts at 0.
 */
export default function SessionXp({ sessionKey }: { sessionKey: string }) {
  if (!startOf.has(sessionKey)) startOf.set(sessionKey, loadXp().total);
  const [earned, setEarned] = useState(() => loadXp().total - (startOf.get(sessionKey) ?? 0));
  const [bump, setBump] = useState(0);
  const last = useRef(earned);

  useEffect(() => {
    const update = () => {
      const now = Math.max(0, loadXp().total - (startOf.get(sessionKey) ?? 0));
      if (now > last.current) setBump((b) => b + 1);
      last.current = now;
      setEarned(now);
    };
    update();
    window.addEventListener(PROGRESS_EVENT, update);
    return () => window.removeEventListener(PROGRESS_EVENT, update);
  }, [sessionKey]);

  return (
    <span
      key={bump}
      className={`self-start inline-flex items-baseline gap-1 rounded-xl border border-amber-300/40 bg-amber-300/10 px-3 py-1.5 tabular-nums ${bump ? 'xp-bump' : ''}`}
      data-testid="session-xp"
      title="XP earned in this session"
    >
      <span className="text-lg font-extrabold text-amber-300 leading-none">{earned}</span>
      <span className="text-xs font-bold text-amber-300/80 leading-none">XP</span>
    </span>
  );
}
