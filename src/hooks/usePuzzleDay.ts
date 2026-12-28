import { useEffect, useState } from 'react';
import { puzzleDay } from '../utils/daily';

/** The day of the daily puzzle and of the reviews ("2026-12-28", UTC). It changes by itself while the page stays open. */
export function usePuzzleDay(): string {
  const [day, setDay] = useState(() => puzzleDay());
  useEffect(() => {
    const timer = window.setInterval(() => setDay(puzzleDay()), 3000);
    return () => window.clearInterval(timer);
  }, []);
  return day;
}
