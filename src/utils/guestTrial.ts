import { afterSignIn } from './signup.ts';
// A visitor without an account may try Woodpecker and Blindfold once: one Woodpecker set of 5 puzzles (both of its
// cycles, so the second one shows how much faster they got) and one Blindfold round of GUEST_BLINDFOLD_ROUND puzzles. After that a free account opens them. What was
// tried is remembered in this browser only; the results themselves are ordinary results and go to the account
// when the visitor signs up (see sync/engine.ts).
export const GUEST_TRIAL_STORAGE_KEY = 'ctg_guest_trial_v1';

/** How many puzzles a guest's Blindfold round has (an account plays ROUND_SIZE). */
export const GUEST_BLINDFOLD_ROUND = 5;

export type TrialMode = 'woodpecker' | 'blindfold';

export function parseTrialStore(raw: string | null): Partial<Record<TrialMode, true>> {
  try {
    const data = raw ? JSON.parse(raw) : null;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const out: Partial<Record<TrialMode, true>> = {};
    if (data.woodpecker === true) out.woodpecker = true;
    if (data.blindfold === true) out.blindfold = true;
    return out;
  } catch {
    return {};
  }
}

export function trialUsed(mode: TrialMode): boolean {
  try {
    return parseTrialStore(localStorage.getItem(GUEST_TRIAL_STORAGE_KEY))[mode] === true;
  } catch {
    return false;
  }
}

export function markTrialUsed(mode: TrialMode): void {
  try {
    const store = parseTrialStore(localStorage.getItem(GUEST_TRIAL_STORAGE_KEY));
    store[mode] = true;
    localStorage.setItem(GUEST_TRIAL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // storage blocked: the trial can be played again, which does no harm
  }
}

/** Link to create an account and come back to `path`. */
export function signUpLink(path: string): string {
  return `/login?tab=signup&next=${encodeURIComponent(afterSignIn(path))}`;
}
