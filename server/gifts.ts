// Premium as a gift, by a link (/gift/<code>) that is sent to people by hand: they make an account, press one button and have Premium
// for some days, without a card. It ends by itself.
//
//   1. a gift is a line in GIFTS: how many people, until when, for how many days. The code itself is not written here, the code of the
//      site is public: only its SHA-256 (in small letters) is. A new one: put its fingerprint in a new line
//   2. who took it is kept with the account in Supabase (`ctg_gift` in its app_metadata), which only the server can write: no table is
//      needed. One account takes one gift, ever
//   3. twice an hour the server looks whose days are over and puts that account back to Free, unless it pays for Premium by now
// Needs SUPABASE_SERVICE_ROLE_KEY (the same one the payment webhook uses). Without it every link says that it does not work.
import crypto from 'node:crypto';
import type { Tier } from '../src/utils/access.ts';
import type { GiftAnswer } from '../src/utils/gift.ts';

export interface Gift {
  /** Kept with the account. Never used twice. */
  id: string;
  /** SHA-256 of the code in small letters. */
  hash: string;
  /** For so many people. */
  most: number;
  /** It can be taken until this moment (ISO). */
  until: string;
  /** Premium lasts so many days. */
  days: number;
}

export const GIFTS: readonly Gift[] = [
  // For people who write on Instagram: until the end of January 2027, Budapest time.
  { id: 'instagram-2027-01', hash: '8e58b0b7a40d9dfc9ceef75452a76d7481e89252560222c06aa2bd9c66234302', most: 50, until: '2027-01-31T23:00:00Z', days: 30 },
];

export const GIFT_KEY = 'ctg_gift';
const DAY = 86_400_000;
const TIMEOUT_MS = 10_000;
/** How long the count of those who took a gift is good enough for the page that only shows it. */
const COUNT_MS = 60_000;
const USER_ID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** What is kept with the account. */
interface Kept {
  id: string;
  /** Premium until then, ms. */
  until: number;
  /** The days are over and the account was looked at. */
  ended?: true;
}

export const fingerprint = (code: string): string => crypto.createHash('sha256').update(code.trim().toLowerCase()).digest('hex');

export function findGift(code: unknown, gifts: readonly Gift[] = GIFTS): Gift | null {
  if (typeof code !== 'string' || code.length > 60) return null;
  const hash = fingerprint(code);
  return gifts.find((gift) => gift.hash === hash) ?? null;
}

const record = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {});

function keptIn(metadata: Record<string, unknown>): Kept | null {
  const kept = record(metadata[GIFT_KEY]);
  if (typeof kept.id !== 'string' || typeof kept.until !== 'number') return null;
  return { id: kept.id, until: kept.until, ...(kept.ended === true ? { ended: true as const } : {}) };
}

/** Pays for Premium: there is a subscription, and its end has not turned Premium off (server/payments.ts). */
const pays = (metadata: Record<string, unknown>): boolean => Boolean(metadata.dodo_subscription_id) && metadata.dodo_subscription_id !== metadata.dodo_subscription_ended;

