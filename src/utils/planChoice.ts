// The plan chosen in the cards of the Pricing page or of Home, kept for this tab only: the cards open with it again. And the wish of a
// guest who has pressed "Sign up and try 7 days free": once there is an account, the payment page of that plan opens by itself.
import type { PremiumPlan } from './premium.ts';

const PLAN_KEY = 'ctg_plan_v1';
const BUY_KEY = 'ctg_buy_v1';
/** Long enough to make an account; an older wish is forgotten. */
const BUY_MS = 30 * 60_000;

export interface Buying {
  plan: PremiumPlan;
  /** The free days the button promised; 0 when it promised none. */
  trialDays: number;
}

const isPlan = (value: unknown): value is PremiumPlan => value === 'monthly' || value === 'yearly';

export function parseBuying(raw: string | null, now: number): Buying | null {
  try {
    const { plan, trialDays, at } = JSON.parse(raw ?? 'null') as { plan?: unknown; trialDays?: unknown; at?: unknown };
    if (!isPlan(plan) || typeof trialDays !== 'number' || typeof at !== 'number' || now < at || now - at > BUY_MS) return null;
    return { plan, trialDays };
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null; // storage blocked, or on the server
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // storage blocked: the plan is chosen again after the sign-up
  }
}

/** Yearly until something else is chosen. */
export function loadPlan(): PremiumPlan {
  const saved = read(PLAN_KEY);
  return isPlan(saved) ? saved : 'yearly';
}

export const savePlan = (plan: PremiumPlan): void => write(PLAN_KEY, plan);

export function wantToBuy(buying: Buying, now: number = Date.now()): void {
  savePlan(buying.plan);
  write(BUY_KEY, JSON.stringify({ ...buying, at: now }));
}

/** What a guest wanted to buy before signing up, or null. */
export const wantsToBuy = (now: number = Date.now()): Buying | null => parseBuying(read(BUY_KEY), now);

export const forgetBuying = (): void => write(BUY_KEY, null);
