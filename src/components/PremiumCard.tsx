import { useAuth } from '../auth';
import { MATE2_COUNT } from '../matein2/progress';
import { ACCESS } from '../utils/access';
import { chances, expectedPuzzles, loadShownGames } from '../utils/ownGames';
import { ENDGAMES_COUNT } from '../utils/pricing';
import { PremiumOfferButton } from './PremiumOffer';
import { RailIcon } from './RailIcons';

/**
 * Premium on the Dashboard, for an account without it: what it adds, in numbers. Whoever has searched their own games reads how many
 * tactics the last 100 probably hold, going by the ones searched.
 */
export default function PremiumCard() {
  const { tier, status } = useAuth();
  if (tier !== 'free' || status !== 'ready') return null;
  const games = Math.max(...ACCESS.premium.games.counts);
  const store = loadShownGames();
  const expected = store && expectedPuzzles(store, games);
  const personal = store !== null && expected !== null && expected > chances(store).length;
  return (
    <section aria-label="Premium" data-testid="premium-card" className="rounded-2xl border border-amber-300/40 bg-amber-300/[0.07] p-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
      <div className="flex items-center gap-3 min-w-0 flex-1 basis-72">
        <RailIcon name="premium" size={34} />
        <div className="min-w-0">
          <h2 className="text-[17px] sm:text-lg font-bold text-white tracking-tight leading-snug">{personal ? `Your last ${games} games hide about ${expected} tactics` : 'Unlimited game analysis with Premium'}</h2>
          <p className="text-[13px] font-medium text-white/75 leading-snug">
            {personal
              ? `Premium finds them and trains them with you. Also unlimited game analysis, ${MATE2_COUNT} mates in 2 and ${ENDGAMES_COUNT} endgames.`
              : `Also ${MATE2_COUNT} mates in 2 with no daily limit, ${ENDGAMES_COUNT} endgames against Stockfish and the last ${games} of your own games.`}
          </p>
        </div>
      </div>
      <PremiumOfferButton from="home" className="sm:!w-auto sm:px-6 shrink-0" />
    </section>
  );
}
