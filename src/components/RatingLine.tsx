import { TrendingUp } from 'lucide-react';
import { formatRating, loadRating } from '../utils/rating';

/**
 * "Puzzle rating 1534 (+12)" under a result: the rating now and how much this run changed it (`since`: the rating when
 * the run started, rounded). Nothing while no puzzle has been rated yet.
 */
export default function RatingLine({ since }: { since?: number | null }) {
  const rating = loadRating();
  if (rating.games === 0) return null;
  const now = Math.round(rating.rating);
  const delta = since !== undefined && since !== null ? now - since : 0;
  return (
    <p className="flex items-center justify-center gap-2 text-sm font-semibold text-white/80" data-testid="rating-line">
      <TrendingUp className="w-4 h-4 text-[#a78bfa]" aria-hidden="true" />
      <span>{`Puzzle rating ${formatRating(rating)}`}</span>
      {delta !== 0 && (
        <span className={`tabular-nums font-bold ${delta > 0 ? 'text-[#39ff88]' : 'text-rose-300'}`}>{`${delta > 0 ? '+' : ''}${delta}`}</span>
      )}
    </p>
  );
}
