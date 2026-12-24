// Links to the sign-up tab, where someone lands after signing in, and the first name of a new account.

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
