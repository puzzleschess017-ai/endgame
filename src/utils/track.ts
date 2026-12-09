// Counting for the owner's stats page (/admin): how many people come (and from where), open a training mode, solve a
// puzzle, see the "create account" box and sign up. Only a number per day, kind and source goes to the server: no
// cookie, nothing kept in the browser, no id. Each kind is counted once per page load.

export type TrackEvent = 'visit' | 'open' | 'solved' | 'prompt' | 'signup';
export type TrackSource = 'instagram' | 'tiktok' | 'youtube' | 'google' | 'other' | 'direct';

/** The training modes: opening one counts as "open". */
const TRAINING_PREFIXES = ['/woodpecker', '/streak', '/survival', '/coordinates', '/blindfold', '/daily'];

export function isTrainingPath(path: string): boolean {
  const clean = path.replace(/\/+$/, '') || '/';
  return TRAINING_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

function fromName(name: string): TrackSource | null {
  const n = name.toLowerCase();
  if (/^(ig|insta)/.test(n) || n.includes('instagram')) return 'instagram';
  if (n.includes('tiktok') || n === 'tt') return 'tiktok';
  if (n.includes('youtube') || n.includes('youtu.be') || n === 'yt') return 'youtube';
  if (/(^|\.)google\./.test(n) || n === 'google') return 'google';
  return null;
}

/**
 * Where the visitor came from: the link's utm_source first (the Instagram bio link carries one), then the app the
 * page is open in (Instagram and TikTok open links in their own browser and often send no referrer), then the page
 * that linked here.
 */
export function sourceOf(search: string, referrer: string, userAgent: string, ownHost: string): TrackSource {
  const utm = new URLSearchParams(search).get('utm_source');
  if (utm) return fromName(utm) ?? 'other';
  if (/\bInstagram\b/.test(userAgent)) return 'instagram';
  if (/musical_ly|BytedanceWebview|TikTok/i.test(userAgent)) return 'tiktok';
  if (!referrer) return 'direct';
  let host: string;
  try {
    host = new URL(referrer).hostname.replace(/^www\./, '');
  } catch {
    return 'other';
  }
  if (host === ownHost.replace(/^www\./, '')) return 'direct';
  return fromName(host) ?? 'other';
}

/** Set on the owner's devices when they open /admin: their own visits are not counted. */
export const NO_COUNT_KEY = 'ctg_no_count_v1';

export function setCountingOff(off: boolean): void {
  try {
    if (off) localStorage.setItem(NO_COUNT_KEY, '1');
    else localStorage.removeItem(NO_COUNT_KEY);
  } catch {
    // storage blocked: nothing to remember
  }
}

export function isCountingOff(): boolean {
  try {
    return localStorage.getItem(NO_COUNT_KEY) === '1';
  } catch {
    return false;
  }
}

const sent = new Set<TrackEvent>();
let source: TrackSource | null = null;

function enabled(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (navigator.webdriver) return false; // test robots
  if (isCountingOff()) return false; // the owner
  return !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
}

export function track(event: TrackEvent): void {
  if (sent.has(event) || !enabled()) return;
  sent.add(event);
  try {
    source ??= sourceOf(window.location.search, document.referrer, navigator.userAgent, window.location.hostname);
    const body = JSON.stringify({ e: event, s: source });
    const queued = typeof navigator.sendBeacon === 'function' && navigator.sendBeacon('/api/e', new Blob([body], { type: 'application/json' }));
    if (!queued) void fetch('/api/e', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch {
    // counting never gets in the way
  }
}
