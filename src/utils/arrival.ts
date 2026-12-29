// Where a new player came from: the site with the link (or its utm_source) and the first page opened here. Saved once, on a new
// account, so the owner sees which links bring players. Nothing is asked and nothing is shown; the Privacy page says it.
// It is kept in memory only: a visitor who has not accepted analytics gets nothing extra stored in the browser. With analytics
// accepted it is remembered (ctg_arrival_v1) until the account is made, also on a later visit.
import type { AuthSession } from '../auth/client';
import { appPathname } from '../i18n/paths.ts';
import { packArrival, unpackArrival, type Arrival } from './arrivalWord.ts';
import { readConsent } from './consent.ts';

export const ARRIVAL_KEY = 'ctg_arrival_v1';
/** An account older than this is not a new one: signing in to it saves nothing. */
const NEW_ACCOUNT_SECONDS = 60 * 60;

/** The hosts one site uses for its links, under one name. */
const SAME: Array<[RegExp, string]> = [
  [/(^|\.)instagram\.com$/, 'instagram.com'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook.com'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube.com'],
  [/(^|\.)(twitter\.com|x\.com|t\.co)$/, 'x.com'],
  [/(^|\.)google\.[a-z.]{2,6}$/, 'google.com'],
  [/^com\.google\.android\.googlequicksearchbox$/, 'google.com'],
  [/^com\.google\.android\.gm$/, 'gmail'],
];

export function arrivalOf(input: { referrer: string; search: string; path: string; host: string; userAgent: string }): Arrival {
  const page = /^\/[A-Za-z0-9/_-]{0,80}$/.test(input.path) ? input.path : '/';
  const utm = (new URLSearchParams(input.search).get('utm_source') ?? '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);
  if (utm) return { from: utm, page };
  let host = '';
  try {
    host = new URL(input.referrer).hostname.toLowerCase().replace(/^www\./, '').slice(0, 60);
  } catch {
    // no referrer
  }
  // Loaded again from a page of this site, or back from a sign-in: where the visit began is not known any more.
  if (host && (host === input.host.replace(/^www\./, '') || host === 'accounts.google.com' || host.endsWith('.supabase.co'))) return { from: 'unknown', page };
  if (host) return { from: SAME.find(([hosts]) => hosts.test(host))?.[1] ?? (/^[a-z0-9._-]+$/.test(host) ? host : 'unknown'), page };
  // The browser inside an app often sends no referrer, but its name says which app it is.
  if (/Instagram/i.test(input.userAgent)) return { from: 'instagram.com', page };
  if (/FBAN|FBAV|FB_IAB/i.test(input.userAgent)) return { from: 'facebook.com', page };
  if (/TikTok|musical_ly|Bytedance/i.test(input.userAgent)) return { from: 'tiktok.com', page };
  return { from: 'direct', page };
}

let current: Arrival | null = null;

function remembered(): Arrival | null {
  try {
    return unpackArrival(localStorage.getItem(ARRIVAL_KEY));
  } catch {
    return null;
  }
}

/** Call once when the site is opened, before anything changes the address. */
export function noteArrival(): void {
  // Back from Google or Lichess: the address carries where the visit began.
  const query = new URLSearchParams(window.location.search).get('from');
  const back = unpackArrival(query ?? new URLSearchParams(window.location.hash.replace(/^#/, '')).get('from'));
  const now = arrivalOf({
    referrer: document.referrer,
    search: window.location.search,
    path: appPathname(),
    host: window.location.hostname,
    userAgent: navigator.userAgent,
  });
  current = (appPathname() === '/login' ? back : null) ?? remembered() ?? now;
  keepIfAllowed();
  window.addEventListener('ctg:consent', keepIfAllowed);
}

function keepIfAllowed(): void {
  try {
    if (readConsent() !== 'granted') localStorage.removeItem(ARRIVAL_KEY);
    else if (current && current.from !== 'unknown') localStorage.setItem(ARRIVAL_KEY, packArrival(current));
  } catch {
    // storage blocked: it is known until the page is closed
  }
}

export const currentArrival = (): Arrival | null => current;

/** Seconds between the making of the account and this sign-in, both by the clock of Supabase. */
export function accountAge(accessToken: string, createdAt: unknown): number | null {
  try {
    const { iat } = JSON.parse(atob(accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { iat?: unknown };
    const made = typeof createdAt === 'string' ? Date.parse(createdAt) / 1000 : NaN;
    return typeof iat === 'number' && Number.isFinite(made) ? iat - made : null;
  } catch {
    return null;
  }
}

/** True when the account of this sign-in has just been made. */
export async function isNewAccount(session: AuthSession, config: { url: string; key: string }, doFetch: typeof fetch = (...args) => fetch(...args)): Promise<boolean> {
  try {
    const response = await doFetch(`${config.url.replace(/\/+$/, '')}/rest/v1/profiles?select=created_at&id=eq.${encodeURIComponent(session.userId)}`, {
      headers: { apikey: config.key, Authorization: `Bearer ${session.accessToken}` },
    });
    const rows = (response.ok ? await response.json() : null) as Array<{ created_at?: unknown }> | null;
    const age = accountAge(session.accessToken, Array.isArray(rows) ? rows[0]?.created_at : undefined);
    return age !== null && age <= NEW_ACCOUNT_SECONDS;
  } catch {
    return false;
  }
}

/** After a sign-in: saves the arrival when the account has just been made. Best effort, and never twice for an account. */
export async function saveArrival(
  session: AuthSession | null,
  by: 'email' | 'google' | 'lichess',
  config: { url: string; key: string },
  doFetch: typeof fetch = (...args) => fetch(...args),
  arrival: Arrival | null = current,
): Promise<boolean> {
  if (!session || !arrival) return false;
  if (!(await isNewAccount(session, config, doFetch))) return false;
  try {
    const saved = await doFetch(`${config.url.replace(/\/+$/, '')}/rest/v1/user_data?on_conflict=user_id,key`, {
      method: 'POST',
      headers: { apikey: config.key, Authorization: `Bearer ${session.accessToken}`, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify([{ user_id: session.userId, key: ARRIVAL_KEY, value: { ...arrival, by } }]),
      keepalive: true,
    });
    return saved.ok;
  } catch {
    return false;
  }
}
