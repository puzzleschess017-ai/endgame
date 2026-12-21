import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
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
  return (
    <a
      href="/review"
      className={`relative inline-flex items-center justify-center shrink-0 rounded-xl border border-white/10 bg-[#16233b] text-sky-300 no-underline transition-colors hover:border-sky-300/60 focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
        compact ? 'w-9 h-9' : 'w-[52px] h-[52px] rounded-2xl'
      }`}
      data-testid={compact ? 'review-button-compact' : 'review-button'}
      title={label}
      aria-label={label}
    >
      <RotateCcw className={compact ? 'w-[18px] h-[18px]' : 'w-5 h-5'} aria-hidden="true" />
      {count > 0 && (
        // The count sits on the bottom edge of the button, like a notification.
        <span
          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 min-w-[20px] h-[18px] px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold leading-[18px] text-center tabular-nums shadow-[0_0_0_2px_#0b1424]"
          data-testid="review-count"
          aria-hidden="true"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </a>
  );
}
