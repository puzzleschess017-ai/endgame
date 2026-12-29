// How far people get towards Premium, for the owner of the site: which offers an account has seen, from which one it came to the Pricing
// page, and whether it went on to the payment page. Each of these is noted once, on the account itself (a row of user_data),
// so counting the rows says how many people did it. Nothing is stored in the browser and a guest is not counted; the Privacy page says it.
// Best effort: when it can not be saved, nothing happens. The page calls noteOffer (utils/noteOffer.ts).
import type { AuthSession } from '../auth/client';

export type OfferStep = 'seen' | 'pricing' | 'checkout';

/** "ctg_offer_seen_home", "ctg_offer_pricing_home", "ctg_offer_checkout_yearly". */
export const offerKey = (step: OfferStep, where: string): string => `ctg_offer_${step}_${where}`;

/** The offer that led to the Pricing page (/pricing?from=home); "menu" for the menu and every other way. */
export function cameFrom(search: string): string {
  const from = new URLSearchParams(search).get('from') ?? '';
  return /^[a-z0-9-]{1,20}$/.test(from) ? from : 'menu';
}

export async function saveOffer(
  session: AuthSession,
  key: string,
  config: { url: string; key: string },
  doFetch: typeof fetch = (...args) => fetch(...args),
): Promise<boolean> {
  try {
    const response = await doFetch(`${config.url.replace(/\/+$/, '')}/rest/v1/user_data?on_conflict=user_id,key`, {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
        // The first time stays.
        Prefer: 'resolution=ignore-duplicates,return=minimal',
      },
      body: JSON.stringify([{ user_id: session.userId, key, value: { at: new Date().toISOString() } }]),
      // The page may already be on its way to the next one.
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}
