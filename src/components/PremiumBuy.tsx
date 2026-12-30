// The buy button of one Premium plan (monthly or yearly), bought from Dodo's payment page. What can be bought comes from
// the server (GET /api/premium), which says which of the two products are set up; the Pricing page asks once and hands
// the answer to the button of the chosen plan.
import { useEffect, useRef, useState } from 'react';
import { PRIMARY_BUTTON_CLASS } from './panelUi';
import { auth, authHeaders, useAuth } from '../auth';
import { noteOffer } from '../utils/noteOffer';
import { forgetBuying, wantsToBuy, wantToBuy } from '../utils/planChoice';
import { PREMIUM_MONTHLY_LABEL, PREMIUM_YEARLY_LABEL, type PremiumPlan } from '../utils/premium';

export interface PremiumOpen {
  monthly: boolean;
  yearly: boolean;
  /** The free days a new subscription of this visitor starts with; 0 once the account has had them. */
  trialDays: number;
}

const CLOSED: PremiumOpen = { monthly: false, yearly: false, trialDays: 0 };

/** The answer for the person signed in now, asked once and shared by everything on the page that needs it. */
let asked: { person: string | null; answer: Promise<PremiumOpen | null> } | null = null;

/** null: the sign-in has just run out, so ask again once it is renewed. */
function askPremium(person: string | null): Promise<PremiumOpen | null> {
  if (asked && asked.person === person) return asked.answer;
  const answer = fetch('/api/premium', { headers: authHeaders() })
    .then(async (res) => {
      if (res.status === 401) {
        asked = null;
        return null;
      }
      const body = (res.ok ? await res.json() : null) as { monthly?: unknown; yearly?: unknown; trialDays?: unknown } | null;
      if (!body) throw new Error('no answer');
      const trialDays = typeof body.trialDays === 'number' && body.trialDays > 0 ? body.trialDays : 0;
      return { monthly: body.monthly === true, yearly: body.yearly === true, trialDays };
    })
    .catch(() => {
      asked = null; // asked again next time
      return CLOSED;
    });
  asked = { person, answer };
  return answer;
}

/** Which plans can be bought right now, and whether they start with free days (null until the server has answered). */
export function usePremiumOpen(): PremiumOpen | null {
  const { session } = useAuth();
  const person = session?.userId ?? null;
  const token = session?.accessToken ?? null;
  const [open, setOpen] = useState<PremiumOpen | null>(null);
  useEffect(() => {
    let current = true;
    void askPremium(person).then((answer) => current && setOpen(answer));
    return () => {
      current = false;
    };
  }, [person, token]);
  return open;
}

/** Asks the server for a checkout of Premium and goes to its page. Returns an error message when that did not work. */
async function startPremiumCheckout(plan: PremiumPlan, trial: boolean): Promise<string | null> {
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      // `trial`: this button promised free days, so the server must not open a page that charges at once.
      body: JSON.stringify({ offer: `premium:${plan}`, trial }),
    });
    const body = (await res.json().catch(() => null)) as { url?: unknown; error?: unknown } | null;
    if (res.ok && typeof body?.url === 'string') {
      noteOffer('checkout', plan);
      window.location.assign(body.url);
      return null;
    }
    if (res.status === 409) {
      asked = null;
      void auth.refreshPlan(); // the account is already Premium: show it
    }
    return typeof body?.error === 'string' ? body.error : 'The payment page could not be opened. Please try again.';
  } catch {
    return 'The payment page could not be opened. Check your connection and try again.';
  }
}

interface PremiumBuyProps {
  plan: PremiumPlan;
  open: PremiumOpen | null;
  signedIn: boolean;
  returnTo: string;
  /** True while the page waits for the payment to arrive as Premium. */
  unlocking: boolean;
}

export default function PremiumBuy({ plan, open, signedIn, returnTo, unlocking }: PremiumBuyProps) {
  const { status } = useAuth();
  // Somebody who has just signed up to buy this plan: the button was pressed before the sign-up, so the payment page opens by itself.
  const [goOn] = useState(() => (signedIn && wantsToBuy()?.plan === plan ? wantsToBuy() : null));
  const [busy, setBusy] = useState(goOn !== null);
  const [error, setError] = useState<string | null>(null);

  const buy = async (trial: boolean) => {
    setBusy(true);
    setError(null);
    const problem = await startPremiumCheckout(plan, trial);
    if (problem) {
      setError(problem);
      setBusy(false);
    }
  };

  // Back from the payment page with the button of the browser: the page is as it was left, and the button may be pressed again.
  useEffect(() => {
    const back = (event: PageTransitionEvent) => event.persisted && setBusy(false);
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, []);

  const gone = useRef(false);
  useEffect(() => {
    if (!goOn || !open || status !== 'ready' || gone.current) return;
    gone.current = true;
    // Once: coming back from the payment page opens the Pricing page as always.
    forgetBuying();
    if (open[plan]) void buy(goOn.trialDays > 0);
    else setBusy(false);
  });

  const price = plan === 'monthly' ? PREMIUM_MONTHLY_LABEL : PREMIUM_YEARLY_LABEL;
  const trialDays = open?.trialDays ?? 0;
  // Said next to the button, before the payment page: when the first payment comes, how much it is, and how to pay nothing.
  const terms =
    trialDays > 0 ? (
      <p data-testid={`premium-terms-${plan}`} className="text-xs font-medium text-white/70 leading-snug text-center">
        {`Free for ${trialDays} days, then ${price} a ${plan === 'monthly' ? 'month' : 'year'}. Cancel before that and you pay nothing.`}
      </p>
    ) : null;
  const buttonClass = PRIMARY_BUTTON_CLASS;
  return (
    <div data-testid={`premium-buy-${plan}`} className="flex flex-col gap-2">
      {unlocking ? (
        <p data-testid="premium-unlocking" role="status" className="text-sm font-bold text-[#39ff88]">
          Almost done. Turning Premium on…
        </p>
      ) : !signedIn ? (
        <>
          <a
            href={`/login?tab=signup&next=${encodeURIComponent(returnTo)}`} rel="nofollow"
            onClick={() => wantToBuy({ plan, trialDays })}
            data-testid={`premium-signup-${plan}`}
            className={`${buttonClass} flex items-center justify-center text-center no-underline`}
          >
            {trialDays > 0 ? `Sign up and try ${trialDays} days free` : 'Sign up to get Premium'}
          </a>
          {terms}
        </>
      ) : open === null && !busy ? (
        <p className="text-sm font-medium text-white/70">Checking…</p>
      ) : open !== null && !open[plan] ? (
        <p data-testid={`premium-soon-${plan}`} className="text-sm font-medium text-white/70">
          Opens soon.
        </p>
      ) : (
        <>
          <button type="button" data-testid={`premium-${plan}`} disabled={busy} onClick={() => void buy(trialDays > 0)} className={buttonClass}>
            {busy ? 'Opening the payment page…' : trialDays > 0 ? `Try ${trialDays} days free` : `Get ${plan === 'monthly' ? 'monthly' : 'yearly'} Premium · ${price}`}
          </button>
          {terms}
          {error && (
            <p role="alert" data-testid="premium-error" className="text-sm font-medium text-[#ffd2cc]">
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
