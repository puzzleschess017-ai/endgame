// GET /api/own-games?site=lichess|chesscom&user=<name>&max=<n>&since=<ms>: the player's recent games from Lichess or
// Chess.com, in one shape (src/utils/ownGames.ts), with `since` only those played after that moment,
// with `until` only those played up to it (a big search comes in parts, so that the first games are there at once). The server fetches
// them (one place to set a User-Agent and a time limit); the engine search happens in the browser. How many games a
// visitor may ask for is checked in server.ts.

import { ALL_GAMES_COUNTS } from '../src/utils/access.ts';
import { isUsername, parseChessComGames, parseLichessGames, type GameSite, type OwnGame } from '../src/utils/ownGames.ts';

export const MAX_GAMES = Math.max(...ALL_GAMES_COUNTS);
/** Chess.com gives the games month by month: at most this many months are read. */
const MAX_MONTHS = 12;
const TIMEOUT_MS = 20000;
/** Lichess sends this server about 5 games a second (100 games took 20 seconds), so every game asked for adds to the limit. */
const LICHESS_MS_PER_GAME = 400;
/** The earliest moment Lichess takes as `since`. */
const LICHESS_SINCE_MIN = 1356998400070;
const USER_AGENT = 'ChessTacticsGuide/1.0 (+https://www.chesstacticsguide.com/contact)';

type FetchLike = (url: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}>;

export type OwnGamesQuery = { ok: true; site: GameSite; user: string; max: number; since: number; until: number } | { ok: false; error: string };

export function parseOwnGamesQuery(query: { site?: unknown; user?: unknown; max?: unknown; since?: unknown; until?: unknown }): OwnGamesQuery {
  const site = query.site === 'lichess' || query.site === 'chesscom' ? query.site : null;
  if (!site) return { ok: false, error: 'Choose Lichess or Chess.com.' };
  const user = typeof query.user === 'string' ? query.user.trim() : '';
  if (!isUsername(user)) return { ok: false, error: 'That does not look like a username.' };
  const n = Number(query.max ?? 10);
  const max = Number.isInteger(n) && n >= 1 && n <= MAX_GAMES ? n : 10;
  const moment = (value: unknown) => {
    const ms = Number(value ?? 0);
    return Number.isSafeInteger(ms) && ms > 0 ? ms : 0;
  };
  return { ok: true, site, user, max, since: moment(query.since), until: moment(query.until) };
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

async function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export type OwnGamesResult = { ok: true; games: OwnGame[] } | { ok: false; status: number; error: string };

/**
 * The newest `max` games of a player, the newest first; with `since` (ms) only those played after it. Someone who comes
 * back has only a few new games, so asking for just those takes a moment and does not hold up the others who wait for Lichess.
 */
export async function fetchOwnGames(
  site: GameSite,
  user: string,
  max: number,
  fetchImpl: FetchLike,
  { since = 0, until = 0, turns = lichessTurns }: { since?: number; until?: number; turns?: ReturnType<typeof createTurns> } = {},
): Promise<OwnGamesResult> {
  const isNew = (g: OwnGame) => g.playedAt > since || since === 0;
  const inTime = (g: OwnGame) => g.playedAt <= until || until === 0;
  try {
    if (site === 'lichess') {
      const from = since >= LICHESS_SINCE_MIN ? `&since=${since + 1}` : '';
      const to = until >= LICHESS_SINCE_MIN ? `&until=${until}` : '';
      const url = `https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${max}${from}${to}&moves=true&tags=false&clocks=false&evals=false&opening=false&perfType=bullet,blitz,rapid,classical,correspondence`;
      const answer = await turns.take(() =>
        withTimeout(async (signal) => {
          const res = await fetchImpl(url, { headers: { Accept: 'application/x-ndjson', 'User-Agent': USER_AGENT }, signal });
          return { ok: res.ok, status: res.status, text: res.ok ? await res.text() : '' };
        }, TIMEOUT_MS + max * LICHESS_MS_PER_GAME),
      );
      if (!answer) return { ok: false, status: 503, error: BUSY };
      if (answer.status === 429) turns.beQuiet();
      if (answer.status === 404) return { ok: false, status: 404, error: 'No Lichess player with that name.' };
      if (!answer.ok) return { ok: false, status: 502, error: 'Lichess did not answer. Try again in a minute.' };
      return { ok: true, games: parseLichessGames(answer.text, user).filter((g) => isNew(g) && inTime(g)).slice(0, max) };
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
      const found = parseChessComGames(await res.json(), user, until > 0 ? Infinity : max - games.length);
      games.push(...found.filter((g) => isNew(g) && inTime(g)));
      // A month with a game that is not new: the months before it hold only older ones.
      if (games.length >= max || !found.every(isNew)) break;
    }
    return { ok: true, games: games.slice(0, max) };
  } catch {
    return { ok: false, status: 504, error: 'The games could not be loaded in time. Try again.' };
  }
}
