// Tells the browser which files a page needs before it has asked for them. The app loads every page with
// import() (src/main.tsx), so without help the browser first downloads and runs the main bundle, only then learns
// which page file it needs, and only after that which shared files that page needs: a chain of three requests, with
// a blank dark screen all the time. The server knows the path that was asked for, so it writes the files of that
// page into the HTML (modulepreload: fetched together with the main bundle), and lists the files of
// the other pages, which src/main.tsx fetches once the page has loaded, so the next tab is already in the cache. The names of the files
// come from the Vite manifest of the build (dist/.vite/manifest.json).

import fs from 'node:fs';
import path from 'node:path';

export interface ManifestEntry {
  file: string;
  imports?: string[];
  isEntry?: boolean;
  assets?: string[];
}
export type Manifest = Record<string, ManifestEntry>;

/** The source file of the page each path loads: the same table as PAGES in src/main.tsx (a test compares the two). */
export const ROUTE_SOURCES: Record<string, string> = {
  '/play': 'src/pages/PlayPage.tsx',
  '/woodpecker': 'src/App.tsx',
  '/coordinates': 'src/pages/CoordinatesPage.tsx',
  '/daily': 'src/pages/DailyPage.tsx',
  '/mate-in-2': 'src/pages/MateInTwoPage.tsx',
  '/streak': 'src/pages/StreakPage.tsx',
  '/review': 'src/pages/ReviewPage.tsx',
  '/games': 'src/pages/OwnGamesPage.tsx',
  '/survival': 'src/pages/SurvivalPage.tsx',
  '/sprint': 'src/pages/SprintPage.tsx',
  '/opening-trainer': 'src/pages/OpeningTrainerPage.tsx',
  '/blindfold': 'src/pages/BlindfoldPage.tsx',
  '/statistics': 'src/pages/StatisticsPage.tsx',
  '/badges': 'src/pages/BadgesPage.tsx',
  '/levels': 'src/pages/LevelsPage.tsx',
  '/editor': 'src/pages/EditorPage.tsx',
  '/analysis': 'src/pages/AnalysisPage.tsx',
  '/tablebase': 'src/pages/AnalysisPage.tsx',
  '/login': 'src/pages/LoginPage.tsx',
  '/endgames': 'src/pages/theory/EndgameTheoryPage.tsx',
  '/openings': 'src/pages/theory/OpeningTheoryPage.tsx',
  '/tactics': 'src/pages/theory/TacticsTheoryPage.tsx',
  '/guides': 'src/pages/theory/GuidesPage.tsx',
  '/world-champions': 'src/pages/LegendsPage.tsx',
  '/pricing': 'src/pages/PricingPage.tsx',
  '/about': 'src/pages/legal/AboutPage.tsx',
  '/privacy': 'src/pages/legal/PrivacyPage.tsx',
  '/terms': 'src/pages/legal/TermsPage.tsx',
  '/refunds': 'src/pages/legal/RefundPage.tsx',
  '/contact': 'src/pages/legal/ContactPage.tsx',
};

/** A lesson (/endgames/<name>) is shown by the page of its index. */
const LESSON_BASES = ['/endgames', '/openings', '/tactics', '/guides', '/world-champions'];

/** The manifest of the build, or undefined when there is none (the dev server, an old build). */
export function readManifest(distDir: string): Manifest | undefined {
  try {
    return JSON.parse(fs.readFileSync(path.join(distDir, '.vite', 'manifest.json'), 'utf8')) as Manifest;
  } catch {
    return undefined;
  }
}

/** The source file of the page at this path, or undefined for Home (it is in the main bundle) and unknown paths. */
export function routeSource(pathname: string): string | undefined {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (ROUTE_SOURCES[clean]) return ROUTE_SOURCES[clean];
  const base = LESSON_BASES.find((b) => clean.startsWith(`${b}/`));
  return base ? ROUTE_SOURCES[base] : undefined;
}

/** The files of a page: its own file and every shared file it imports, except the main bundle the browser has already. */
export function chunkFiles(manifest: Manifest, source: string): string[] {
  const files = new Set<string>();
  const seen = new Set<string>();
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    const entry = manifest[key];
    if (!entry || entry.isEntry) return;
    files.add(entry.file);
    for (const child of entry.imports ?? []) visit(child);
  };
  visit(source);
  return [...files];
}

const SAFE_FILE = /^[A-Za-z0-9_./-]+\.js$/;

/** Pages made of the lesson texts (the same list is in src/i18n/dom.ts). */
const CONTENT_PAGES = /^\/(?:endgames|openings|tactics|guides|world-champions|opening-trainer)(?:\/|$)/;

/** Big pages few people open from another page: loaded when they are opened, not ahead of time. */
const NOT_AHEAD = new Set(['src/pages/LegendsPage.tsx']);

/**
 * The tags for the head of the page at this path: its own files, the texts of its language and the font are preloaded;
 * the files of the other pages are listed for src/main.tsx, which fetches them after the page has loaded.
 */
export function preloadTags(manifest: Manifest | undefined, pathname: string, lang = 'en'): string {
  if (!manifest) return '';
  const own = routeSource(pathname);
  const ownFiles = own ? chunkFiles(manifest, own) : [];
  if (lang !== 'en') {
    ownFiles.push(...chunkFiles(manifest, `src/i18n/lang/${lang}.json?core`));
    if (CONTENT_PAGES.test(pathname)) ownFiles.push(...chunkFiles(manifest, `src/i18n/lang/${lang}.json?more`));
  }
  const taken = new Set(ownFiles);
  const otherFiles: string[] = [];
  for (const source of new Set(Object.values(ROUTE_SOURCES))) {
    if (source === own || NOT_AHEAD.has(source)) continue;
    for (const file of chunkFiles(manifest, source)) {
      if (!taken.has(file)) {
        taken.add(file);
        otherFiles.push(file);
      }
    }
  }
  const font = Object.values(manifest).flatMap((entry) => entry.assets ?? []).find((file) => /inter-latin-wght-normal[^/]*\.woff2$/.test(file));
  const others = otherFiles.filter((file) => SAFE_FILE.test(file));
  return [
    font && /^[A-Za-z0-9_./-]+$/.test(font) ? `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${font}" />` : '',
    ...ownFiles.filter((file) => SAFE_FILE.test(file)).map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
    others.length ? `<meta name="ctg-prefetch" content="${others.join(' ')}" />` : '',
  ].filter(Boolean).join('\n    ');
}
