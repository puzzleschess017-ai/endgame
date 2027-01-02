import { ArrowRight } from 'lucide-react';
import { useAuth } from '../auth';
import { ACCESS } from '../utils/access';
import { chances, loadOwnGames, loadShownGames, searchOpensAt } from '../utils/ownGames';
import GamesSearch, { GAMES_BOX_CLASS, GAMES_BUTTON_CLASS } from './GamesSearch';
import { RailIcon } from './RailIcons';

/**
 * Your Games on the Dashboard: the field for the username until the first search, then how many tactics there are and how much of them
 * waits to be solved, or that the free search of the week is open again. `loading`: the results of the account are still on their way, so it is not known yet which of the two.
 */
export default function GamesCard({ loading = false }: { loading?: boolean }) {
  const { tier } = useAuth();
  const store = loadShownGames();
  const games = Object.keys(store?.games ?? {}).length;
  // The player was taken away and the free search of the week is used: there is nothing to search until it opens again.
  const every = ACCESS[tier].games.everyDays;
  if (games === 0 && every > 0 && searchOpensAt(loadOwnGames(), every, Date.now()) > 0) return null;
  if (!store || games === 0) return loading ? <div className="min-h-[82px]" aria-hidden="true" /> : <GamesSearch wide />;

  const found = chances(store).length;
  const access = ACCESS[tier].games;
  const open = access.solve ? chances(store).filter((p) => !p.solved).length : 0;
  // A free account searches once a week: the day it may again is worth a word (not before its first search of that kind).
  const searchAgain = access.everyDays > 0 && store.freeSearchAt > 0 && searchOpensAt(store, access.everyDays, Date.now()) === 0;
  return (
    <section aria-label="Your Games" data-testid="games-card" className={`${GAMES_BOX_CLASS} p-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3`}>
      <div className="flex items-center gap-3 min-w-0">
        <RailIcon name="games" size={34} />
        <div className="min-w-0">
          <h2 className="text-[17px] sm:text-lg font-bold text-white tracking-tight leading-snug">Your Games</h2>
          <p className="flex flex-wrap gap-x-2 text-[13px] font-medium text-white/75">
            <span>{found > 0 ? `Tactics: ${found} in ${games} games.` : `No tactics found in ${games} games.`}</span>
            {searchAgain ? (
              <span className="font-semibold text-white" data-testid="games-card-again">Your free search of the week is ready.</span>
            ) : (
              open > 0 && <span className="font-semibold text-white">{`To solve: ${open}`}</span>
            )}
          </p>
        </div>
      </div>
      <a href="/games" className={`${GAMES_BUTTON_CLASS} max-sm:w-full`} data-testid="games-card-go">
        {searchAgain ? 'Search again' : open > 0 ? 'Solve them' : 'Open'} <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
    </section>
  );
}
