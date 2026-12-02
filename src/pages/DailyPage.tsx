import { useEffect } from 'react';
import AppShell from '../components/AppShell';
import DailyPuzzle from '../components/DailyPuzzle';
import { readSavedUsername } from '../utils/profile';

/** /daily: the daily puzzle alone, the page the Instagram and YouTube link opens. */
export default function DailyPage() {
  useEffect(() => {
    document.title = 'Daily Chess Puzzle: Mate in 2 | Chess Tactics Guide';
  }, []);
  return (
    <AppShell username={readSavedUsername()}>
      <div className="max-w-[990px] flex flex-col gap-6">
        <DailyPuzzle id="daily" />
        <p className="text-sm font-medium text-white/60">
          Want more?{' '}
          <a href="/woodpecker" className="underline underline-offset-2 text-white hover:text-[#4ade80]">
            Train with the Woodpecker method
          </a>
          ,{' '}
          <a href="/blindfold" className="underline underline-offset-2 text-white hover:text-[#4ade80]">
            try blindfold mates
          </a>{' '}
          or{' '}
          <a href="/endgames" className="underline underline-offset-2 text-white hover:text-[#4ade80]">
            learn the key endgames
          </a>
          .
        </p>
      </div>
    </AppShell>
  );
}
