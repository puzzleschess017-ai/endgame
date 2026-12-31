import { useEffect, useRef, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatRating, loadRating } from '../utils/rating';
import { loadXp, PROGRESS_EVENT } from '../utils/xp';

/** The XP at the start of each session, by its key, kept while the page is open (a Woodpecker set spans cycles). */
const startOf = new Map<string, number>();
/** The same for the puzzle rating (rounded, as it is shown). */
const ratingAtStart = new Map<string, number>();

/** Notes the XP at the start of a session whose pill is shown only at its end (a run that gives all its XP when it is over). */
export function startSessionXp(sessionKey: string): void {
  startOf.set(sessionKey, loadXp().total);
}

/**
 * "124 XP": the XP earned in this training session, at the top of the panel, in the gold of the level bar at the top. It grows with a small bump as puzzles
 * are solved. `sessionKey` names the session (a Woodpecker set, one Streak or Sprint run): a new key starts at 0.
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

/**
 * "1534 +12": the puzzle rating now, and how much this session changed it, beside the XP. Nothing until a puzzle
 * has been rated.
 */
export function SessionRating({ sessionKey }: { sessionKey: string }) {
  if (!ratingAtStart.has(sessionKey)) ratingAtStart.set(sessionKey, Math.round(loadRating().rating));
  const [rating, setRating] = useState(loadRating);

  useEffect(() => {
    const update = () => setRating(loadRating());
    update();
    window.addEventListener(PROGRESS_EVENT, update);
    return () => window.removeEventListener(PROGRESS_EVENT, update);
  }, [sessionKey]);

  if (rating.games === 0) return null;
  const change = Math.round(rating.rating) - (ratingAtStart.get(sessionKey) ?? 0);
  return (
    <span
      className="self-start inline-flex items-center gap-1.5 rounded-xl border border-violet-300/35 bg-violet-400/10 px-3 py-1.5 tabular-nums"
      data-testid="session-rating"
      title="Your puzzle rating"
    >
      <TrendingUp className="w-4 h-4 text-violet-300 shrink-0" aria-hidden="true" />
      <span className="sr-only">Your puzzle rating</span>
      <span className="text-lg font-extrabold text-violet-200 leading-none">{formatRating(rating)}</span>
      {change !== 0 && (
        <span className={`text-xs font-bold leading-none ${change > 0 ? 'text-[#39ff88]' : 'text-rose-300'}`} data-testid="session-rating-change">
          {`${change > 0 ? '+' : ''}${change}`}
        </span>
      )}
    </span>
  );
}
