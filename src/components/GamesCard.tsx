import { ArrowRight } from 'lucide-react';
import { useAuth } from '../auth';
import { ACCESS } from '../utils/access';
import { loadOwnGames, pickFree } from '../utils/ownGames';
import GamesSearch, { GAMES_BOX_CLASS, GAMES_BUTTON_CLASS } from './GamesSearch';
import { RailIcon } from './RailIcons';

/**
 * Your Games on the Dashboard: the field for the username until the first search, then what was missed and how much of it
 * waits to be solved. `loading`: the results of the account are still on their way, so it is not known yet which of the two.
 */
export default function GamesCard({ loading = false }: { loading?: boolean }) {
  const { tier } = useAuth();
  const store = loadOwnGames();
  const games = Object.keys(store?.games ?? {}).length;
  if (!store || games === 0) return loading ? <div className="min-h-[82px]" aria-hidden="true" /> : <GamesSearch wide />;

  const missed = store.puzzles.length;
  const allowed = ACCESS[tier].games.puzzles;
  // The few of a free account are picked on the page itself; here the same ones are counted.
  const free = pickFree(store, allowed).free;
  const open = store.puzzles.filter((p) => !p.solved && (allowed === Infinity || free.includes(p.puzzleId))).length;
  return (
    <section aria-label="Your Games" data-testid="games-card" className={`${GAMES_BOX_CLASS} p-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3`}>
      <div className="flex items-center gap-3 min-w-0">
        <RailIcon name="games" size={34} />
        <div className="min-w-0">
          <h2 className="text-[17px] sm:text-lg font-bold text-white tracking-tight leading-snug">
            {missed === 0 ? `Nothing missed in ${games} games. Well played!` : missed === 1 ? `You missed 1 chance in ${games} games.` : `You missed ${missed} chances in ${games} games.`}
          </h2>
          {open > 0 && <p className="text-[13px] font-medium text-white/65">{`To solve: ${open}`}</p>}
        </div>
      </div>
      <a href="/games" className={`${GAMES_BUTTON_CLASS} max-sm:w-full`} data-testid="games-card-go">
        {open > 0 ? 'Solve them' : 'Your Games'} <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
    </section>
  );
}
