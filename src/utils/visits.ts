// Tells our own visit counter (POST /api/hit, server/visits.ts) which page is shown. No cookies and no storage: the
// beacon carries the path, the time zone of the browser and, for the first page of a visit only, where it came from.

let sentEntry = false;
let lastPath: string | null = null;

export interface HitBody {
  path: string;
  zone: string;
  entry: boolean;
  ref?: string;
  utm?: string;
}

/** The beacon for a page; the first one of the visit is the entry and carries the referrer and utm_source. */
export function hitBody(path: string, entry: boolean, env: { referrer: string; search: string; zone: string }): HitBody {
  const body: HitBody = { path, zone: env.zone, entry };
  if (entry) {
    if (env.referrer) body.ref = env.referrer;
    const utm = new URLSearchParams(env.search).get('utm_source');
    if (utm) body.utm = utm;
  }
  return body;
}

export function reportVisit(path: string): void {
  if (typeof window === 'undefined' || path === lastPath) return;
  lastPath = path;
  try {
    const entry = !sentEntry;
    sentEntry = true;
    let zone = '';
    try {
      zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
    } catch {
      // no time zone: the server records "unknown"
    }
    const body = JSON.stringify(hitBody(path, entry, { referrer: document.referrer, search: window.location.search, zone }));
    if (navigator.sendBeacon) navigator.sendBeacon('/api/hit', new Blob([body], { type: 'text/plain' }));
    else void fetch('/api/hit', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } });
  } catch {
    // counting must never break the page
  }
}
