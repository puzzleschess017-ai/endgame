// GET /api/game-link?link=<address>&user=<name>: the PGN of one game from its link on Lichess or Chess.com (Board Analysis).
//
// Lichess gives a game by its code. Chess.com does not: its public API has only the months of a player, so one of the two
// players must be named, and the game is looked for in his months. Nothing but the public API is asked.
import { readGameLink, type GameLink } from '../src/utils/gameLink.ts';
import { isUsername } from '../src/utils/ownGames.ts';
import { createTurns } from './ownGames.ts';

const USER_AGENT = 'ChessTacticsGuide/1.0 (+https://www.chesstacticsguide.com/contact)';
const TIMEOUT_MS = 15000;
/** A daily game can only be looked for month by month: at most this many are read. */
const MAX_MONTHS = 48;
/** How many months before and after the one its number leads to a live game is looked for. */
const MONTHS_AROUND = 9;
/** A daily game can end this many months after it began. */
const MONTHS_AFTER = 6;

type FetchLike = (url: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}>;

export type GameLinkQuery = { ok: true; link: GameLink; user: string } | { ok: false; error: string };
export type GameLinkResult = { ok: true; pgn: string; white: string; black: string } | { ok: false; status: number; error: string };

export function parseGameLinkQuery(query: { link?: unknown; user?: unknown }): GameLinkQuery {
  const link = typeof query.link === 'string' ? readGameLink(query.link) : null;
  if (!link) return { ok: false, error: 'That is not a link to a game on Chess.com or Lichess.' };
  const user = typeof query.user === 'string' ? query.user.trim() : '';
  if (link.site === 'chesscom' && !isUsername(user)) return { ok: false, error: 'Type the username of one of the two players.' };
  return { ok: true, link, user };
}

const BUSY: GameLinkResult = { ok: false, status: 503, error: 'Many players are searching right now. Try again in a minute.' };
const NOT_STANDARD: GameLinkResult = { ok: false, status: 422, error: 'Only games of standard chess can be opened here.' };
const NOT_HIS: GameLinkResult = { ok: false, status: 404, error: 'This game was not found among the games of that player. Check the username: it must be one of the two players.' };
const header = (pgn: string, name: string): string => new RegExp(`^\\[${name} "([^"]*)"\\]`, 'm').exec(pgn)?.[1] ?? '';

interface MonthGame {
  url?: string;
  uuid?: string;
  pgn?: string;
  rules?: string;
  white?: { username?: string };
  black?: { username?: string };
}

/** When a game with this UUID was made (version 1 has the time in it, in 100 ns from October 1582); null for other kinds. */
export function timeOfUuid(id: string): number | null {
  const parts = id.split('-');
  if (parts.length !== 5 || parts[2][0] !== '1') return null;
  const ticks = BigInt(`0x${parts[2].slice(1)}${parts[1]}${parts[0]}`);
  return Number(ticks / 10000n) - 12219292800000;
}

const isGame = (g: MonthGame, id: string): boolean =>
  (g.url ?? '').split('/').pop()?.toLowerCase() === id || g.uuid?.toLowerCase() === id || header(g.pgn ?? '', 'Link').split('/').pop()?.toLowerCase() === id;

