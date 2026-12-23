import { Component, lazy, startTransition, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { startFitText } from './utils/fitText';
import type { ComponentType, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import HomePage from './pages/HomePage.tsx';
import { membersOnly } from './components/MembersOnly.tsx';
import './index.css';
import './sync';  // keeps the results of a signed-in visitor on the account
import { initConsent } from './utils/consent';
import { startDomTranslation } from './i18n/dom';
import SigningOutCover from './components/SigningOutCover.tsx';
import { internalTarget, isChunkError, LESSON_BASES, normalizePath } from './utils/navigation.ts';
import { appPathname } from './i18n/paths.ts';
import { currentLang } from './i18n/index.ts';

// One page per path. Home is the landing page, so it is in the main bundle; every other page is loaded when it is opened, so the boards, chess rules and
// the like are not downloaded by someone who only looks at the dashboard.
// Every page is open to everybody. Woodpecker and Blindfold give a guest one trial (utils/guestTrial.ts), then ask for a free account.
// Loaded after the page: the badge messages are never needed for the first paint.
const BadgeToaster = lazy(() => import('./components/BadgeToaster.tsx'));

const PAGES: Record<string, ComponentType> = {
  '/play': lazy(() => import('./pages/PlayPage.tsx')),
  '/woodpecker': lazy(() => import('./App.tsx')),
  '/coordinates': lazy(() => import('./pages/CoordinatesPage.tsx')),
  '/daily': lazy(() => import('./pages/DailyPage.tsx')),
  '/daily/archive': lazy(() => import('./pages/DailyArchivePage.tsx')),
  '/mate-in-2': lazy(() => import('./pages/MateInTwoPage.tsx')),
  '/streak': lazy(() => import('./pages/StreakPage.tsx')),
  '/review': lazy(() => import('./pages/ReviewPage.tsx')),
  '/games': membersOnly('Puzzles from your games', lazy(() => import('./pages/OwnGamesPage.tsx'))),
  '/survival': lazy(() => import('./pages/SurvivalPage.tsx')),
  '/sprint': lazy(() => import('./pages/SprintPage.tsx')),
  '/opening-trainer': lazy(() => import('./pages/OpeningTrainerPage.tsx')),
  '/blindfold': lazy(() => import('./pages/BlindfoldPage.tsx')),
  '/blindfold/play': lazy(() => import('./pages/PlayPage.tsx').then((m) => ({ default: () => <m.default blindfold /> }))),
  '/blindfold/daily': lazy(() => import('./pages/BlindfoldDailyPage.tsx')),
  '/blindfold/guide': lazy(() => import('./pages/BlindfoldGuidePage.tsx')),
  '/statistics': lazy(() => import('./pages/StatisticsPage.tsx')),
  '/badges': lazy(() => import('./pages/BadgesPage.tsx')),
  '/levels': lazy(() => import('./pages/LevelsPage.tsx')),
  '/editor': lazy(() => import('./pages/EditorPage.tsx')),
  '/analysis': lazy(() => import('./pages/AnalysisPage.tsx')),
  // The old address of the page (the server also redirects it; this keeps an old link working in the dev server).
  '/tablebase': lazy(() => import('./pages/AnalysisPage.tsx')),
  '/login': lazy(() => import('./pages/LoginPage.tsx')),
  '/endgames': lazy(() => import('./pages/theory/EndgameTheoryPage.tsx')),
  '/openings': lazy(() => import('./pages/theory/OpeningTheoryPage.tsx')),
  '/tactics': lazy(() => import('./pages/theory/TacticsTheoryPage.tsx')),
  '/guides': lazy(() => import('./pages/theory/GuidesPage.tsx')),
  '/world-champions': lazy(() => import('./pages/LegendsPage.tsx')),
  '/pricing': lazy(() => import('./pages/PricingPage.tsx')),
  '/about': lazy(() => import('./pages/legal/AboutPage.tsx')),
  '/privacy': lazy(() => import('./pages/legal/PrivacyPage.tsx')),
  '/terms': lazy(() => import('./pages/legal/TermsPage.tsx')),
  '/refunds': lazy(() => import('./pages/legal/RefundPage.tsx')),
  '/contact': lazy(() => import('./pages/legal/ContactPage.tsx')),
};

initConsent();  // Google Analytics is loaded only for a visitor who accepted cookies

const NotFoundPage = lazy(() => import('./pages/NotFoundPage.tsx'));

/** The page for an address. Every lesson (/endgames/<name>, /openings/<name>, /tactics/<name>) is shown by the page of its index; an unknown address says so (the server answers it with 404). */
function pageFor(pathname: string): ComponentType {
  const path = normalizePath(pathname);
  const base = LESSON_BASES.find((b) => path.startsWith(`${b}/`));
  // A past daily puzzle (/daily/2026-12-07) is shown by the archive page.
  if (!PAGES[path] && path.startsWith('/daily/')) return PAGES['/daily/archive'];
  if (path === '/') return HomePage;
  return PAGES[path] ?? (base ? PAGES[base] : NotFoundPage);
}

function currentLocation() {
  return { path: normalizePath(appPathname()), search: window.location.search };
}

/**
 * The files of the other pages (the server lists them, server/preload.ts) are fetched once this page is loaded and the
 * browser has nothing to do, so they never slow down the first page; not at all when the visitor saves data.
 */
function prefetchPages(): void {
  const list = document.querySelector<HTMLMetaElement>('meta[name="ctg-prefetch"]')?.content;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!list || connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return;
  const run = () => {
    for (const file of list.split(' ')) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.crossOrigin = '';
      link.href = `/${file}`;
      document.head.append(link);
    }
  };
  const later = () => window.setTimeout(run, 2500);
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
}

const RELOADED_KEY = 'ctg_chunk_reload';

/**
 * When a page file cannot be loaded (typically a tab that was open before a deploy: the old files are gone), load the
 * site again once, which fetches the new page and its files. Other errors are left alone.
 */
class ReloadOnChunkError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    if (!isChunkError(error)) return;
    try {
      const last = Number(sessionStorage.getItem(RELOADED_KEY) ?? 0);
      if (Date.now() - last < 10_000) return; // already tried a moment ago: no reload loop
      sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
      window.location.reload();
    } catch {
      // no storage: do nothing rather than risk a loop
    }
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Shows the page of the address and changes it without loading the site again when the visitor clicks a link to
 * another page (see src/utils/navigation.ts). The change is a transition, so the old page stays on the screen until
 * the new one (and its files) is ready: no blank screen between two tabs. The new page is mounted from scratch, as if
 * it had been loaded, so no page has to know it was reached by a click.
 */
/**
 * After the first move to another page inside the app, each new page's content fades in (index.css, html[data-navigated]).
 * The page the browser loaded does not fade: it should show at once.
 */
function markNavigated(): void {
  document.documentElement.dataset.navigated = '';
}

function App() {
  const [where, setWhere] = useState(currentLocation);
  const first = useRef(true);

  useEffect(() => {
    const show = () => startTransition(() => setWhere(currentLocation()));
    const pages = Object.keys(PAGES);
    const onClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const target = internalTarget(event, { href: anchor.href, target: anchor.target, hasDownload: anchor.hasAttribute('download') }, window.location, pages, currentLang);
      if (!target) return;
      event.preventDefault();
      const now = window.location.pathname + window.location.search + window.location.hash;
      // A link to the page already open (the logo on Home): back to the top instead of nothing.
      if (target === now) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      window.history.pushState(null, '', target);
      show();
    };
    const onPop = () => show();
    window.addEventListener('popstate', onPop);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('click', onClick);
    };
  }, []);

  // A new page starts at the top (the first one is already there).
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    // Here, with the new page already in place: set on the click, the fade ran on the old page first (it vanished,
    // came back, and only then the new page appeared).
    markNavigated();
  }, [where.path, where.search]);

  const Page = pageFor(where.path);
  return (
    <ReloadOnChunkError>
      <Suspense fallback={null}>
        <Page key={where.path + where.search} />
      </Suspense>
      <Suspense fallback={null}>
        <BadgeToaster />
      </Suspense>
      <SigningOutCover />
    </ReloadOnChunkError>
  );
}

const rootEl = document.getElementById('root')!;
startFitText();
const render = () => createRoot(rootEl).render(<App />);
if (currentLang === 'en') {
  render();
} else {
  // Another language: its texts first (the server preloads the file), then the page, so nobody sees a moment of English
  // and a page that jumps. After 6 seconds, or without the file, the page shows anyway and is translated when it can be.
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    render();
  };
  window.setTimeout(start, 6000);
  startDomTranslation().then(start, start);
}
prefetchPages();

// The logo shown while the app loads (index.html) goes once a page has drawn something of its own in #root (the
// text the server wrote there is hidden and does not count), and after 10 seconds in any case.
const boot = document.getElementById('boot');
if (boot) {
  const drawn = () => Array.from(rootEl.children).some((el) => !el.hasAttribute('data-prerendered') && el.tagName !== 'STYLE');
  const done = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    boot.remove();
  };
  const observer = new MutationObserver(() => {
    if (drawn()) done();
  });
  observer.observe(rootEl, { childList: true, subtree: true });
  const timer = window.setTimeout(done, 10000);
  if (drawn()) done();
}
