// Where a visit began (utils/arrival.ts) as one word. Apart, because the server reads it too.
export interface Arrival {
  /** "instagram.com", the utm_source of the link, "direct" (typed, a bookmark, an app that does not say), or "unknown". */
  from: string;
  /** The first page, without the language and what follows it: "/woodpecker". */
  page: string;
}

const SHAPE = /^([a-z0-9._-]{1,60})~(\/[A-Za-z0-9/_-]{0,80})$/;

/** As one word for an address ("instagram.com~/woodpecker"), to come through a sign-in on another site and back. */
export const packArrival = (arrival: Arrival): string => `${arrival.from}~${arrival.page}`;

export function unpackArrival(text: string | null): Arrival | null {
  const match = SHAPE.exec(text ?? '');
  return match ? { from: match[1], page: match[2] } : null;
}
