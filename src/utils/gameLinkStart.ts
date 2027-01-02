// The link typed on Home, handed to Board Analysis through the tab's own storage and not through the address, so it is not in the
// history or in the statistics of the site (as in utils/gamesStart.ts).
import { readGameLink } from './gameLink.ts';

const KEY = 'ctg_analysis_start';

export function leaveGameLink(text: string): void {
  try {
    sessionStorage.setItem(KEY, text);
  } catch {
    // storage blocked: the page opens with an empty form
  }
}

/** Reads it once: opening the page again later does not open the game again. */
export function takeGameLink(): string {
  try {
    const text = sessionStorage.getItem(KEY) ?? '';
    sessionStorage.removeItem(KEY);
    return readGameLink(text) ? text : '';
  } catch {
    return '';
  }
}
