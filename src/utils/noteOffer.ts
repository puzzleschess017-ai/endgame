import { auth, supabaseConfig } from '../auth';
import { offerKey, saveOffer, type OfferStep } from './offerCount';

/** What was noted since the page was loaded, so that it is not sent again and again. */
const noted = new Set<string>();

/** Notes that the signed-in person, one without Premium, got this far (see offerCount.ts). */
export function noteOffer(step: OfferStep, where: string): void {
  const { session, tier, status } = auth.getState();
  if (!session || status !== 'ready' || tier !== 'free') return;
  const key = offerKey(step, where);
  const once = `${session.userId} ${key}`;
  if (noted.has(once)) return;
  noted.add(once);
  void saveOffer(session, key, supabaseConfig);
}
