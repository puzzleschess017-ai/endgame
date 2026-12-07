import { useEffect } from 'react';
import DailyPuzzle from '../components/DailyPuzzle';
import { setPageTitle } from '../utils/pageTitle';

/** /daily: the daily puzzle, the page the Instagram and YouTube link opens. Same frame as the other modes. */
export default function DailyPage() {
  useEffect(() => {
    setPageTitle('Daily Chess Puzzle: Mate in 2 | Chess Tactics Guide');
  }, []);
  return <DailyPuzzle id="daily" />;
}
