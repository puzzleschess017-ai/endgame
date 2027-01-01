// The plans as two cards: Free, outlined, and Premium, filled, with a switch between Yearly and Monthly. Both ways of paying
// open the same Premium, so what it holds is listed once and only the price changes. Yearly is chosen at first: the plan we
// want people to pick; another choice stays for the tab (utils/planChoice.ts). Its price is shown per month ($2.08), billed once a year.
// The Pricing page puts the buy buttons in it and the home page puts links to the Pricing page, so the buttons are handed in.
// They stand under the price, over what the plan holds, so they are on the first screen of a laptop.
import { useState, type ReactNode } from 'react';
import { Check, Crown } from 'lucide-react';
import {
  PREMIUM_MONTHLY_CENTS,
  PREMIUM_MONTHLY_LABEL,
  PREMIUM_YEARLY_CENTS,
  PREMIUM_YEARLY_LABEL,
  priceLabel,
  yearlySavingPercent,
  type PremiumPlan,
} from '../utils/premium';
import { ACCESS } from '../utils/access';
import { MATE2_COUNT } from '../matein2/progress';
import { loadPlan, savePlan } from '../utils/planChoice';
import { ENDGAMES_COUNT, OPENING_LINES_COUNT } from '../utils/pricing';

export type PlanId = 'free' | 'monthly' | 'yearly';

const most = (list: number[]) => Math.max(...list);

/** A few short lines a plan, so the two cards are on the first screen of a laptop; everything else is in the table under them. */
const FREE_POINTS = [
  'Puzzle modes, analysis and every theory lesson',
  `Whole games analyzed move by move: ${ACCESS.free.reviews.most} a day`,
  `Your own games: ${most(ACCESS.free.games.counts)} a week, every chance to solve`,
  `Mate in 2: ${ACCESS.free.mate2.most} new puzzles a day`,
  `Endgame Trainer: ${ACCESS.free.endgames} endgames`,
  `Chess Eval and Spot the Blunder: ${ACCESS.free.evalRounds.most} round a day of each`,
  `Opening Trainer: all ${OPENING_LINES_COUNT} lines`,
  `Woodpecker: up to ${most(ACCESS.free.woodpecker.counts)} puzzles, ${most(ACCESS.free.woodpecker.cycles)} cycles`,
  'Blindfold: mate in 1, up to 7 pieces',
];

const PREMIUM_POINTS = [
  'Whole games analyzed move by move: as many as you like',
  `Your own games: the last ${most(ACCESS.premium.games.counts)}, every chance to train`,
  `Mate in 2: all ${MATE2_COUNT} puzzles`,
  `Endgame Trainer: all ${ENDGAMES_COUNT} endgames`,
  'Chess Eval and Spot the Blunder: as many rounds as you like',
  `Woodpecker: endgames, the Mixed level, up to ${most(ACCESS.premium.woodpecker.counts)} puzzles, and unlimited saved sets`,
  'Blindfold: mate in 1, 2 and 3, all 10 drills',
  `Review Mistakes: all of them, not just the newest ${ACCESS.free.review}`,
];

function Points({ items, tick }: { items: string[]; tick: string }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-sm font-medium text-white/80 leading-snug">
          <span className={`mt-px w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${tick}`}>
            <Check className="w-3 h-3" aria-hidden="true" />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

const BILLING: PremiumPlan[] = ['yearly', 'monthly'];

/** How Premium is paid: the choice changes the price and the button of the card. */
function BillingSwitch({ value, onChange }: { value: PremiumPlan; onChange: (plan: PremiumPlan) => void }) {
  return (
    <div role="group" aria-label="Pricing" className="flex gap-1 rounded-xl bg-[#06170f] p-1 max-sm:w-full">
      {BILLING.map((plan) => (
        <button
          key={plan}
          type="button"
          aria-pressed={value === plan}
          data-testid={`billing-${plan}`}
          onClick={() => onChange(plan)}
          className={`min-h-[44px] max-sm:grow rounded-lg px-2.5 sm:px-3.5 text-sm font-bold leading-tight cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88] ${
            value === plan ? 'bg-white text-[#0d0d0d]' : 'text-white/85 hover:text-white'
          }`}
        >
          {plan === 'yearly' ? `Yearly, save ${yearlySavingPercent()}%` : 'Monthly'}
        </button>
      ))}
    </div>
  );
}

/**
 * `trialDays`: the free days a new subscription of this visitor starts with (0 when the account has had them, or for a
 * Premium player): said under the price.
 */
export default function PricingPlans({ action, trialDays = 0 }: { action: (plan: PlanId) => ReactNode; trialDays?: number }) {
  const [billing, setBilling] = useState(loadPlan);
  const choose = (plan: PremiumPlan) => {
    savePlan(plan);
    setBilling(plan);
  };
  const yearly = billing === 'yearly';
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1.35fr] items-stretch" data-testid="plans">
      {/* On a phone Premium comes first and Free last. */}
      <section data-testid="plan-free" className="order-2 md:order-1 rounded-2xl border border-white/30 p-5 sm:p-7 flex flex-col gap-4">
        <h2 className="md:min-h-[52px] flex items-center text-xl font-bold text-white tracking-tight">Free</h2>
        <div>
          <p className="text-5xl leading-none font-bold text-white tracking-tight tabular-nums">
            $0 <span className="text-sm font-semibold text-white/60">/ forever</span>
          </p>
          <p className="mt-2 text-sm font-semibold text-white/70">No card needed.</p>
        </div>
        <div data-plan-action>{action('free')}</div>
        <Points items={FREE_POINTS} tick="bg-white/10 text-white/70" />
      </section>

      <section data-testid="plan-premium" data-billing={billing} className="order-1 md:order-2 rounded-2xl bg-[#14402f] p-5 sm:p-7 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white tracking-tight">
            <Crown className="w-5 h-5 text-amber-300" aria-hidden="true" /> Premium
          </h2>
          <BillingSwitch value={billing} onChange={choose} />
        </div>
        {/* A new key for each choice: the price and the button are made anew, so nothing (an error, a translated text) is left of the other one. */}
        <div key={billing} className="flex flex-col gap-4">
          <div>
            <p className="text-5xl leading-none font-bold text-white tracking-tight tabular-nums" data-testid="plan-premium-price">
              {yearly ? priceLabel(Math.round(PREMIUM_YEARLY_CENTS / 12)) : PREMIUM_MONTHLY_LABEL}{' '}
              <span className="text-sm font-semibold text-white/75">/ month</span>
            </p>
            {yearly ? (
              <p className="mt-2 text-sm font-semibold text-white/80">
                {trialDays > 0 ? `Free for ${trialDays} days, then billed yearly at ${PREMIUM_YEARLY_LABEL} ` : `Billed yearly at ${PREMIUM_YEARLY_LABEL} `}
                <span className="text-white/70 line-through">{priceLabel(PREMIUM_MONTHLY_CENTS * 12)}</span>
              </p>
            ) : (
              <p className="mt-2 text-sm font-semibold text-white/80">
                {trialDays > 0 ? `Free for ${trialDays} days, then ${PREMIUM_MONTHLY_LABEL} a month.` : 'Billed every month.'}
              </p>
            )}
          </div>
          <div data-plan-action>{action(billing)}</div>
        </div>
        <Points items={PREMIUM_POINTS} tick="bg-[#39ff88]/20 text-[#39ff88]" />
      </section>
    </div>
  );
}