export interface GiftParts {
  supabaseUrl: string;
  serviceKey: string;
  /** Changes the plan of an account. */
  setTier: (userId: string, tier: 'free' | 'premium') => Promise<void>;
  gifts?: readonly Gift[];
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export function createGifts({ supabaseUrl, serviceKey, setTier, gifts = GIFTS, fetchImpl = fetch, now = Date.now }: GiftParts) {
  const base = supabaseUrl.replace(/\/+$/, '');
  // A legacy service role key is a JWT and is also sent as the bearer token; a new "sb_secret_..." key only goes in apikey.
  const headers: Record<string, string> = { apikey: serviceKey, 'Content-Type': 'application/json', ...(serviceKey.startsWith('eyJ') ? { Authorization: `Bearer ${serviceKey}` } : {}) };

  async function ask(path: string, init: { method?: string; body?: unknown } = {}): Promise<Record<string, unknown>> {
    const method = init.method ?? 'GET';
    const res = await fetchImpl(`${base}/auth/v1/admin/users${path}`, {
      method,
      headers,
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Supabase answered ${res.status} for ${method} users${path.startsWith('/') ? '/:id' : ''}`);
    return record(await res.json().catch(() => null));
  }

  const metadataOf = async (userId: string) => record((await ask(`/${userId}`)).app_metadata);
  /** Supabase changes only the keys it is given: the subscription and the emails stay as they are. */
  const write = (userId: string, kept: Kept) => ask(`/${userId}`, { method: 'PUT', body: { app_metadata: { [GIFT_KEY]: kept } } });

  /** Everybody who took a gift. */
  async function takers(): Promise<Array<{ userId: string; kept: Kept; metadata: Record<string, unknown> }>> {
    const list: Array<{ userId: string; kept: Kept; metadata: Record<string, unknown> }> = [];
    for (let page = 1; page <= 200; page++) {
      const { users } = (await ask(`?page=${page}&per_page=200`)) as { users?: Record<string, unknown>[] };
      for (const user of users ?? []) {
        const metadata = record(user.app_metadata);
        const kept = keptIn(metadata);
        if (kept && typeof user.id === 'string' && USER_ID.test(user.id)) list.push({ userId: user.id, kept, metadata });
      }
      // Supabase may give fewer on a page than asked for, but never fewer than 50 while there are more.
      if ((users ?? []).length < 50) break;
    }
    return list;
  }

  const countOf = async (gift: Gift) => (await takers()).filter(({ kept }) => kept.id === gift.id).length;
  const counts = new Map<string, { at: number; taken: number }>();
  async function roughCount(gift: Gift): Promise<number> {
    const known = counts.get(gift.id);
    if (known && now() - known.at < COUNT_MS) return known.taken;
    const taken = await countOf(gift);
    counts.set(gift.id, { at: now(), taken });
    return taken;
  }

  /** What this account has of its gift, or null. */
  const own = (kept: Kept | null): GiftAnswer | null => {
    if (!kept) return null;
    return kept.until > now() && !kept.ended ? { state: 'on', until: new Date(kept.until).toISOString() } : { state: 'used' };
  };

  // One after the other, or two people take the last place at the same moment.
  let line: Promise<unknown> = Promise.resolve();
  const inLine = <T,>(job: () => Promise<T>): Promise<T> => {
    const turn = line.then(job, job);
    line = turn.catch(() => undefined);
    return turn;
  };

  async function take(gift: Gift, userId: string, tier: Tier): Promise<GiftAnswer> {
    const metadata = await metadataOf(userId);
    const kept = keptIn(metadata);
    const mine = own(kept);
    if (mine?.state === 'on') {
      // Taken, but the plan was not changed then (Supabase did not answer): now.
      if (tier !== 'premium') await setTier(userId, 'premium');
      return mine;
    }
    if (mine) return mine;
    // Nothing is taken from the fifty by somebody who has Premium already.
    if (tier === 'premium' || pays(metadata)) return { state: 'premium' };
    if (now() >= Date.parse(gift.until)) return { state: 'over' };
    const taken = await countOf(gift);
    if (taken >= gift.most) return { state: 'full' };
    const until = now() + gift.days * DAY;
    // First the end, then Premium: should the second fail, nobody has Premium without an end.
    await write(userId, { id: gift.id, until });
    counts.set(gift.id, { at: now(), taken: taken + 1 });
    await setTier(userId, 'premium');
    return { state: 'on', until: new Date(until).toISOString() };
  }

  return {
    /** What the page of the link says before anything is pressed. */
    async look(code: unknown, visitor: { userId?: string; tier: Tier }): Promise<GiftAnswer> {
      const gift = findGift(code, gifts);
      if (!gift) return { state: 'unknown' };
      if (visitor.userId && USER_ID.test(visitor.userId)) {
        const mine = own(keptIn(await metadataOf(visitor.userId)));
        // Taken, but without Premium yet: the button is there once more, and gives it.
        if (mine && !(mine.state === 'on' && visitor.tier !== 'premium')) return mine;
        if (mine) return { state: 'open', days: gift.days };
        if (visitor.tier === 'premium') return { state: 'premium' };
      }
      if (now() >= Date.parse(gift.until)) return { state: 'over' };
      if ((await roughCount(gift)) >= gift.most) return { state: 'full' };
      return { state: 'open', days: gift.days };
    },

    async take(code: unknown, visitor: { userId: string; tier: Tier }): Promise<GiftAnswer> {
      const gift = findGift(code, gifts);
      if (!gift || !USER_ID.test(visitor.userId)) return { state: 'unknown' };
      return inLine(() => take(gift, visitor.userId, visitor.tier));
    },

    /** Puts the accounts whose days are over back to Free. Gives their ids. */
    async expire(): Promise<string[]> {
      return inLine(async () => {
        const back: string[] = [];
        for (const { userId, kept, metadata } of await takers()) {
          if (kept.ended || kept.until > now()) continue;
          try {
            if (!pays(metadata)) {
              await setTier(userId, 'free');
              back.push(userId);
            }
            await write(userId, { ...kept, ended: true });
          } catch (err) {
            // The next round tries again.
            console.error('[gift] could not end one:', err instanceof Error ? err.message : err);
          }
        }
        return back;
      });
    },
  };
}
