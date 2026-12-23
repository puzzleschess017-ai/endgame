// The username typed on Home, handed to From Your Games, which starts the search with it. It goes through the tab's own
// storage and not through the address, so it is not in the history or in the statistics of the site.
import { isUsername, type GameSite } from './ownGames.ts';

const KEY = 'ctg_games_start';

export interface GamesStart {
  site: GameSite;
  user: string;
}

export function leaveGamesStart(start: GamesStart): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(start));
  } catch {
    // storage blocked: the page opens with an empty form
  }
}

export function parseGamesStart(raw: string | null): GamesStart | null {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<GamesStart> | null;
    return v && (v.site === 'lichess' || v.site === 'chesscom') && isUsername(v.user) ? { site: v.site, user: v.user } : null;
  } catch {
    return null;
  }
}

/** Reads it once: opening the page again later does not search again. */
export function takeGamesStart(): GamesStart | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return parseGamesStart(raw);
  } catch {
    return null;
  }
}
