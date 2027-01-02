// A link to one game on Chess.com or Lichess, as people copy it from the address bar or with the share button (Board Analysis).
// Pure code, used by the page and by the server (server/gameLink.ts).
import { isUsername, type GameSite } from './ownGames.ts';

export interface GameLink {
  site: GameSite;
  /** Chess.com: a number or a UUID. Lichess: the eight letters of the game. */
  id: string;
  /** Chess.com keeps games played by the clock and games of some days a move apart. */
  daily?: boolean;
  /** The side the link looks from. */
  side?: 'white' | 'black';
  /** A player named in the link or in the text shared with it. */
  player?: string;
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const CHESSCOM_ID = new RegExp(`/(?:game|live|daily)/(\\d{5,20}|${UUID})(?=[/?#]|$)`, 'i');
const CHESSCOM_OLD_ID = /[#?&]g=(\d{5,20})\b/;
const LICHESS_GAME = /^\/(?:embed\/(?:game\/)?|game\/(?:export\/)?)?([A-Za-z0-9]{8})(?:[A-Za-z0-9]{4})?(?:\/(white|black))?\/?$/;
/** Pages of Lichess with names as long as the code of a game. */
const LICHESS_PAGES = new Set(['analysis', 'training', 'practice', 'timeline', 'features', 'forecast']);

/** The first address of one of the two sites in a text; null when there is none. */
function addressIn(text: string): URL | null {
  const found = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(?:chess\.com|lichess\.org)\/[^\s<>"]*/i.exec(text);
  if (!found) return null;
  try {
    return new URL(/^https?:/i.test(found[0]) ? found[0] : `https://${found[0]}`);
  } catch {
    return null;
  }
}

/** Whether a text is an address of Chess.com or Lichess (a PGN can have one among its headers, so it must not start as a PGN). */
export function looksLikeGameLink(text: string): boolean {
  const clean = text.trim();
  return clean.length < 500 && !clean.startsWith('[') && addressIn(clean) !== null;
}

/** The game a text links to; null when it is not a link to a game. */
export function readGameLink(text: string): GameLink | null {
  if (text.length > 500) return null;
  const url = addressIn(text);
  if (!url) return null;
  if (/(^|\.)lichess\.org$/i.test(url.hostname)) {
    const match = LICHESS_GAME.exec(url.pathname);
    if (!match || LICHESS_PAGES.has(match[1])) return null;
    return { site: 'lichess', id: match[1], ...(match[2] ? { side: match[2] as 'white' | 'black' } : {}) };
  }
  if (!/(^|\.)chess\.com$/i.test(url.hostname)) return null;
  const id = CHESSCOM_ID.exec(url.pathname)?.[1] ?? CHESSCOM_OLD_ID.exec(url.hash || url.search)?.[1];
  if (!id) return null;
  // The app shares "Check out this #chess game: Marko vs Ana - https://...".
  const named = url.searchParams.get('username') ?? /([\w-]{2,30}) vs\.? [\w-]{2,30}/.exec(text)?.[1];
  return { site: 'chesscom', id: id.toLowerCase(), daily: /\/daily\//i.test(url.pathname), ...(isUsername(named) ? { player: named } : {}) };
}
