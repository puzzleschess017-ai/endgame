import { RotateCcw, ArrowRight } from 'lucide-react';
import { dueItems, type ReviewQueue } from '../utils/mistakeReview';

/** On the Dashboard: how many missed puzzles are due for review today, with a button to start (nothing when none). */
export default function ReviewBanner({ queue }: { queue: ReviewQueue }) {
  const due = dueItems(queue, new Date()).length;
  if (due === 0) return null;
  return (
    <a
      href="/review"
      className="flex items-center gap-3 rounded-2xl border border-sky-300/35 bg-sky-300/[0.08] px-4 py-3.5 no-underline hover:bg-sky-300/[0.12] transition-colors"
      data-testid="review-banner"
    >
      <span className="w-10 h-10 shrink-0 rounded-xl bg-sky-300/15 flex items-center justify-center">
        <RotateCcw className="w-5 h-5 text-sky-300" aria-hidden="true" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-base font-bold text-white">
          {due === 1 ? '1 puzzle to review today' : `${due} puzzles to review today`}
        </span>
        <span className="block text-sm font-medium text-white/65">Puzzles you missed come back until you know them.</span>
      </span>
      <span className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-sky-300">
        Start review <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </span>
    </a>
  );
}
