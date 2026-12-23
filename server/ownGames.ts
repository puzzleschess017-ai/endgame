// GET /api/own-games?site=lichess|chesscom&user=<name>&max=<n>: the player's recent games from Lichess or Chess.com,
// in one shape (src/utils/ownGames.ts). The server fetches them (one place to set a User-Agent and a time limit);
// the engine search happens in the browser. How many games a visitor may ask for is checked in server.ts.

import { ALL_GAMES_COUNTS } from '../src/utils/access.ts';
import { isUsername, parseChessComGames, parseLichessGames, type GameSite, type OwnGame } from '../src/utils/ownGames.ts';

export const MAX_GAMES = Math.max(...ALL_GAMES_COUNTS);
/** Chess.com gives the games month by month: at most this many months are read. */
const MAX_MONTHS = 12;
const TIMEOUT_MS = 20000;
const USER_AGENT = 'ChessTacticsGuide/1.0 (+https://www.chesstacticsguide.com/contact)';

type FetchLike = (url: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}>;

export type OwnGamesQuery = { ok: true; site: GameSite; user: string; max: number } | { ok: false; error: string };

export function parseOwnGamesQuery(query: { site?: unknown; user?: unknown; max?: unknown }): OwnGamesQuery {
  const site = query.site === 'lichess' || query.site === 'chesscom' ? query.site : null;
  if (!site) return { ok: false, error: 'Choose Lichess or Chess.com.' };
  const user = typeof query.user === 'string' ? query.user.trim() : '';
  if (!isUsername(user)) return { ok: false, error: 'That does not look like a username.' };
  const n = Number(query.max ?? 10);
  const max = Number.isInteger(n) && n >= 1 && n <= MAX_GAMES ? n : 10;
  return { ok: true, site, user, max };
}

/**
 * Lichess asks for one request at a time, and for a full minute of silence after it answered 429. So the searches take
 * turns, a new one is refused while too many wait, and nothing is asked during that minute.
 */
export function createTurns(options: { maxWaiting?: number; now?: () => number } = {}) {
  const { maxWaiting = 5, now = () => Date.now() } = options;
  let last: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  let quietUntil = 0;
  return {
    /** Null when it is not possible to ask now. */
    async take<T>(ask: () => Promise<T>): Promise<T | null> {
      if (now() < quietUntil || waiting >= maxWaiting) return null;
      waiting += 1;
      const mine = last.then(() => (now() < quietUntil ? null : ask()));
      last = mine.catch(() => {});
      try {
        return await mine;
      } finally {
        waiting -= 1;
      }
    },
    beQuiet(ms = 60_000): void {
      quietUntil = now() + ms;
    },
  };
}

const lichessTurns = createTurns();
const BUSY = 'Many players are searching right now. Try again in a minute.';

async function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export type OwnGamesResult = { ok: true; games: OwnGame[] } | { ok: false; status: number; error: string };

export async function fetchOwnGames(site: GameSite, user: string, max: number, fetchImpl: FetchLike, turns = lichessTurns): Promise<OwnGamesResult> {
  try {
    if (site === 'lichess') {
      const url = `https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${max}&moves=true&tags=false&clocks=false&evals=false&opening=false&perfType=bullet,blitz,rapid,classical,correspondence`;
      const answer = await turns.take(() =>
        withTimeout(async (signal) => {
          const res = await fetchImpl(url, { headers: { Accept: 'application/x-ndjson', 'User-Agent': USER_AGENT }, signal });
          return { ok: res.ok, status: res.status, text: res.ok ? await res.text() : '' };
        }),
      );
      if (!answer) return { ok: false, status: 503, error: BUSY };
      if (answer.status === 429) turns.beQuiet();
      if (answer.status === 404) return { ok: false, status: 404, error: 'No Lichess player with that name.' };
      if (!answer.ok) return { ok: false, status: 502, error: 'Lichess did not answer. Try again in a minute.' };
      return { ok: true, games: parseLichessGames(answer.text, user).slice(0, max) };
    }
    const headers = { Accept: 'application/json', 'User-Agent': USER_AGENT };
    const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games`;
    const list = await withTimeout((signal) => fetchImpl(`${base}/archives`, { headers, signal }));
    if (list.status === 404) return { ok: false, status: 404, error: 'No Chess.com player with that name.' };
    if (!list.ok) return { ok: false, status: 502, error: 'Chess.com did not answer. Try again in a minute.' };
    const archives = ((await list.json()) as { archives?: unknown }).archives;
    const months = Array.isArray(archives) ? archives.filter((a): a is string => typeof a === 'string' && a.startsWith('https://api.chess.com/')) : [];
    const games: OwnGame[] = [];
    // The newest months first, until there are enough games.
    for (const month of months.slice(-MAX_MONTHS).reverse()) {
      const res = await withTimeout((signal) => fetchImpl(month, { headers, signal }));
      if (!res.ok) break;
      games.push(...parseChessComGames(await res.json(), user, max - games.length));
      if (games.length >= max) break;
    }
    return { ok: true, games: games.slice(0, max) };
  } catch {
    return { ok: false, status: 504, error: 'The games could not be loaded in time. Try again.' };
  }
}
