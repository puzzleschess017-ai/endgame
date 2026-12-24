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
import { OPENING_LINES_COUNT } from '../utils/pricing';

export type PlanId = 'free' | 'monthly' | 'yearly';

const most = (list: number[]) => Math.max(...list);

const FREE_POINTS = [
  'Puzzle Streak, Survival, Coordinates, Analysis with Stockfish, Board Editor and every theory lesson',
  `Your own games: what you missed in the last ${most(ACCESS.free.games.counts)}, the ${ACCESS.free.games.puzzles} best to solve`,
  'Woodpecker: sets of up to 100 puzzles, up to 4 cycles, Easy to Hard',
  'Blindfold: mate in 1 with up to 7 pieces, 1 drill',
  'Your results on every device with a free account',
];

/** What it does for the player comes first, the bigger sets and levels after it. */
const PREMIUM_POINTS = [
  `Your own games: the chances you missed in up to ${most(ACCESS.premium.games.counts)} games, trained in cycles until you see them at once`,
  'A weekly report: do you miss less than last week?',
  'Woodpecker: sets of up to 500 puzzles, up to 9 cycles, Expert and Endgame puzzles',
  'Blindfold: mate in 1, 2 and 3, up to all 32 pieces, all 10 drills',
  `Opening Trainer: all ${OPENING_LINES_COUNT} lines`,
  `Review Mistakes: all of them, not only the ${ACCESS.free.review} newest`,
];

/** What Yearly says: everything Monthly has, and why paying once a year is better. */
function yearlyPoints(points: string[]): string[] {
  const months = Math.round((PREMIUM_MONTHLY_CENTS * 12 - PREMIUM_YEARLY_CENTS) / PREMIUM_MONTHLY_CENTS);
  return [
    ...points,
    `Save ${priceLabel(PREMIUM_MONTHLY_CENTS * 12 - PREMIUM_YEARLY_CENTS)} a year, about ${months} months free`,
  ];
}

function Points({ items, tick }: { items: string[]; tick: string }) {
  return (
    <ul className="flex flex-col gap-2.5">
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

export default function PricingPlans({ action }: { action: (plan: PlanId) => ReactNode }) {
  return (
    <div
      className="grid gap-3 md:grid-cols-3 items-stretch md:my-7 rounded-3xl bg-[#1a2a47]/80 border border-white/10 shadow-[0_16px_44px_rgba(4,9,20,0.45)] p-3 sm:p-4"
      data-testid="plans"
    >
      <section className="p-4 sm:p-6 flex flex-col gap-4 md:order-1" data-testid="plan-free">
        <p className="text-4xl font-bold text-white tracking-tight tabular-nums">
          $0 <span className="text-sm font-semibold text-white/60">/ forever</span>
        </p>
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Free</h2>
          <p className="mt-1 text-sm font-medium text-white/60 leading-snug">Puzzles and a Woodpecker and Blindfold trial without an account; more with a free one.</p>
        </div>
        {action('free')}
        <Points items={FREE_POINTS} tick="bg-white/10 text-white/70" />
      </section>

      {/* The middle one is the biggest: it stands out of the panel above and below. */}
      <section
        className="relative rounded-3xl bg-[#070e1c] border border-[#39ff88]/50 ring-1 ring-[#39ff88]/25 shadow-[0_24px_70px_rgba(57,255,136,0.2),0_16px_44px_rgba(4,9,20,0.6)] p-6 sm:p-8 flex flex-col gap-4 order-first md:order-2 md:-my-10 md:py-12"
        data-testid="plan-yearly"
      >
        <span className="self-end rounded-full bg-[#39ff88] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#06210f]">
          Best value · save {yearlySavingPercent()}%
        </span>
        <div>
          <p className="text-5xl sm:text-6xl leading-none font-bold text-white tracking-tight tabular-nums" data-testid="plan-yearly-monthly">
            {priceLabel(Math.round(PREMIUM_YEARLY_CENTS / 12))} <span className="text-sm font-semibold text-white/60">/ month</span>
          </p>
          <p className="mt-2 text-sm font-semibold text-white/70">
            Billed yearly at {PREMIUM_YEARLY_LABEL} <span className="text-white/60 line-through">{priceLabel(PREMIUM_MONTHLY_CENTS * 12)}</span>
          </p>
        </div>
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-white tracking-tight">
            <Crown className="w-5 h-5 text-amber-300" aria-hidden="true" /> Yearly
          </h2>
          <p className="mt-1 text-sm font-semibold text-white/70 leading-snug">One payment a year. Cancel any time.</p>
        </div>
        {action('yearly')}
        <Points items={yearlyPoints(PREMIUM_POINTS)} tick="bg-[#39ff88]/20 text-[#39ff88]" />
      </section>

      <section className="p-4 sm:p-6 flex flex-col gap-4 md:order-3" data-testid="plan-monthly">
        <p className="text-4xl font-bold text-white tracking-tight tabular-nums">
          {PREMIUM_MONTHLY_LABEL} <span className="text-sm font-semibold text-white/60">/ month</span>
        </p>
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-white tracking-tight">
            <Crown className="w-5 h-5 text-amber-300" aria-hidden="true" /> Monthly
          </h2>
          <p className="mt-1 text-sm font-medium text-white/60 leading-snug">Billed every month. Cancel any time.</p>
        </div>
        {action('monthly')}
        <Points items={PREMIUM_POINTS} tick="bg-white/10 text-white/70" />
      </section>
    </div>
  );
}
