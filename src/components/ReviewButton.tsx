import { useEffect, useState } from 'react';
import { BookmarkCheck } from 'lucide-react';
import { useSyncVersion } from '../sync';
import { dueItems, loadReview, REVIEW_EVENT } from '../utils/mistakeReview';
import { PROGRESS_EVENT } from '../utils/xp';

/** How many missed puzzles are due for review today: the number on the button. */
export function dueCount(now: Date = new Date()): number {
  return dueItems(loadReview(), now).length;
}

/**
 * Review Mistakes, beside the level at the top of every page: an icon that opens /review, with a small badge on its
 * bottom edge that says how many missed puzzles are due today. No badge when nothing is due. It follows the queue live:
 * a puzzle missed in a training mode, a review done here or in another tab, results that arrive from the account.
 */
export default function ReviewButton({ compact = false }: { compact?: boolean }) {
  const syncVersion = useSyncVersion();
  const [count, setCount] = useState(() => dueCount());

  useEffect(() => {
    const update = () => setCount(dueCount());
    window.addEventListener(REVIEW_EVENT, update);
    window.addEventListener(PROGRESS_EVENT, update);
    window.addEventListener('storage', update);
    // A puzzle becomes due at midnight: look again now and then while the page stays open.
    const timer = window.setInterval(update, 60_000);
    return () => {
      window.removeEventListener(REVIEW_EVENT, update);
      window.removeEventListener(PROGRESS_EVENT, update);
      window.removeEventListener('storage', update);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    setCount(dueCount());
  }, [syncVersion]);

  const label = count > 0 ? `Review Mistakes: ${count} to solve` : 'Review Mistakes';
  // A pill like the level beside it: "Review" and, when puzzles are due, their number in a red circle. On a phone,
  // where there is no room for the word, a small bookmark icon with the number on its corner.
  return (
    <a
      href="/review"
      className={`relative inline-flex items-center shrink-0 h-9 rounded-full border border-white/12 bg-white/[0.04] no-underline transition-colors hover:border-sky-300/50 focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
        compact ? 'w-9 justify-center' : `gap-2 pl-3.5 ${count > 0 ? 'pr-1.5' : 'pr-3.5'}`
      }`}
      data-testid={compact ? 'review-button-compact' : 'review-button'}
      title={label}
      aria-label={label}
    >
      {compact ? <BookmarkCheck className="w-[18px] h-[18px] text-sky-300" strokeWidth={1.8} aria-hidden="true" /> : <span className="text-sm font-semibold text-white">{'Review'}</span>}
      {count > 0 && (
        <span
          className={`inline-flex items-center justify-center min-w-[24px] h-6 px-1 rounded-full bg-rose-500 text-white text-xs font-extrabold tabular-nums ${
            compact ? 'absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] text-[10px] shadow-[0_0_0_2px_#0a111d]' : ''
          }`}
          data-testid="review-count"
          aria-hidden="true"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </a>
  );
}
