// Where a guest (nobody signed in) is shown the green "Create account" button at the top of the page. A guest can use the
// training pages for as long as they like and may never notice that an account keeps their results on every device, so the
// pages where they spend their time carry the button, every training mode included, from the moment it opens (so nothing
// appears and pushes the page around once the first puzzle is solved). Home has its own welcome card, the pricing page
// already says it, and the legal pages are not a place to ask.

const PREFIXES = [
  '/play',
  '/daily',
  '/blindfold',
  '/woodpecker',
  '/streak',
  '/survival',
  '/sprint',
  '/opening-trainer',
  '/coordinates',
  '/editor',
  '/analysis',
  // the library: the theory lessons and the e-books
  '/endgames',
  '/openings',
  '/tactics',
  '/ebooks',
];

/** True for these pages and the pages under them (a lesson is /endgames/<name>). */
export function showsSignupPrompt(path: string): boolean {
  const clean = path.replace(/\/+$/, '') || '/';
  return PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

/** The sign-up tab of the login page, which comes back to this page afterwards. */
export function signUpHref(path: string): string {
  return `/login?tab=signup&next=${encodeURIComponent(afterSignIn(path))}`;
}

/**
 * Where someone goes once signed in from a page: back to that page, except the daily puzzle, which sends them to the
 * Dashboard (the daily puzzle is at its top, next to the rest of what an account gives).
 */
export function afterSignIn(path: string): string {
  const clean = path.replace(/\/+$/, '') || '/';
  return clean === '/daily' ? '/' : path;
}

/**
 * The name a new account is greeted with when the sign-up form asks only for the email and password: the part of the
 * address before the @, without digits and dots ("ana.petrovic92@…" → "Ana Petrovic"). It can be changed later in the
 * profile menu (Change name).
 */
export function nameFromEmail(email: string): string {
  const local = email.trim().split('@')[0] ?? '';
  const words = local
    .replace(/[0-9]+/g, ' ')
    .split(/[._\-+\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  const name = words.join(' ').slice(0, 32).trim();
  return name || 'Chess player';
}
