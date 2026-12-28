import { ArrowRight } from 'lucide-react';
import { useAuth } from '../auth';
import { ACCESS } from '../utils/access';
import { blundersIn, chances, loadShownGames, searchOpensAt } from '../utils/ownGames';
import GamesSearch, { GAMES_BOX_CLASS, GAMES_BUTTON_CLASS } from './GamesSearch';
import { RailIcon } from './RailIcons';

/**
 * Your Games on the Dashboard: the field for the username until the first search, then what was missed and how much of it
 * waits to be solved, or that the free search of the week is open again. `loading`: the results of the account are still on their way, so it is not known yet which of the two.
 */
export default function GamesCard({ loading = false }: { loading?: boolean }) {
  const { tier } = useAuth();
  const store = loadShownGames();
  const games = Object.keys(store?.games ?? {}).length;
  if (!store || games === 0) return loading ? <div className="min-h-[82px]" aria-hidden="true" /> : <GamesSearch wide />;

  const missed = chances(store).length;
  const counted = blundersIn(store);
  const access = ACCESS[tier].games;
  const open = access.solve ? chances(store).filter((p) => !p.solved).length : 0;
  // A free account searches once a week: the day it may again is worth a word (not before its first search of that kind).
  const searchAgain = access.everyDays > 0 && store.freeSearchAt > 0 && searchOpensAt(store, access.everyDays, Date.now()) === 0;
  return (
    <section aria-label="Your Games" data-testid="games-card" className={`${GAMES_BOX_CLASS} p-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3`}>
      <div className="flex items-center gap-3 min-w-0">
        <RailIcon name="games" size={34} />
        <div className="min-w-0">
          <h2 className="text-[17px] sm:text-lg font-bold text-white tracking-tight leading-snug">
            {counted && counted.blunders > 0 ? `Blunders: ${counted.blunders} in ${counted.games} games.` : missed === 0 ? `Nothing missed in ${games} games. Well played!` : missed === 1 ? `You missed 1 chance in ${games} games.` : `You missed ${missed} chances in ${games} games.`}
          </h2>
          {searchAgain ? (
            <p className="text-[13px] font-semibold text-white" data-testid="games-card-again">Your free search of the week is ready.</p>
          ) : (
            open > 0 && <p className="text-[13px] font-medium text-white/65">{`To solve: ${open}`}</p>
          )}
        </div>
      </div>
      <a href="/games" className={`${GAMES_BUTTON_CLASS} max-sm:w-full`} data-testid="games-card-go">
        {open > 0 && !searchAgain ? 'Solve them' : 'Your Games'} <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
    </section>
  );
}
