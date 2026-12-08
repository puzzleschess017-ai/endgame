import { TrendingDown, TrendingUp } from 'lucide-react';
import { formatRating, isProvisional, ratingSeries, type RatingState } from '../utils/rating';

const DAYS = 30;

/** A small line of the rating over the last 30 days. */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(20, max - min);
  const w = 300;
  const h = 70;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 6 - ((v - min) / span) * (h - 12)).toFixed(1)}`);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[70px]" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="rating-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0.35" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${points.join(' ')} ${w},${h}`} fill="url(#rating-fill)" />
      <polyline points={points.join(' ')} fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Home: the puzzle rating, how it moved this week, and its line over the last 30 days. */
export default function RatingCard({ rating }: { rating: RatingState }) {
  const series = ratingSeries(rating, DAYS);
  const values = series.map((p) => p.rating).filter((v): v is number => v !== null);
  const weekAgo = ratingSeries(rating, 8)[0]?.rating ?? null;
  const change = weekAgo !== null ? Math.round(rating.rating) - weekAgo : null;
  const provisional = isProvisional(rating);
  return (
    <section
      aria-label="Puzzle rating"
      data-testid="rating-card"
      className="bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] px-5 py-4 flex flex-col gap-2"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Puzzle rating</h3>
          <p className="text-4xl font-bold tracking-tight tabular-nums text-white" data-testid="rating-value">
            {rating.games === 0 ? '1500?' : formatRating(rating)}
          </p>
        </div>
        {change !== null && change !== 0 && rating.games > 0 && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold tabular-nums ${change > 0 ? 'bg-[#39ff88]/10 text-[#39ff88]' : 'bg-rose-400/10 text-rose-300'}`}
            data-testid="rating-week"
          >
            {change > 0 ? <TrendingUp className="w-4 h-4" aria-hidden="true" /> : <TrendingDown className="w-4 h-4" aria-hidden="true" />}
            {`${change > 0 ? '+' : ''}${change} this week`}
          </span>
        )}
      </div>
      {values.length >= 2 && <Sparkline values={values} />}
      <p className="text-sm font-medium text-white/60">
        {rating.games === 0
          ? 'Solve puzzles in Puzzle Streak, Survival, Woodpecker or the daily puzzle to get your rating.'
          : provisional
            ? `Provisional: ${rating.games} puzzles rated. A few more and it settles.`
            : `Based on ${rating.games} puzzles · best ${rating.peak}`}
      </p>
    </section>
  );
}
