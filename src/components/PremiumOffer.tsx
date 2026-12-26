// What Premium adds, said at the moment it helps: under a result, to a signed-in person without Premium. A guest is asked for a
// free account first (GuestTrialEnd), except where a free account opens nothing (`guests`: the Endgame Trainer), and somebody
// with Premium sees nothing. `from` names the place in the address of the Pricing page, so the statistics of the site show
// which place brings people there.
import { Crown } from 'lucide-react';
import { useAuth } from '../auth';
import { usePremiumOpen } from './PremiumBuy';

export type OfferPlace = 'games' | 'mate2' | 'review' | 'woodpecker' | 'blindfold' | 'drills' | 'openings' | 'endgames';

const BUTTON_CLASS =
  'btn-shine [--glow:252,211,77] w-full min-h-[44px] rounded-xl bg-amber-300 hover:bg-amber-200 px-4 py-2 text-[#0d0d0d] text-[15px] font-bold text-center flex items-center justify-center gap-2 no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300';

/** The button of the offer, also on its own where the panel has its own place for the text (Mate in 2). */
export function PremiumOfferButton({ from, className = '' }: { from: OfferPlace; className?: string }) {
  const trialDays = usePremiumOpen()?.trialDays ?? 0;
  return (
    <a href={`/pricing?from=${from}`} data-testid="premium-offer-link" className={`${BUTTON_CLASS} ${className}`}>
      <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
      {trialDays > 0 ? `Try Premium free for ${trialDays} days` : 'Get Premium'}
    </a>
  );
}

function Offer({ text, from }: { text: string; from: OfferPlace }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-amber-300/40 bg-amber-300/10 p-3.5" data-testid="premium-offer">
      <p className="text-sm font-semibold text-white leading-snug">{text}</p>
      <PremiumOfferButton from={from} />
    </div>
  );
}

export default function PremiumOffer({ guests = false, ...offer }: { text: string; from: OfferPlace; guests?: boolean }) {
  const { tier } = useAuth();
  return tier === 'free' || (guests && tier === 'guest') ? <Offer {...offer} /> : null;
}
