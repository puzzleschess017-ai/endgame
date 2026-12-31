import { ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { formatRating, isProvisional, ratingSeries, type RatingState } from '../utils/rating';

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
    <svg viewBox={`0 0 ${w} ${h}`} className="flex-1 min-w-0 h-14 max-sm:basis-full max-sm:h-12" preserveAspectRatio="none" aria-hidden="true" data-testid="rating-line">
      <polygon points={`0,${h} ${points.join(' ')} ${w},${h}`} fill="#a78bfa" fillOpacity="0.14" />
      <polyline points={points.join(' ')} fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * Home: the puzzle rating, how it moved this week, and its line over the last 30 days, in one low row that opens
 * Statistics (the chart with the numbers). Shown only once a puzzle has been rated.
 */
export default function RatingCard({ rating }: { rating: RatingState }) {
  const values = ratingSeries(rating, DAYS)
    .map((p) => p.rating)
    .filter((v): v is number => v !== null);
  const weekAgo = ratingSeries(rating, 8)[0]?.rating ?? null;
  const change = weekAgo !== null ? Math.round(rating.rating) - weekAgo : 0;
  return (
    <a
      href="/statistics"
      aria-label="Your puzzle rating"
      data-testid="rating-card"
      className="group bg-[#171717] border border-white/10 hover:border-violet-300/50 rounded-2xl shadow-[0_16px_44px_rgba(0,0,0,0.45)] px-5 py-4 flex flex-wrap items-center gap-x-8 gap-y-3 no-underline transition-colors focus-visible:outline-2 focus-visible:outline-violet-300"
    >
      <span className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-white/70">Your puzzle rating</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-4xl font-bold tracking-tight tabular-nums text-white leading-none" data-testid="rating-value">
            {formatRating(rating)}
          </span>
          {change !== 0 && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${change > 0 ? 'bg-[#39ff88]/10 text-[#39ff88]' : 'bg-rose-400/10 text-rose-300'}`}
              data-testid="rating-week"
            >
              {change > 0 ? <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> : <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
              {change > 0 ? `+${change} this week` : `-${-change} this week`}
            </span>
          )}
        </span>
      </span>
      {values.length >= 2 ? (
        <Sparkline values={values} />
      ) : (
        <span className="flex-1 min-w-[200px] text-sm font-medium text-white/60 leading-snug">
          {isProvisional(rating) ? 'The question mark goes away after a few more puzzles.' : 'From tomorrow you see here how it moves.'}
        </span>
      )}
      <ChevronRight className="w-5 h-5 text-white/40 group-hover:text-violet-300 shrink-0 max-sm:hidden rtl:rotate-180" aria-hidden="true" />
    </a>
  );
}
