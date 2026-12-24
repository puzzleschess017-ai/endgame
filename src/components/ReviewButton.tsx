import { useEffect, useState } from 'react';
import { BookmarkCheck } from 'lucide-react';
import { useAuth } from '../auth';
import { useSyncVersion } from '../sync';
import { ACCESS } from '../utils/access';
import { dueItems, loadReview, openReview, REVIEW_EVENT } from '../utils/mistakeReview';
import { PROGRESS_EVENT } from '../utils/xp';

/** How many missed puzzles are due for review today, among those the plan opens: the number on the button. */
function dueCount(limit: number): number {
  return dueItems(openReview(loadReview(), limit), new Date()).length;
}

/**
 * Review Mistakes, beside the level at the top of every page: an icon that opens /review, with a small badge on its
 * bottom edge that says how many missed puzzles are due today. No badge when nothing is due. It follows the queue live:
 * a puzzle missed in a training mode, a review done here or in another tab, results that arrive from the account.
 */
export default function ReviewButton({ compact = false }: { compact?: boolean }) {
  const syncVersion = useSyncVersion();
  const limit = ACCESS[useAuth().tier].review;
  const [count, setCount] = useState(() => dueCount(limit));

  useEffect(() => {
    const update = () => setCount(dueCount(limit));
    update();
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
  }, [syncVersion, limit]);

  const label = count > 0 ? `Review Mistakes: ${count} to solve` : 'Review Mistakes';
  // A pill like the level beside it: "Review" and, when puzzles are due, their number in a red circle on its corner. On a phone,
  // where there is no room for the word, a small bookmark icon with the number on its corner.
  return (
    <a
      href="/review"
      className={`relative inline-flex items-center shrink-0 no-underline transition-colors focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
        compact
          ? 'w-9 h-9 justify-center rounded-full border border-white/12 bg-white/[0.04] hover:border-sky-300/50'
          : // Beside the level on big screens, in the same box as the level badge.
            'w-[54px] h-[54px] justify-center rounded-2xl border border-white/10 bg-[#16233b] hover:border-sky-300/50'
      }`}
      data-testid={compact ? 'review-button-compact' : 'review-button'}
      title={label}
      aria-label={label}
    >
      {/* The same bookmark icon on phones and big screens; the word is in the tooltip. */}
      <BookmarkCheck className={`${compact ? 'w-[18px] h-[18px]' : 'w-6 h-6'} text-sky-300`} strokeWidth={1.8} aria-hidden="true" />
      {count > 0 && (
        <span
          // On the corner, like a notification on Instagram.
          className={`absolute inline-flex items-center justify-center rounded-full bg-[#ff3040] text-white font-extrabold tabular-nums leading-none ${
            compact
              ? '-top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 text-[10px] shadow-[0_0_0_2px_#0a111d]'
              : '-top-2 -right-2 min-w-[22px] h-[22px] px-1.5 text-[11px] shadow-[0_0_0_2px_#0b1322]'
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
