// The browser side of "Continue with Google". Supabase does the Google part: the button goes to
// <supabase>/auth/v1/authorize?provider=google, and Supabase sends the person back to
// /login?next=<path>#access_token=…&refresh_token=… (or #error=…&error_description=…).

/** On once Google is switched on in Supabase: set VITE_GOOGLE_SIGNIN=1 where the site is built (Render). */
export const GOOGLE_SIGNIN_ON = import.meta.env?.VITE_GOOGLE_SIGNIN === '1';

/** The address that starts the Google sign-in; it comes back to the login page of this site, then to `next`. `from`: see utils/arrival.ts. */
export function googleStartHref(supabaseUrl: string, origin: string, next: string, from = ''): string {
  const query = new URLSearchParams({ ...(next && next !== '/' ? { next } : {}), ...(from ? { from } : {}) }).toString();
  const back = `${origin}/login${query && `?${query}`}`;
  return `${supabaseUrl.replace(/\/+$/, '')}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(back)}`;
}

/** What Supabase put after the # on the way back: a refresh token to trade for a session, an error, or nothing. */
export function parseOAuthHash(hash: string): { refreshToken: string } | { error: string } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const refreshToken = params.get('refresh_token') ?? '';
  if (params.get('access_token') && /^[A-Za-z0-9_-]{6,512}$/.test(refreshToken)) return { refreshToken };
  const error = params.get('error');
  if (error) return { error: error === 'access_denied' ? 'Google sign-in was cancelled.' : 'Google sign-in did not work. Please try again, or use your email.' };
  return null;
}

/**
 * True inside the browser built into an app (Instagram, Facebook, TikTok…). Google refuses to sign in there
 * ("disallowed_useragent"), so the Google button is not shown; email and password work everywhere.
 */
export function isInAppBrowser(userAgent: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|TikTok|musical_ly|Bytedance|Line\/|Snapchat|Pinterest|Twitter|LinkedInApp|; wv\)/i.test(userAgent);
}
