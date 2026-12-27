// Signing out from the menu: a full-screen CTG loader covers the page first, so the page does not show itself as a
// guest's (results gone, the welcome page) for a moment before Home opens.
import { signOutAndSync } from '../sync';
import { closeRuns } from './runOwner';

export const SIGNING_OUT_EVENT = 'ctg:signing-out';

/** Covers the page, saves and signs out, then opens Home. */
export async function signOutToHome(): Promise<void> {
  // The Woodpecker page writes its set as it is now (App.tsx); after that no page writes a run any more.
  window.dispatchEvent(new Event(SIGNING_OUT_EVENT));
  closeRuns();
  // Let the cover paint before the page changes under it.
  await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  await signOutAndSync();
  window.location.assign('/');
}
