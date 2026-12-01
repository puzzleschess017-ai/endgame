// Our own visit counter: no cookies, no Google, nothing that identifies a person. The page sends one small beacon per
// page it shows (path, where the visit came from, the time zone of the browser); the server adds them up per day and
// writes only the totals to Supabase (table site_visits, see supabase/schema.sql). No IP address and no user agent is kept.

export interface Hit {
  path: string;
  /** Where the visit came from: instagram, youtube, google, direct... or the host of another site. */
  source: string;
  /** Time zone of the browser, e.g. Europe/Budapest: roughly where the visitor is. */
  zone: string;
  /** The first page of a visit (the page someone arrived on), not a click inside the site. */
  entry: boolean;
}

export interface VisitRow {
  day: string;
  path: string;
  source: string;
  zone: string;
  views: number;
  entries: number;
}

const KNOWN_SOURCES: [RegExp, string][] = [
  [/(^|\.)instagram\.com$|^l\.instagram\.com$/, 'instagram'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)facebook\.com$|^fb\.me$|^l\.facebook\.com$/, 'facebook'],
  [/(^|\.)(twitter|x)\.com$|^t\.co$/, 'x'],
  [/(^|\.)reddit\.com$/, 'reddit'],
  [/(^|\.)google\.[a-z.]+$/, 'google'],
  [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
  [/(^|\.)lichess\.org$/, 'lichess'],
  [/(^|\.)chess\.com$/, 'chess.com'],
];

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch/i;

export function isBot(userAgent: string | undefined): boolean {
  return !userAgent || BOT.test(userAgent);
}

/** "instagram", "google", "direct", or the bare host of another site. `utm` (utm_source=...) wins over the referrer. */
export function sourceOf(referrer: unknown, utm: unknown, ownHost: string): string {
  if (typeof utm === 'string' && /^[a-z0-9._-]{1,30}$/i.test(utm)) {
    const u = utm.toLowerCase();
    return u === 'ig' ? 'instagram' : u === 'yt' ? 'youtube' : u;
  }
  if (typeof referrer !== 'string' || !referrer) return 'direct';
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return 'direct';
  }
  if (!host || host === ownHost.replace(/^www\./, '')) return 'direct';
  for (const [re, name] of KNOWN_SOURCES) if (re.test(host)) return name;
  return /^[a-z0-9.-]{1,60}$/.test(host) ? host : 'other';
}

export function zoneOf(value: unknown): string {
  return typeof value === 'string' && /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(value) && value.length <= 40 ? value : 'unknown';
}

/** A path of the site, without query or hash; anything odd is "/other". */
export function pathOf(value: unknown): string {
  if (typeof value !== 'string') return '/other';
  const path = value.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return /^\/[a-z0-9/_-]{0,80}$/.test(path) ? path : '/other';
}

/** The beacon of the page, checked: undefined when it is not one. */
export function parseHit(raw: unknown, ownHost: string): Hit | undefined {
  let data: unknown = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  if (!data || typeof data !== 'object') return undefined;
  const d = data as Record<string, unknown>;
  return {
    path: pathOf(d.path),
    source: d.entry === true ? sourceOf(d.ref, d.utm, ownHost) : 'internal',
    zone: zoneOf(d.zone),
    entry: d.entry === true,
  };
}

/** Adds the hits up in memory and hands over the totals every `intervalMs` (and on flush()). */
export function createVisitCounter(options: {
  write: (rows: VisitRow[]) => Promise<void>;
  intervalMs?: number;
  now?: () => Date;
  maxKeys?: number;
}) {
  const now = options.now ?? (() => new Date());
  const maxKeys = options.maxKeys ?? 5000;
  let pending = new Map<string, VisitRow>();

  function add(hit: Hit): void {
    const day = now().toISOString().slice(0, 10);
    const key = [day, hit.path, hit.source, hit.zone].join('\u0000');
    let row = pending.get(key);
    if (!row) {
      if (pending.size >= maxKeys) return; // a flood of made-up values: drop it rather than fill the memory
      row = { day, path: hit.path, source: hit.source, zone: hit.zone, views: 0, entries: 0 };
      pending.set(key, row);
    }
    row.views += 1;
    if (hit.entry) row.entries += 1;
  }

  async function flush(): Promise<void> {
    if (pending.size === 0) return;
    const rows = [...pending.values()];
    pending = new Map();
    try {
      await options.write(rows);
    } catch (err) {
      console.error('[visits] could not save the visit totals:', err instanceof Error ? err.message : err);
    }
  }

  const timer = setInterval(() => void flush(), options.intervalMs ?? 60_000);
  timer.unref?.();
  return { add, flush, stop: () => clearInterval(timer), pendingRows: () => [...pending.values()] };
}

/** Writes totals with the Supabase function add_site_visits (needs the service role key). */
export function supabaseVisitWriter(options: { url: string; serviceKey: string; fetchImpl?: typeof fetch }) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = { apikey: options.serviceKey, 'Content-Type': 'application/json' };
  if (options.serviceKey.startsWith('eyJ')) headers.Authorization = `Bearer ${options.serviceKey}`;
  return async (rows: VisitRow[]) => {
    const res = await fetchImpl(`${options.url.replace(/\/+$/, '')}/rest/v1/rpc/add_site_visits`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ rows }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Supabase answered ${res.status}`);
  };
}
