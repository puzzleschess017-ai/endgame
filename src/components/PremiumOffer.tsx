// What Premium adds, said at the moment it helps: under a result, to a signed-in person without Premium. A guest is asked for a
// free account first (GuestTrialEnd), except where a free account opens nothing (`guests`: the Endgame Trainer), and somebody
// with Premium sees nothing. `from` names the place in the address of the Pricing page, so the statistics of the site show
// which place brings people there (and utils/offerCount.ts counts the people).
import { useEffect, useState, type ReactNode } from 'react';
import { Crown } from './icons';
import { useAuth } from '../auth';
import { noteOffer } from '../utils/noteOffer';
import { startPremiumCheckout, usePremiumOpen } from './PremiumBuy';
import { PREMIUM_MONTHLY_LABEL } from '../utils/premium';

export type OfferPlace = 'home' | 'top' | 'games' | 'mate2' | 'review' | 'woodpecker' | 'woodpecker-save' | 'blindfold' | 'drills' | 'endgames' | 'eval' | 'blunder';

const BUTTON_CLASS =
  'btn-shine [--glow:252,211,77] w-full min-h-[44px] rounded-xl bg-amber-300 hover:bg-amber-200 px-4 py-2 text-[#0d0d0d] text-[15px] font-bold text-center flex items-center justify-center gap-2 no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300';

/** The address of the offer. Also notes that this account has seen it; whoever opens it is noted by the Pricing page. */
function useOffer(from: OfferPlace): string {
  useEffect(() => noteOffer('seen', from), [from]);
  return `/pricing?from=${from}`;
}

/** The button of the offer, also on its own where the panel has its own place for the text (Mate in 2). */
export function PremiumOfferButton({ from, className = '' }: { from: OfferPlace; className?: string }) {
  const href = useOffer(from);
  const open = usePremiumOpen();
  const trialDays = open?.trialDays ?? 0;
  return (
    <a href={href} data-testid="premium-offer-link" className={`${BUTTON_CLASS} ${className}`}>
      <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
      {/* Until it is known whether this account gets the free days, the place of the words is empty: they do not change before the eyes. */}
      <span className={open ? undefined : 'opacity-0'}>{trialDays > 0 ? `Try Premium free for ${trialDays} days` : 'Get Premium'}</span>
    </a>
  );
}

/**
 * The offer at the moment somebody wants more: the free days start from here, without the Pricing page in between. It is the monthly plan, so
 * that the first payment is a small one; what it costs afterwards stands under the button, with the way to the other plan. Without free
 * days, or where nothing can be bought, it is the button to the Pricing page.
 */
export function PremiumTrialButton({ from, beside, className = '' }: { from: OfferPlace; /** In one row with the button. */ beside?: ReactNode; className?: string }) {
  const href = useOffer(from);
  const open = usePremiumOpen();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Back from the payment page with the button of the browser: the page is as it was left.
  useEffect(() => {
    const back = (event: PageTransitionEvent) => event.persisted && setBusy(false);
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, []);
  const direct = open !== null && open.monthly && open.trialDays > 0;
  const start = async () => {
    setBusy(true);
    setError(null);
    const problem = await startPremiumCheckout('monthly', true);
    if (!problem) return;
    setError(problem);
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className={beside ? 'grid grid-flow-col auto-cols-fr gap-2' : 'contents'}>
        {beside}
        {direct ? (
          <button type="button" data-testid="premium-trial" disabled={busy} onClick={() => void start()} className={`${BUTTON_CLASS} cursor-pointer disabled:cursor-wait disabled:opacity-80 ${className}`}>
            <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
            {/* A key for each: a translated text is made anew. */}
            <span key={busy ? 'busy' : 'try'}>{busy ? 'Opening the payment page…' : `Try Premium free for ${open.trialDays} days`}</span>
          </button>
        ) : (
          <PremiumOfferButton from={from} className={className} />
        )}
      </div>
      {direct && (
        <p data-testid="premium-trial-terms" className="text-center text-[12.5px] font-medium leading-snug text-white/65">
          <span>{`Free for ${open.trialDays} days, then ${PREMIUM_MONTHLY_LABEL} a month.`}</span> <span>{`Cancel in the first ${open.trialDays} days and you pay nothing.`}</span>{' '}
          <a href={href} className="whitespace-nowrap font-semibold text-white/85 underline underline-offset-2 hover:text-white">
            Compare the plans
          </a>
        </p>
      )}
      {error && (
        <p role="alert" className="text-center text-sm font-medium text-[#ff9a9a]">
          {error}
        </p>
      )}
    </div>
  );
}

/** The offer as a few words in a line of text. */
export function PremiumOfferLink({ from, text }: { from: OfferPlace; text: string }) {
  const href = useOffer(from);
  return (
    <a href={href} data-testid={`premium-link-${from}`} className="font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 decoration-amber-300/40 focus-visible:outline-2 focus-visible:outline-amber-300">
      {text}
    </a>
  );
}

interface OfferProps {
  text: ReactNode;
  from: OfferPlace;
  /** In the whole width of a page: the button stands next to the text, not under it. */
  wide?: boolean;
  /** In a panel that has to fit on one screen: smaller. */
  tight?: boolean;
}

function Offer({ text, from, wide = false, tight = false }: OfferProps) {
  return (
    <div className={`flex flex-col rounded-xl border border-amber-300/40 bg-amber-300/10 ${tight ? 'gap-2 p-2.5' : 'gap-2.5 p-3.5'} ${wide ? 'sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5' : ''}`} data-testid="premium-offer">
      <p className={`${tight ? 'text-[13px]' : 'text-sm'} font-semibold text-white leading-snug ${wide ? 'sm:text-[15px]' : ''}`}>{text}</p>
      <PremiumOfferButton from={from} className={wide ? 'sm:!w-auto sm:shrink-0 sm:px-6' : tight ? 'lg:!min-h-[40px] lg:!py-1.5' : ''} />
    </div>
  );
}

export default function PremiumOffer({ guests = false, ...offer }: OfferProps & { guests?: boolean }) {
  const { tier } = useAuth();
  return tier === 'free' || (guests && tier === 'guest') ? <Offer {...offer} /> : null;
}
