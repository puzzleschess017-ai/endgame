// The Pricing tab: what is free, what Premium adds, and the buttons that buy it (payment on Dodo's page).
// After paying, Dodo sends the person back here (?purchase=premium&status=...); the plan arrives a moment later through the
// webhook, so the page asks the account again every few seconds until Premium is there.
import { useEffect, useState } from 'react';
import { Check, Crown, Minus } from '../components/icons';
import AppShell from '../components/AppShell';
import PremiumBuy, { usePremiumOpen } from '../components/PremiumBuy';
import PricingPlans from '../components/PricingPlans';
import { SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import SubscriptionCard from '../components/SubscriptionCard';
import { auth, useAuth } from '../auth';
import { pricingGroups, type Cell } from '../utils/pricing';
import { noteOffer } from '../utils/noteOffer';
import { cameFrom } from '../utils/offerCount';
import { forgetBuying } from '../utils/planChoice';
import { PREMIUM_TRIAL_DAYS } from '../utils/premium';
import { readSavedUsername } from '../utils/profile';
import { setPageTitle } from '../utils/pageTitle';

const CARD = 'bg-[#171717] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(0,0,0,0.45)]';

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'How do the free days work?',
    a: `You choose a plan and enter your card on the page of Dodo Payments. Nothing is charged for ${PREMIUM_TRIAL_DAYS} days. Then the plan goes on by itself and you pay its price. Cancel before the ${PREMIUM_TRIAL_DAYS} days are over, with the Cancel button on this page, and you pay nothing. Every account gets the free days once.`,
  },
  {
    q: 'Which account gets Premium?',
    a: 'The one you are signed in with when you pay. Sign in first, pay, and Premium shows up on every device where you use that account, usually within seconds.',
  },
  {
    q: 'How do I pay?',
    a: 'On the payment page of Dodo Payments, our payment provider and the seller of Premium. Your card details go to Dodo and never reach this site. Depending on your country, tax is added at checkout.',
  },
  {
    q: 'Can I cancel?',
    a: `Yes, at any time, with the Cancel button in the “Your subscription” section of this page. Cancel during the ${PREMIUM_TRIAL_DAYS} free days and you pay nothing. Cancel later and the next payment stops, while you keep Premium until the end of the period you have paid for. Payments already taken are not refunded; see the Refund and Cancellation Policy. You can also cancel in Dodo’s customer portal (the link is in your receipt e-mail), or write to us on the Contact page.`,
  },
  {
    q: 'What happens to my results if Premium ends?',
    a: 'Nothing is deleted. Your results, statistics and settings stay on your account; only the Premium options lock again.',
  },
];

function CellView({ value, premium }: { value: Cell; premium?: boolean }) {
  if (value === true) return <Check className={`mx-auto w-4 h-4 ${premium ? 'text-amber-300' : 'text-[#39ff88]'}`} aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto w-4 h-4 text-white/35" aria-label="Not included" />;
  return <span className={premium ? 'font-bold text-white' : 'text-white/85'}>{value}</span>;
}