/** The game in the months of a player (oldest first), reading as few of them as it can; null when it is not there. */
export async function findInMonths(months: string[], link: GameLink, read: (month: string) => Promise<MonthGame[]>): Promise<MonthGame | null> {
  const has = async (list: string[]): Promise<MonthGame | null> => {
    for (const month of list) {
      const game = (await read(month)).find((g) => isGame(g, link.id));
      if (game) return game;
    }
    return null;
  };
  const made = timeOfUuid(link.id);
  if (made !== null) {
    const from = new Date(made).toISOString().slice(0, 7).replace('-', '/');
    return has(months.filter((m) => m.slice(-7) >= from).slice(0, MONTHS_AFTER));
  }
  if (link.daily || !/^\d+$/.test(link.id)) return has(months.slice(-MAX_MONTHS).reverse());
  // The numbers of live games grow, so half of the months fall away with every one that is read. Most links are to a game just
  // played: the newest month comes first.
  const wanted = Number(link.id);
  const seen = new Set<number>();
  /** The game when it is in that month, else the way to it: older (-1), newer (1), about here (0), or null from a month without live games. */
  const look = async (i: number): Promise<{ game?: MonthGame; way: number | null }> => {
    seen.add(i);
    const games = await read(months[i]);
    const numbers = games.map((g) => Number(/\/live\/(\d+)$/.exec(g.url ?? '')?.[1])).filter((n) => n > 0);
    return { game: games.find((g) => isGame(g, link.id)), way: numbers.length === 0 ? null : wanted < Math.min(...numbers) ? -1 : wanted > Math.max(...numbers) ? 1 : 0 };
  };
  let low = 0;
  let high = months.length - 1;
  let at = high;
  while (low <= high) {
    // A month of daily games only says nothing of the way: the one before it is asked.
    let from = at;
    let found = await look(from);
    while (!found.game && found.way === null && from > low) found = await look(--from);
    if (found.game) return found.game;
    if (found.way === 0) {
      at = from;
      break;
    }
    if (found.way === -1) high = from - 1;
    else low = at + 1;
    if (low <= high) at = (low + high) >> 1;
  }
  // Since 2025 Chess.com gives its numbers from two rows at once, one some five months behind the other, so a number leads only to
  // about the right month: the ones around it are read too, the nearest first.
  for (let away = 1; away <= MONTHS_AROUND; away++) {
    for (const i of [at - away, at + away]) {
      if (i < 0 || i >= months.length || seen.has(i)) continue;
      const { game } = await look(i);
      if (game) return game;
    }
  }
  return null;
}

/** Both sites ask for one request at a time. */
const lichessTurns = createTurns();
const chesscomTurns = createTurns();

class SiteError extends Error {
  status: number;
  // Written out: plain node, which runs the real server, does not know the short form (`readonly status` in the brackets).
  constructor(status: number) {
    super(`The site answered ${status}`);
    this.status = status;
  }
}

export async function fetchLinkedGame(
  link: GameLink,
  user: string,
  fetchImpl: FetchLike,
  turns: ReturnType<typeof createTurns> = link.site === 'lichess' ? lichessTurns : chesscomTurns,
): Promise<GameLinkResult> {
  const site = link.site === 'lichess' ? 'Lichess' : 'Chess.com';
  const ask = async <T>(url: string, accept: string, take: (res: Awaited<ReturnType<FetchLike>>) => Promise<T>): Promise<T> => {
    const res = await fetchImpl(url, { headers: { Accept: accept, 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new SiteError(res.status);
    return take(res);
  };
  try {
    const result = await turns.take(async (): Promise<GameLinkResult> => {
      if (link.site === 'lichess') {
        const pgn = await ask(`https://lichess.org/game/export/${link.id}?clocks=false&evals=false&literate=false`, 'application/x-chess-pgn', (res) => res.text());
        const variant = header(pgn, 'Variant');
        if (variant && variant !== 'Standard' && variant !== 'From Position') return NOT_STANDARD;
        return { ok: true, pgn, white: header(pgn, 'White'), black: header(pgn, 'Black') };
      }
      const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games`;
      const list = await ask(`${base}/archives`, 'application/json', (res) => res.json());
      const archives = (list as { archives?: unknown }).archives;
      const months = Array.isArray(archives) ? archives.filter((a): a is string => typeof a === 'string' && a.startsWith('https://api.chess.com/')) : [];
      const game = await findInMonths(months, link, async (month) => {
        const games = (await ask(month, 'application/json', (res) => res.json())) as { games?: unknown };
        return Array.isArray(games.games) ? (games.games as MonthGame[]) : [];
      });
      if (!game?.pgn) return NOT_HIS;
      if (game.rules && game.rules !== 'chess') return NOT_STANDARD;
      return { ok: true, pgn: game.pgn, white: game.white?.username ?? '', black: game.black?.username ?? '' };
    });
    return result ?? BUSY;
  } catch (error) {
    if (error instanceof SiteError) {
      if (error.status === 429) {
        turns.beQuiet();
        return BUSY;
      }
      if (error.status === 404) return { ok: false, status: 404, error: link.site === 'lichess' ? 'There is no such game on Lichess.' : 'No Chess.com player with that name.' };
      return { ok: false, status: 502, error: `${site} did not answer. Try again in a minute.` };
    }
    return { ok: false, status: 504, error: 'The game could not be loaded in time. Try again.' };
  }
}
