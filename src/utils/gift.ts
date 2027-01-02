// Premium as a gift by a link (server/gifts.ts): what the server says about it, to the page /gift/<code>.

/**
 * open: it can be taken. on: this account has it, until then. used: this account had its gift. premium: has Premium anyway. over and full:
 * too late. unknown: not a gift of ours.
 */
export type GiftAnswer = { state: 'open'; days: number } | { state: 'on'; until: string } | { state: 'used' | 'premium' | 'over' | 'full' | 'unknown' };

const PLAIN = ['used', 'premium', 'over', 'full', 'unknown'] as const;

/** The answer of the server, or null when it is not one. */
export function parseGift(body: unknown): GiftAnswer | null {
  const raw = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  if (raw.state === 'open' && typeof raw.days === 'number') return { state: 'open', days: raw.days };
  if (raw.state === 'on' && typeof raw.until === 'string' && !Number.isNaN(Date.parse(raw.until))) return { state: 'on', until: raw.until };
  const plain = PLAIN.find((state) => state === raw.state);
  return plain ? { state: plain } : null;
}

/** The code in the address /gift/<code>; empty when there is none. */
export function giftCode(path: string): string {
  return /^\/gift\/([A-Za-z0-9-]{1,60})$/.exec(path.replace(/\/+$/, ''))?.[1] ?? '';
}
