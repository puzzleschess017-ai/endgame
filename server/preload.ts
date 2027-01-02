// Tells the browser which files a page needs before it has asked for them. The app loads every page with
// import() (src/main.tsx), so without help the browser first downloads and runs the main bundle, only then learns
// which page file it needs, and only after that which shared files that page needs: a chain of three requests, with
// a blank dark screen all the time. The server knows the path that was asked for, so it writes the files of that
// page into the HTML (modulepreload: fetched together with the main bundle), and lists the files of
// every other page, so src/utils/pageFiles.ts can have a page ready before it is opened. The names of the files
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

/**
 * The source file of the page each path loads: the same table as PAGES in src/main.tsx (a test compares the two). The pages
 * people open most stand first: in that order they are fetched in the background.
 */
export const ROUTE_SOURCES: Record<string, string> = {
  '/woodpecker': 'src/App.tsx',
  '/games': 'src/pages/OwnGamesPage.tsx',
  '/mate-in-2': 'src/pages/MateInTwoPage.tsx',
  '/daily': 'src/pages/DailyPage.tsx',
  '/streak': 'src/pages/StreakPage.tsx',
  '/sprint': 'src/pages/SprintPage.tsx',
  '/puzzles': 'src/pages/HubPage.tsx',
  '/rated-puzzles': 'src/pages/RatedPuzzlesPage.tsx',
  '/spot-the-blunder': 'src/pages/SpotBlunderPage.tsx',
  '/chess-eval': 'src/pages/ChessEvalPage.tsx',
  '/pawn-memory': 'src/pages/PawnMemoryPage.tsx',
  '/memory-cards': 'src/pages/MemoryCardsPage.tsx',
  '/chess-clock': 'src/pages/ChessClockPage.tsx',
  '/knights-tour': 'src/pages/KnightsTourPage.tsx',
  '/eight-queens': 'src/pages/QueensPage.tsx',
  '/blindfold': 'src/pages/HubPage.tsx',
  '/blindfold/tactics': 'src/pages/BlindfoldPage.tsx',
  '/login': 'src/pages/LoginPage.tsx',
  '/pricing': 'src/pages/PricingPage.tsx',
  '/survival': 'src/pages/SurvivalPage.tsx',
  '/coordinates': 'src/pages/CoordinatesPage.tsx',
  '/blindfold/drills': 'src/pages/BlindfoldPage.tsx',
  '/blindfold/guide': 'src/pages/BlindfoldGuidePage.tsx',
  '/blindfold/play': 'src/pages/PlayPage.tsx',
  '/daily/archive': 'src/pages/DailyArchivePage.tsx',
  '/tools': 'src/pages/HubPage.tsx',
  '/endgame-trainer': 'src/pages/EndgameTrainerPage.tsx',
  '/review': 'src/pages/ReviewPage.tsx',
  '/opening-trainer': 'src/pages/OpeningTrainerPage.tsx',
  '/analysis': 'src/pages/AnalysisPage.tsx',
  '/tablebase': 'src/pages/AnalysisPage.tsx',
  '/editor': 'src/pages/EditorPage.tsx',
  '/statistics': 'src/pages/StatisticsPage.tsx',
  '/badges': 'src/pages/BadgesPage.tsx',
  '/levels': 'src/pages/LevelsPage.tsx',
  '/endgames': 'src/pages/theory/EndgameTheoryPage.tsx',
  '/openings': 'src/pages/theory/OpeningTheoryPage.tsx',
  '/tactics': 'src/pages/theory/TacticsTheoryPage.tsx',
  '/guides': 'src/pages/theory/GuidesPage.tsx',
  '/world-champions': 'src/pages/LegendsPage.tsx',
  '/about': 'src/pages/legal/AboutPage.tsx',
  '/privacy': 'src/pages/legal/PrivacyPage.tsx',
  '/terms': 'src/pages/legal/TermsPage.tsx',
  '/refunds': 'src/pages/legal/RefundPage.tsx',
  '/contact': 'src/pages/legal/ContactPage.tsx',
  '/gift': 'src/pages/GiftPage.tsx',
  '/unsubscribe': 'src/pages/UnsubscribePage.tsx',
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
  if (clean.startsWith('/gift/')) return ROUTE_SOURCES['/gift'];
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

/** Big pages few people open from another page, and the legal ones: fetched only when somebody points at a link to them. */
const NOT_AHEAD = /^\/(?:world-champions|play|about|privacy|terms|refunds|contact|unsubscribe|gift)$/;

/** The files the main bundle brings along by itself (index.html lists them): every page has them already. */
function entryFiles(manifest: Manifest): Set<string> {
  const entry = Object.values(manifest).find((e) => e.isEntry);
  return new Set((entry?.imports ?? []).flatMap((key) => chunkFiles(manifest, key)));
}

/**
 * What every page is made of, for src/utils/pageFiles.ts: the names of the files, then each path with the numbers of its
 * files ("assets/a.js assets/b.js|/streak 0 1"). "!" before a path: not in the background.
 */
export function pageList(manifest: Manifest): string {
  const base = entryFiles(manifest);
  const files: string[] = [];
  const pages: string[] = [];
  for (const [route, source] of Object.entries(ROUTE_SOURCES)) {
    const own = chunkFiles(manifest, source).filter((file) => SAFE_FILE.test(file) && !base.has(file));
    if (own.length === 0 || route === '/tablebase') continue;
    for (const file of own) if (!files.includes(file)) files.push(file);
    pages.push(`${NOT_AHEAD.test(route) ? '!' : ''}${route} ${own.map((file) => files.indexOf(file)).join(' ')}`);
  }
  return pages.length ? [files.join(' '), ...pages].join('|') : '';
}

/**
 * The tags for the head of the page at this path: its own files, the texts of its language and the font are preloaded;
 * the files of all pages are listed.
 */
export function preloadTags(manifest: Manifest | undefined, pathname: string, lang = 'en'): string {
  if (!manifest) return '';
  const own = routeSource(pathname);
  const ownFiles = own ? chunkFiles(manifest, own) : [];
  if (lang !== 'en') {
    ownFiles.push(...chunkFiles(manifest, `src/i18n/lang/${lang}.json?core`));
    if (CONTENT_PAGES.test(pathname)) ownFiles.push(...chunkFiles(manifest, `src/i18n/lang/${lang}.json?more`));
  }
  const base = entryFiles(manifest);
  const font = Object.values(manifest).flatMap((entry) => entry.assets ?? []).find((file) => /inter-latin-wght-normal[^/]*\.woff2$/.test(file));
  const list = pageList(manifest);
  return [
    font && /^[A-Za-z0-9_./-]+$/.test(font) ? `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${font}" />` : '',
    ...[...new Set(ownFiles)].filter((file) => SAFE_FILE.test(file) && !base.has(file)).map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
    list ? `<meta name="ctg-pages" content="${list}" />` : '',
  ].filter(Boolean).join('\n    ');
}
