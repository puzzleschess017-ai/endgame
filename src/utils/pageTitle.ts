// The browser tab title of a page. On the page the browser loaded, the server already wrote that page's own
// title and description into the HTML (server/seo.ts), and those are what search engines index, so the app keeps
// them. After the app has moved to another page by itself (src/main.tsx), the head still belongs to the first page,
// so there the app sets the title.

import { splitLangPath } from '../i18n/paths.ts';

// The page's path without its language (/ru/woodpecker and /woodpecker are the same page).
const norm = (path: string) => splitLangPath(path.replace(/\/+$/, '') || '/').path;

/** The path the server rendered: the one the browser loaded. */
const LOADED_PATH = typeof window === 'undefined' ? null : norm(window.location.pathname);

/** True on the page whose head the server wrote: renderPage always adds the robots tag. */
function onServerPage(): boolean {
  if (typeof document === 'undefined' || LOADED_PATH === null) return false;
  return document.querySelector('meta[name="robots"]') !== null && norm(window.location.pathname) === LOADED_PATH;
}

export function setPageTitle(title: string): void {
  if (typeof document === 'undefined' || onServerPage()) return;
  document.title = title;
}
