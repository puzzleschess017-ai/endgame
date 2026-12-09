// Counting for the owner's stats page: the page sends {e: kind, s: source}; this adds one to that day's count in
// Supabase (count_event, see supabase/schema.sql). Nothing about the visitor is stored. A visitor's address is
// used only in memory, to stop one browser from sending thousands of counts.

const EVENTS = new Set(['visit', 'open', 'solved', 'prompt', 'signup']);
const SOURCES = new Set(['instagram', 'tiktok', 'youtube', 'google', 'other', 'direct']);

export interface EventCounterOptions {
  url: string;
  key: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  /** Counts one address may send per minute. */
  perMinute?: number;
}

export type CountResult = 'counted' | 'ignored' | 'limited';

export function createEventCounter(options: EventCounterOptions) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => Date.now());
  const perMinute = options.perMinute ?? 30;
  const base = options.url.replace(/\/+$/, '');
  let windowStart = now();
  let seen = new Map<string, number>();

  return async function count(body: unknown, address: string): Promise<CountResult> {
    const data = (body ?? {}) as { e?: unknown; s?: unknown };
    if (typeof data.e !== 'string' || !EVENTS.has(data.e)) return 'ignored';
    const source = typeof data.s === 'string' && SOURCES.has(data.s) ? data.s : 'other';

    if (now() - windowStart >= 60_000) {
      windowStart = now();
      seen = new Map();
    }
    const used = (seen.get(address) ?? 0) + 1;
    seen.set(address, used);
    if (used > perMinute) return 'limited';

    try {
      await fetchImpl(`${base}/rest/v1/rpc/count_event`, {
        method: 'POST',
        headers: { apikey: options.key, Authorization: `Bearer ${options.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_event: data.e, p_source: source }),
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      // a lost count is not worth an error
    }
    return 'counted';
  };
}