export default function PricingPage() {
  const { session, tier, name, status } = useAuth();
  const signedIn = session !== null;
  const isPremium = tier === 'premium';
  const open = usePremiumOpen();

  const [paid] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const status = (params.get('status') ?? '').toLowerCase();
    return params.get('purchase') === 'premium' && (status === '' || ['succeeded', 'active', 'processing'].includes(status));
  });
  const [tries, setTries] = useState(0);
  const waiting = paid && signedIn && !isPremium && tries < 12;
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => {
      setTries((n) => n + 1);
      void auth.refreshPlan();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [waiting, tries]);

  useEffect(() => {
    setPageTitle('Pricing: Free, Monthly and Yearly | Chess Tactics Guide');
  }, []);

  useEffect(() => {
    if (status !== 'ready') return;
    // Back here without an account, or with Premium: nobody is on the way to the payment page any more.
    if (!signedIn || isPremium) forgetBuying();
    else noteOffer('pricing', cameFrom(window.location.search));
  }, [status, signedIn, isPremium]);

  return (
    <AppShell username={name || readSavedUsername()}>
      <div className="mx-auto w-full max-w-[1000px] flex flex-col gap-5" data-testid="pricing">
        {/* One low line, so the three plans fit under it on the first screen of a laptop. */}
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Crown className="w-6 h-6 text-amber-300" aria-hidden="true" />
          <h1 className="text-2xl font-bold tracking-tight text-white">Pricing</h1>
          <p className="max-sm:w-full text-sm font-medium text-white/75">Training is free. Premium opens every option.</p>
        </header>

        <PricingPlans
          trialDays={isPremium ? 0 : open?.trialDays ?? 0}
          action={(plan) =>
            plan === 'free' ? (
              !signedIn ? (
                <a href="/login?tab=signup&next=%2Fpricing" rel="nofollow" onClick={forgetBuying} className={`${SECONDARY_BUTTON_CLASS} !min-h-[48px] flex items-center justify-center no-underline`}>
                  Sign up free
                </a>
              ) : null
            ) : !isPremium ? (
              <PremiumBuy plan={plan} open={open} signedIn={signedIn} returnTo="/pricing" unlocking={waiting} />
            ) : null
          }
        />

        {/* Under the plans, so the prices and the buy buttons are the first thing on the page. */}
        {isPremium && (
          <p
            data-testid="pricing-has-premium"
            className={`${CARD} border-[#39ff88]/40 px-5 py-3 flex items-center gap-2 text-sm font-bold text-[#39ff88]`}
          >
            <Check className="w-4 h-4" aria-hidden="true" /> You have Premium. Thank you!
          </p>
        )}
        {isPremium && signedIn && <SubscriptionCard />}

        <section className={`${CARD} p-3 sm:p-5`} aria-labelledby="compare-title">
          <h2 id="compare-title" className="px-2 pt-1 pb-3 text-xl font-bold text-white tracking-tight">
            Compare
          </h2>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Compare the plans">
            <table className="w-full sm:min-w-[560px] text-[13px] sm:text-sm" data-testid="pricing-table">
              <thead>
                <tr className="text-xs font-bold uppercase tracking-wider text-white/60">
                  <th scope="col" className="text-left px-2 py-2 font-bold">
                    <span className="sr-only">Feature</span>
                  </th>
                  {/* A phone has room for two plans: Guest is left out there, so Premium is not off the screen. */}
                  <th scope="col" className="max-sm:hidden px-2 py-2 font-bold">Guest</th>
                  <th scope="col" className="px-2 py-2 font-bold">Free account</th>
                  <th scope="col" className="px-2 py-2 font-bold text-amber-300">Premium</th>
                </tr>
              </thead>
              {pricingGroups().map((group) => (
                <tbody key={group.id}>
                  <tr>
                    <th colSpan={4} scope="colgroup" className="text-left px-2 pt-4 pb-1 text-sm font-bold text-white">
                      {group.title}
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row.label} className="border-t border-white/10 text-center">
                      <th scope="row" className="text-left px-2 py-2 font-medium text-white/80">
                        {row.label}
                      </th>
                      <td className="max-sm:hidden px-2 py-2"><CellView value={row.guest} /></td>
                      <td className="px-2 py-2"><CellView value={row.free} /></td>
                      <td className="px-2 py-2"><CellView value={row.premium} premium /></td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </section>

        <section className={`${CARD} p-5 sm:p-6 flex flex-col gap-4`} aria-labelledby="faq-title">
          <h2 id="faq-title" className="text-xl font-bold text-white tracking-tight">
            Questions
          </h2>
          {FAQ.map((item) => (
            <div key={item.q}>
              <h3 className="text-sm font-bold text-white">{item.q}</h3>
              <p className="mt-0.5 text-sm font-medium text-white/75 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </section>
      </div>
    </AppShell>
  );
}
