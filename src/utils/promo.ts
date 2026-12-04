// A short promotion shown to guests at the top of every page (see src/components/PromoBanner.tsx).
// Premium for the winners is given by hand in Supabase, so the banner only points people to sign up.
// To stop it early (all spots taken), set `active` to false; it also ends by itself after `endsAt`.

export const PROMO = {
  active: true,
  id: 'premium-first5-2026-12',
  /** The banner is not shown from this moment on (ISO time). */
  endsAt: '2026-12-11T23:59:59+01:00',
  text: 'Giveaway: the first 5 new accounts get Premium free for 1 month.',
  cta: 'Create free account',
} as const;

export const PROMO_DISMISS_KEY = `ctg_promo_dismissed_${PROMO.id}`;

/** True while the promotion runs: switched on and not past its end. */
export function promoRunning(now: Date = new Date(), promo: { active: boolean; endsAt: string } = PROMO): boolean {
  if (!promo.active) return false;
  const end = Date.parse(promo.endsAt);
  return Number.isFinite(end) && now.getTime() <= end;
}

export function promoDismissed(): boolean {
  try {
    return localStorage.getItem(PROMO_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissPromo(): void {
  try {
    localStorage.setItem(PROMO_DISMISS_KEY, '1');
  } catch {
    // storage unavailable: the banner hides for this visit only
  }
}
