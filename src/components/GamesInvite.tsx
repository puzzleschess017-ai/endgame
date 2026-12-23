import { ArrowRight, Swords } from 'lucide-react';
import { loadOwnGames } from '../utils/ownGames';

/** On the Dashboard, until the first search: the way to the puzzles from the player's own games. */
export default function GamesInvite() {
  if (loadOwnGames()) return null;
  return (
    <a
      href="/games"
      className="flex items-center gap-3 rounded-2xl border border-violet-300/35 bg-violet-300/[0.08] px-4 py-3.5 no-underline hover:bg-violet-300/[0.12] transition-colors focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      data-testid="games-invite"
    >
      <span className="w-10 h-10 shrink-0 rounded-xl bg-violet-300/15 flex items-center justify-center">
        <Swords className="w-5 h-5 text-violet-300" aria-hidden="true" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-base font-bold text-white">What do you miss in your own games?</span>
        <span className="block text-sm font-medium text-white/65">Type your Lichess or Chess.com username and solve the chances you missed.</span>
      </span>
      <span className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-violet-300">
        Show me <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </span>
    </a>
  );
}
