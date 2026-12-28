import { useEffect, useState } from 'react';
import { nextPuzzleClock } from '../utils/daily';

/** The time to midnight UTC, when the next daily puzzle comes and the missed puzzles of the day are due. Ticks every second. */
export default function NextPuzzleClock({ className, testId }: { className?: string; testId?: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span className={`tabular-nums ${className ?? ''}`} translate="no" data-testid={testId}>
      {nextPuzzleClock(now)}
    </span>
  );
}
