// Facts about the site that the legal pages show. Edit them here.

/** Where visitors can write to. While it is empty the Contact page says the address is coming. */
export const CONTACT_EMAIL = 'igor@chesstacticsguide.com';

/** Shown on the Privacy page; change it whenever the text changes. */
export const PRIVACY_UPDATED = '25 November 2026';

/** Shown on the Terms and Refund pages; change it whenever their text changes. */
export const TERMS_UPDATED = '23 December 2026';
export const REFUND_UPDATED = '17 December 2026';

/** How many days after the first payment the buyer may ask for the money back (the Terms and Refund pages say it). Renewals are not refunded. */
export const REFUND_DAYS = 7;

/** The site's own accounts elsewhere: linked in the footer and named in the structured data (Organization sameAs). */
export const SOCIAL_LINKS = [
  { href: 'https://www.instagram.com/chesstacticsguide', label: 'Instagram' },
  { href: 'https://www.youtube.com/@ChessTacticsGuide', label: 'YouTube' },
] as const;

export const LEGAL_LINKS = [
  { href: '/about', label: 'About' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/refunds', label: 'Refunds' },
  { href: '/contact', label: 'Contact' },
] as const;

/**
 * The welcome window: a first-time visitor is asked to create an account, sign in or play as a guest, over a blurred page.
 * It is switched off, so everybody lands on the page they opened (as a guest until they sign in). Set to true to bring it back.
 */
export const WELCOME_WINDOW = false;

/** Paths of the pages every visitor may read without the welcome window being in the way. */
export const INFO_PATHS: readonly string[] = LEGAL_LINKS.map((link) => link.href);

/** The endgame, opening and tactics lessons are public pages too: a visitor from a search engine reads them straight away. */
export function isInfoPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return (
    INFO_PATHS.includes(path) ||
    path === '/endgames' ||
    path.startsWith('/endgames/') ||
    path === '/openings' ||
    path.startsWith('/openings/') ||
    path === '/tactics' ||
    path.startsWith('/tactics/')
  );
}

/**
 * Pages that only a signed-in account may use. None at the moment: Woodpecker and Blindfold give a guest one trial
 * (utils/guestTrial.ts) and ask for a free account after it.
 */
export const MEMBERS_ONLY_PATHS: readonly string[] = [];

export function isMembersOnlyPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return MEMBERS_ONLY_PATHS.includes(path);
}
