import { TrendingDown, TrendingUp } from 'lucide-react';
import { formatRating, isProvisional, RATING_START, ratingSeries, type RatingState } from '../utils/rating';

const DAYS = 30;

/** A small line of the rating over the last 30 days. */
function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(20, max - min);
  const w = 300;
  const h = 56;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 5 - ((v - min) / span) * (h - 10)).toFixed(1)}`);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-1 w-full h-9" preserveAspectRatio="none" aria-hidden="true" data-testid="rating-line">
      <polygon points={`0,${h} ${points.join(' ')} ${w},${h}`} fill="#a78bfa" fillOpacity="0.14" />
      <polyline points={points.join(' ')} fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * Home, inside the card of the daily puzzle: the player's own puzzle rating, how it moved this week, and its line over the
 * last 30 days. It opens Rated Puzzles, where it can be moved. Before the first rated puzzle it is the one everybody starts with.
 */
export default function RatingCard({ rating }: { rating: RatingState }) {
  const values = ratingSeries(rating, DAYS)
    .map((p) => p.rating)
    .filter((v): v is number => v !== null);
  // The same number every day is a flat line: it says nothing.
  const moved = new Set(values).size > 1;
  const weekAgo = ratingSeries(rating, 8)[0]?.rating ?? null;
  const change = weekAgo !== null ? Math.round(rating.rating) - weekAgo : 0;
  return (
    <a
      href="/rated-puzzles"
      aria-label="Your puzzle rating"
      data-testid="rating-card"
      className="rounded-xl bg-violet-400/[0.08] border border-violet-300/30 hover:border-violet-300/70 px-3 py-2.5 flex flex-col gap-1 no-underline transition-colors focus-visible:outline-2 focus-visible:outline-violet-300"
    >
      <span className="text-xs font-semibold text-violet-200/90 leading-snug">Your puzzle rating</span>
      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="text-3xl font-bold tracking-tight tabular-nums text-white leading-none" data-testid="rating-value">
          {formatRating(rating)}
        </span>
        {change !== 0 && (
          <span className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${change > 0 ? 'text-[#39ff88]' : 'text-rose-300'}`} data-testid="rating-week">
            {change > 0 ? <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            {change > 0 ? `+${change} this week` : `-${-change} this week`}
          </span>
        )}
      </span>
      {moved && <Sparkline values={values} />}
      {!moved && isProvisional(rating) && (
        <span className="text-xs font-medium text-white/60 leading-snug" data-testid="rating-note">
          {rating.games === 0 ? `Everybody starts at ${RATING_START}. After about ten puzzles you see how strong you are.` : 'The question mark goes away after a few more puzzles.'}
        </span>
      )}
    </a>
  );
}
