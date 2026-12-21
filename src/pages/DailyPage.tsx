import { lazy, Suspense, useEffect } from 'react';
import DailyPuzzle from '../components/DailyPuzzle';
import { setPageTitle } from '../utils/pageTitle';

// /daily?blindfold=1: the same puzzle without seeing the pieces (the box beside the daily puzzle on Home opens it).
const DailyBlindfoldSame = lazy(() => import('./DailyBlindfoldSame'));

function wantsBlindfold(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('blindfold');
}

/** /daily: the daily puzzle, the page the Instagram and YouTube link opens. Same frame as the other modes. */
export default function DailyPage() {
  const blindfold = wantsBlindfold();
  useEffect(() => {
    setPageTitle(blindfold ? 'Daily Chess Puzzle Blindfold | Chess Tactics Guide' : 'Daily Chess Puzzle: Mate in 2 | Chess Tactics Guide');
  }, [blindfold]);
  if (blindfold) {
    return (
      <Suspense fallback={null}>
        <DailyBlindfoldSame />
      </Suspense>
    );
  }
  return <DailyPuzzle id="daily" />;
}
