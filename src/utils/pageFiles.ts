// Has the files of a page ready before it is opened. The server writes into the head which files every page is made of
// (server/preload.ts). They are fetched when somebody points at a link to the page (or touches it, or reaches it with the
// keyboard), which is some tenths of a second before the click; and quietly in the background, one file at a time and only on
// a good connection. All of them at once, as it was before, took the connection away from the page a visitor was opening.
import { splitLangPath } from '../i18n/paths.ts';
import { LESSON_BASES, normalizePath } from './navigation.ts';

export interface PageEntry {
  path: string;
  files: string[];
  /** False for a big page few people open from another one: fetched only when somebody is about to open it. */
  ahead: boolean;
}

const SAFE_FILE = /^[A-Za-z0-9_./-]+\.js$/;

/** Reads "assets/a.js assets/b.js|/streak 0 1|!/world-champions 1". */
export function parsePageFiles(content: string | null | undefined): PageEntry[] {
  const [names = '', ...pages] = (content ?? '').split('|');
  const files = names.split(' ');
  return pages.flatMap((page) => {
    const [name, ...numbers] = page.split(' ');
    const path = name.replace(/^!/, '');
    if (!path.startsWith('/')) return [];
    return [{ path, ahead: !name.startsWith('!'), files: numbers.map((n) => files[Number(n)]).filter((file) => file !== undefined && SAFE_FILE.test(file)) }];
  });
}

/** The page that shows an address (with or without a language in front): a lesson is shown by the page of its index. */
export function pageEntry(entries: PageEntry[], pathname: string): PageEntry | undefined {
  const path = normalizePath(splitLangPath(pathname).path);
  const base = LESSON_BASES.find((b) => path.startsWith(`${b}/`));
  return entries.find((entry) => entry.path === path) ?? (base ? entries.find((entry) => entry.path === base) : undefined);
}

export interface Connection {
  saveData?: boolean;
  effectiveType?: string;
  /** Megabits per second, as the browser guesses it. */
  downlink?: number;
}

/** True when nothing should be fetched that was not asked for. */
export function sparing(connection: Connection | undefined): boolean {
  if (!connection) return false;
  return connection.saveData === true || /2g|3g/.test(connection.effectiveType ?? '') || (connection.downlink !== undefined && connection.downlink < 1.5);
}

/** How long the pointer rests on a link before its page is fetched: moving across the menu fetches nothing. */
const REST_MS = 50;
/** The background waits this long after the page has loaded, and after every link somebody pointed at. */
const QUIET_MS = 5000;

export function startPageFiles(): void {
  const entries = parsePageFiles(document.querySelector<HTMLMetaElement>('meta[name="ctg-pages"]')?.content);
  if (entries.length === 0) return;
  // The files of this page are here already.
  const asked = new Set(Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"]'), (link) => new URL(link.href).pathname.slice(1)));
  const add = (file: string, rel: 'modulepreload' | 'prefetch', done?: () => void) => {
    asked.add(file);
    const link = document.createElement('link');
    link.rel = rel;
    link.crossOrigin = '';
    link.href = `/${file}`;
    if (done) link.onload = link.onerror = done;
    document.head.append(link);
  };

  let quietFrom = Infinity;
  const linkOf = (event: Event) => {
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
    return anchor instanceof HTMLAnchorElement && anchor.origin === window.location.origin ? anchor : null;
  };
  // Only fetched, not run: running a page is left for the click, so the menu stays quick under the pointer.
  const fetchFor = (anchor: HTMLAnchorElement) => {
    if (quietFrom !== Infinity) quietFrom = Date.now() + QUIET_MS;
    for (const file of pageEntry(entries, anchor.pathname)?.files ?? []) if (!asked.has(file)) add(file, 'modulepreload');
  };
  let resting = 0;
  document.addEventListener('pointerover', (event) => {
    window.clearTimeout(resting);
    const anchor = event.pointerType === 'mouse' ? linkOf(event) : null;
    if (anchor) resting = window.setTimeout(() => fetchFor(anchor), REST_MS);
  });
  for (const type of ['touchstart', 'focusin'] as const) {
    document.addEventListener(
      type,
      (event) => {
        const anchor = linkOf(event);
        if (anchor) fetchFor(anchor);
      },
      { passive: true },
    );
  }

  const connection = () => (navigator as Navigator & { connection?: Connection }).connection;
  const waiting = entries.filter((entry) => entry.ahead).flatMap((entry) => entry.files);
  const idle = (run: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(run) : window.setTimeout(run, 200));
  const next = () => {
    if (sparing(connection())) return;
    const wait = quietFrom - Date.now();
    if (wait > 0 || document.hidden) {
      window.setTimeout(next, Math.max(wait, 1000));
      return;
    }
    const file = waiting.find((f) => !asked.has(f));
    if (file) add(file, 'prefetch', () => idle(next));
  };
  const begin = () => {
    quietFrom = Date.now() + QUIET_MS;
    window.setTimeout(next, QUIET_MS);
  };
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true });
}
