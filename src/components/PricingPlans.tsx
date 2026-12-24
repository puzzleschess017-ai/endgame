// The three plans as one row on a shared panel: Free on the left, Monthly on the right and Yearly in the middle, the biggest,
// standing out of the panel above and below as a darker card with a badge: the plan we want people to pick. Its price is
// shown per month ($2.08), billed once a year.
// The Pricing page puts the buy buttons in it and the home page puts links to the Pricing page, so the buttons are handed in.
// They stand under the price, over what the plan holds, so they are on the first screen of a laptop.
import type { ReactNode } from 'react';
import { Check, Crown } from 'lucide-react';
import {
  PREMIUM_MONTHLY_CENTS,
  PREMIUM_MONTHLY_LABEL,
  PREMIUM_YEARLY_CENTS,
  PREMIUM_YEARLY_LABEL,
  priceLabel,
  yearlySavingPercent,
} from '../utils/premium';
import { ACCESS } from '../utils/access';
import { MATE2_COUNT } from '../matein2/progress';
import { OPENING_LINES_COUNT } from '../utils/pricing';

export type PlanId = 'free' | 'monthly' | 'yearly';

const most = (list: number[]) => Math.max(...list);

/** Five short lines a plan, so the three cards are on the first screen of a laptop; everything else is in the table under them. */
const FREE_POINTS = [
  'Puzzle modes, analysis and every theory lesson',
  `Your own games: the last ${most(ACCESS.free.games.counts)}, the ${ACCESS.free.games.puzzles} best to solve`,
  `Mate in 2: the first ${ACCESS.free.mate2} puzzles`,
  `Woodpecker: up to ${most(ACCESS.free.woodpecker.counts)} puzzles, ${most(ACCESS.free.woodpecker.cycles)} cycles`,
  'Blindfold: mate in 1, up to 7 pieces',
];

const PREMIUM_POINTS = [
  `Your own games: the last ${most(ACCESS.premium.games.counts)}, every chance to train`,
  `Mate in 2: all ${MATE2_COUNT} puzzles`,
  `Woodpecker: up to ${most(ACCESS.premium.woodpecker.counts)} puzzles, ${most(ACCESS.premium.woodpecker.cycles)} cycles`,
  'Blindfold: mate in 1, 2 and 3, all 10 drills',
  `All ${OPENING_LINES_COUNT} opening lines and all your mistakes`,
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

/** The free days on top of a paid card, big enough to be seen before the price. */
function TrialBadge({ days }: { days: number }) {
  return (
    <span
      className="self-start inline-flex items-center rounded-full bg-[#39ff88]/15 border border-[#39ff88]/50 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[#39ff88]"
      data-testid="plan-trial"
    >
      {`${days} days free`}
    </span>
  );
}

/**
 * `trialDays`: the free days a new subscription of this visitor starts with (0 when the account has had them, or for a
 * Premium player): shown on both paid cards.
 */
export default function PricingPlans({ action, trialDays = 0 }: { action: (plan: PlanId) => ReactNode; trialDays?: number }) {
  return (
    <div
      className="grid gap-3 md:grid-cols-3 items-stretch mt-3 md:my-3 rounded-3xl bg-[#1a2a47]/80 border border-white/10 shadow-[0_16px_44px_rgba(4,9,20,0.45)] p-3"
      data-testid="plans"
    >
      {/* On a phone the two paid plans come first and Free last. */}
      <section className="p-4 sm:p-5 flex flex-col gap-3.5 order-3 md:order-1" data-testid="plan-free">
        <h2 className="text-xl font-bold text-white tracking-tight">Free</h2>
        <div>
          <p className="text-4xl font-bold text-white tracking-tight tabular-nums">
            $0 <span className="text-sm font-semibold text-white/60">/ forever</span>
          </p>
          <p className="mt-1.5 text-sm font-semibold text-white/70">No card needed.</p>
        </div>
        {action('free')}
        <Points items={FREE_POINTS} tick="bg-white/10 text-white/70" />
      </section>

      {/* The middle one stands out of the panel above and below, with the badge on its upper edge. */}
      <section
        className="relative rounded-3xl bg-[#070e1c] border border-[#39ff88]/50 ring-1 ring-[#39ff88]/25 shadow-[0_24px_70px_rgba(57,255,136,0.2),0_16px_44px_rgba(4,9,20,0.6)] p-5 sm:p-6 flex flex-col gap-3.5 order-1 md:order-2 md:-my-6 md:py-8"
        data-testid="plan-yearly"
      >
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#39ff88] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#06210f]">
          Best value · save {yearlySavingPercent()}%
        </span>
        <h2 className="flex items-center gap-2 text-xl font-bold text-white tracking-tight">
          <Crown className="w-5 h-5 text-amber-300" aria-hidden="true" /> Yearly
        </h2>
        {trialDays > 0 && <TrialBadge days={trialDays} />}
        <div>
          <p className="text-5xl leading-none font-bold text-white tracking-tight tabular-nums" data-testid="plan-yearly-monthly">
            {priceLabel(Math.round(PREMIUM_YEARLY_CENTS / 12))} <span className="text-sm font-semibold text-white/60">/ month</span>
          </p>
          <p className="mt-1.5 text-sm font-semibold text-white/70">
            {trialDays > 0 ? `Free for ${trialDays} days, then billed yearly at ${PREMIUM_YEARLY_LABEL} ` : `Billed yearly at ${PREMIUM_YEARLY_LABEL} `}
            <span className="text-white/60 line-through">{priceLabel(PREMIUM_MONTHLY_CENTS * 12)}</span>
          </p>
        </div>
        {action('yearly')}
        <Points items={PREMIUM_POINTS} tick="bg-[#39ff88]/20 text-[#39ff88]" />
      </section>

      <section className="p-4 sm:p-5 flex flex-col gap-3.5 order-2 md:order-3" data-testid="plan-monthly">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white tracking-tight">
          <Crown className="w-5 h-5 text-amber-300" aria-hidden="true" /> Monthly
        </h2>
        {trialDays > 0 && <TrialBadge days={trialDays} />}
        <div>
          <p className="text-4xl font-bold text-white tracking-tight tabular-nums">
            {PREMIUM_MONTHLY_LABEL} <span className="text-sm font-semibold text-white/60">/ month</span>
          </p>
          <p className="mt-1.5 text-sm font-semibold text-white/70">
            {trialDays > 0 ? `Free for ${trialDays} days, then billed every month.` : 'Billed every month.'}
          </p>
        </div>
        {action('monthly')}
        <Points items={PREMIUM_POINTS} tick="bg-white/10 text-white/70" />
      </section>
    </div>
  );
}
