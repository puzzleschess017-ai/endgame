import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import LevelBadge from './LevelBadge';
import ReviewButton from './ReviewButton';
import { ChevronLeft, ChevronRight, Crown, LogOut } from 'lucide-react';
import { useAuth } from '../auth';
import ProfileMenu from './ProfileMenu';
import { signOutToHome } from '../utils/signOut';
import SoundMenu from './SoundMenu';
import ChristmasTree from './ChristmasTree';
import { RailIcon, railColour, type RailIconName } from './RailIcons';
import { isHere, MENU, type MenuEntry } from './menuItems';
import { currentLang, tr } from '../i18n';
import LanguageSwitcher from './LanguageSwitcher';
import { appPathname } from '../i18n/paths.ts';

export function currentPath(): string {
  if (typeof window === 'undefined') return '/';
  return appPathname().replace(/\/+$/, '') || '/';
}

const RAIL_ITEM_CLASS =
  'rail-item w-[84px] px-0.5 py-1.5 rounded-2xl flex flex-col items-center text-center gap-1 text-[12.5px] font-bold leading-[1.1] border cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';

/** The colour of an entry, for the page you are on (index.css). */
function railColours(name: RailIconName): CSSProperties {
  return { '--rail-colour': railColour(name) } as CSSProperties;
}

/** Shorter words for the menu where the usual translation is too long for one line of the narrow rail. */
const RAIL_SHORT: Record<string, Record<string, string>> = {
  Dashboard: { sr: 'Početna', fr: 'Accueil', ja: 'ホーム', hi: 'होम' },
  Blindfold: { ru: 'Вслепую', ja: 'ブラインド', tr: 'Kör' },
  Home: { tr: 'Ana sayfa' },
  'Your Games': { de: 'Partien' },
  'Mate in 2': { tr: 'Mat 2' },
};

function menuWord(label: string): string {
  return RAIL_SHORT[label]?.[currentLang] ?? tr(label);
}

/** A rail label on one line in every language: a long word gets smaller instead of breaking (src/utils/fitText.ts). */
function RailLabel({ label }: { label: string }) {
  return <span className="fit-text block w-full whitespace-nowrap overflow-hidden">{menuWord(label)}</span>;
}

/**
 * The current page has a light background in the colour of its icon and a bar on the edge of the window (index.css, .rail-here).
 * Premium stays as it is: gold on gold looked like a button that was pressed.
 */
function railState(active: boolean, icon: RailIconName): string {
  if (active && icon !== 'premium') return 'rail-here border-transparent text-white';
  if (active) return 'border-transparent text-white';
  return 'border-transparent text-[#bdbdbd] hover:text-white';
}

/** The state of a tab on phones, where the icons keep their colours. The light plate under the one of the page is drawn by MobileTabs, where it glides. */
function railItemState(active: boolean): string {
  return active ? 'border-transparent text-white' : 'border-transparent text-[#bdbdbd] hover:text-white';
}

/**
 * The menu of big screens: a narrow rail of big icons. Every icon is a link: Puzzles, Blindfold, Tools and Library open a page
 * with a card for each of their trainings (src/pages/HubPage.tsx). The statistics are in the profile menu, "My statistics".
 */
function Rail({ path, signedIn }: { path: string; signedIn: boolean }) {
  const link = (href: string, label: string, icon: RailIconName, active: boolean) => (
    <a key={href} href={href} aria-current={active ? 'page' : undefined} className={`${RAIL_ITEM_CLASS} no-underline ${railState(active, icon)}`} style={railColours(icon)}>
      <RailIcon name={icon} size={34} />
      <RailLabel label={label} />
    </a>
  );
  const entry = (item: MenuEntry) => link(item.href, item.label, item.icon, isHere(item, path));

  return (
    <aside
      data-site-menu
      data-testid="menu-rail"
      aria-label="Menu"
      className="hidden xl:flex xl:flex-col items-center xl:w-[104px] xl:shrink-0 xl:sticky xl:top-0 xl:z-[60] xl:h-screen bg-[#000000] border-r border-white/10"
    >
      {/* As high as the top bar beside it, with the same line under it: the bar's line runs on between the logo and Home. */}
      <a href="/" className="logo-link shrink-0 w-full h-20 flex items-center justify-center border-b border-white/10" aria-label="Chess Tactics Guide home">
        <span className="logo-frame flex items-center justify-center w-[72px] h-14 rounded-xl">
          <img src="/assets/aistudio/chess-tactics-guide-logo.png" alt="Chess Tactics Guide logo" className="w-16 h-16 object-contain select-none" draggable={false} />
        </span>
      </a>
      <nav aria-label="Main menu" className="rail-nav flex-1 min-h-0 w-full overflow-y-auto flex flex-col items-center gap-0.5 pt-3 pb-3 [scrollbar-width:none]">
        {link('/', signedIn ? 'Dashboard' : 'Home', 'home', path === '/')}
        {MENU.filter((item) => item.id !== 'premium').map(entry)}
        {/* Alone at the bottom of the window. */}
        <div className="rail-foot mt-auto">{MENU.filter((item) => item.id === 'premium').map(entry)}</div>
      </nav>
      {/* No Sign up here: the top bar has Log in and Sign up on every page. */}
    </aside>
  );
}

/**
 * The sign-out button of someone signed in. A guest gets nothing here: the person icon next to it already goes
 * to the sign-in page, so a second Login button beside it only repeated it.
 */
/** The Login button: white like the other Login buttons, small and still. In the top bar on a phone, at the top right of Home on a big screen. */
export function TopLogin({ compact = false, next = '/' }: { compact?: boolean; next?: string }) {
  if (!compact) {
    const back = encodeURIComponent(next || '/');
    // The top bar of big screens: Log in outlined and Sign up in green, side by side.
    return (
      <span className="flex items-center gap-2 shrink-0">
        <a
          href={`/login?next=${back}`}
          data-testid="top-login"
          className="flex items-center justify-center min-h-[40px] px-4 rounded-xl border border-white/20 hover:border-white text-white text-sm font-bold whitespace-nowrap no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
        >
          Log in
        </a>
        <a
          href={`/login?tab=signup&next=${back}`}
          data-testid="top-signup"
          className="flex items-center justify-center min-h-[40px] px-4 rounded-xl bg-[#39ff88] hover:bg-[#5cff9d] text-[#0a0a0a] text-sm font-bold whitespace-nowrap no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
        >
          Sign up
        </a>
      </span>
    );
  }
  // Phones: the same pair as on big screens (Log in outlined, Sign up green), only smaller.
  const back = encodeURIComponent(next || '/');
  return (
    <span className="flex items-center gap-1.5 shrink-0">
      <a
        href={`/login?next=${back}`}
        data-testid="top-login"
        className="flex items-center justify-center min-h-[36px] px-2 rounded-lg border border-white/20 hover:border-white text-white text-[13px] font-bold no-underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
      >
        Log in
      </a>
      <a
        href={`/login?tab=signup&next=${back}`}
        data-testid="top-signup"
        className="flex items-center justify-center min-h-[36px] px-2 rounded-lg bg-[#39ff88] hover:bg-[#5cff9d] text-[#0a0a0a] text-[13px] font-bold no-underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
      >
        Sign up
      </a>
    </span>
  );
}

export function AccountControls() {
  const { session } = useAuth();
  if (!session) return null;
  return (
    <button
      type="button"
      data-testid="sign-out-button"
      onClick={() => void signOutToHome()}
      className="rounded-xl text-white/85 hover:text-[#39ff88] hover:bg-[#171717] border border-transparent hover:border-white/15 cursor-pointer flex items-center justify-center shrink-0 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#39ff88] min-h-[40px] min-w-[40px]"
      aria-label="Sign out"
      title="Sign out"
    >
      <LogOut className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}

const TAB_CLASS =
  'relative flex-auto shrink-0 min-w-[76px] flex flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[13px] font-bold leading-tight whitespace-nowrap border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#39ff88]';

/** The arrow on an edge of the row, as high as the tabs. */
const PUSH_CLASS = 'absolute top-0 bottom-2 w-7 flex items-center justify-center text-white/80 cursor-pointer';

/** Where the row stands: how many pixels of the strip are behind its left edge. Counted the same from right to left. */
function placeOf(row: HTMLElement, strip: HTMLElement): number {
  return row.scrollLeft + leftEnd(row, strip);
}

/** The first place of the row counted from the right (Persian): a browser then calls it 0 and counts down to the left. */
function leftEnd(row: HTMLElement, strip: HTMLElement): number {
  return getComputedStyle(row).direction === 'rtl' ? strip.offsetWidth - row.clientWidth : 0;
}

/** Whether tabs are hidden behind the left and the right edge of the row. */
function hiddenTabs(row: HTMLElement, strip: HTMLElement): { left: boolean; right: boolean } {
  const place = placeOf(row, strip);
  const tabs = [...strip.querySelectorAll('a')];
  return { left: Math.min(...tabs.map((t) => t.offsetLeft)) < place, right: Math.max(...tabs.map((t) => t.offsetLeft + t.offsetWidth)) > place + row.clientWidth };
}

/** Moves the row to a place, never past one of its ends: an iPhone can stop there with empty space beside the last tab, and a strip that is gliding (glide) lets every browser do that. */
function moveTo(row: HTMLElement, strip: HTMLElement, place: number, behavior: ScrollBehavior): void {
  const inside = Math.min(strip.offsetWidth - row.clientWidth, Math.max(0, place));
  row.scrollTo({ left: inside - leftEnd(row, strip), behavior });
}

/** Brings the tab of the page to the middle of the row, as far as the row goes. A page without a tab: the start of the row. */
function centreTab(row: HTMLElement, strip: HTMLElement): void {
  const tab = strip.querySelector<HTMLElement>('a[aria-current]');
  moveTo(row, strip, tab ? tab.offsetLeft + (tab.offsetWidth - row.clientWidth) / 2 : leftEnd(row, strip), 'instant');
}

/** How a row stands to the eye, also in the middle of a move. `mark` is the light plate under the tab of the page. */
interface Standing {
  place: number;
  mark: { left: number; width: number } | null;
}

function standing(row: HTMLElement, strip: HTMLElement, mark: HTMLElement | null): Standing {
  const start = strip.getBoundingClientRect().left;
  const plate = mark?.getBoundingClientRect();
  return { place: row.getBoundingClientRect().left - start, mark: plate?.width ? { left: plate.left - start, width: plate.width } : null };
}

/** The row of the page before. Every page draws its own, and the new one glides on from there instead of jumping. */
let before: Standing | null = null;

const GLIDE = { duration: 400, easing: 'cubic-bezier(0.3, 0.6, 0.2, 1)' };

/** Moves the row and the mark from how they stood on the page before to where they are now. Only to the eye: their real place is already set. */
function glide(row: HTMLElement, strip: HTMLElement, mark: HTMLElement | null, from: Standing): void {
  if (!strip.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const now = standing(row, strip, mark);
  const shift = now.place - from.place;
  if (Math.abs(shift) >= 1) strip.animate([{ transform: `translateX(${shift}px)` }, { transform: 'none' }], GLIDE);
  if (!mark || !now.mark) return;
  if (!from.mark) mark.animate([{ opacity: 0 }, { opacity: 1 }], GLIDE);
  else if (Math.abs(from.mark.left - now.mark.left) >= 1) {
    mark.animate([{ transform: `translateX(${from.mark.left - now.mark.left}px) scaleX(${from.mark.width / now.mark.width})` }, { transform: 'none' }], GLIDE);
  }
}

/**
 * The menu of phones and tablets: the same entries as on the rail. Its tabs with big icons do not fit on a phone: the row scrolls sideways, and opens with the tab of the page in the
 * middle. From one page to another the row and the light plate under the tab glide to their new place. An edge with more tabs behind it fades out under an arrow, which moves the row
 * too (with a mouse, nobody can push it).
 */
function MobileTabs({ path }: { path: string }) {
  const [more, setMore] = useState({ left: false, right: false });
  const rowRef = useRef<HTMLDivElement | null>(null);
  /** Everything in the row, as one piece that can move. */
  const stripRef = useRef<HTMLDivElement | null>(null);
  const markRef = useRef<HTMLSpanElement | null>(null);
  /** The visitor has moved the row: from then on it stays where they left it. */
  const moved = useRef(false);

  const look = useCallback(() => {
    if (!rowRef.current || !stripRef.current) return;
    const now = hiddenTabs(rowRef.current, stripRef.current);
    setMore((was) => (was.left === now.left && was.right === now.right ? was : now));
  }, []);
  useLayoutEffect(() => {
    const row = rowRef.current;
    const strip = stripRef.current;
    if (!row || !strip) return;
    const place = () => {
      if (!moved.current) centreTab(row, strip);
      look();
    };
    const from = before;
    place();
    // Still before the page is painted, but with the words already in the visitor's language: they give the tabs their width.
    const frame = requestAnimationFrame(() => {
      place();
      if (from) glide(row, strip, markRef.current, from);
    });
    // The words get their real width a moment later, with the font and the translation.
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    for (const el of [row, ...strip.querySelectorAll('a')]) sizes?.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      sizes?.disconnect();
      before = standing(row, strip, markRef.current);
    };
  }, [path, look]);
  const push = (way: 1 | -1) => {
    moved.current = true;
    const row = rowRef.current;
    const strip = stripRef.current;
    if (row && strip) moveTo(row, strip, placeOf(row, strip) + way * row.clientWidth * 0.7, 'smooth');
  };

  return (
    <nav aria-label="Main menu" data-testid="mobile-tabs" className="relative w-full pb-2">
      {/* From one edge of the screen to the other, so a tab that is cut off shows that there are more. */}
      <div
        ref={rowRef}
        onScroll={look}
        onPointerDown={() => (moved.current = true)}
        onWheel={() => (moved.current = true)}
        onFocus={() => (moved.current = true)}
        data-testid="mobile-tab-row"
        className="tab-row -mx-4"
        style={{ '--fade-left': more.left ? '48px' : '0px', '--fade-right': more.right ? '48px' : '0px' } as CSSProperties}
      >
        <div ref={stripRef} className="relative isolate flex gap-1 px-1 w-max min-w-full">
          {MENU.map((tab) => {
            const here = isHere(tab, path);
            return (
              <a key={tab.id} href={tab.href} aria-current={here ? 'page' : undefined} data-testid={`mobile-tab-${tab.id}`} className={`${TAB_CLASS} no-underline ${railItemState(here)}`}>
                {here && <span ref={markRef} aria-hidden="true" data-testid="mobile-tab-mark" className="absolute -inset-px -z-10 rounded-2xl bg-[#171717] origin-left" />}
                <RailIcon name={tab.icon} size={38} />
                <span>{menuWord(tab.label)}</span>
              </a>
            );
          })}
        </div>
      </div>
      {/* The keyboard walks through the tabs themselves, so it does not need these two. */}
      {more.left && (
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => push(-1)} data-testid="mobile-tabs-left" className={`${PUSH_CLASS} -left-4`}>
          <ChevronLeft className="w-5 h-5" strokeWidth={3} />
        </button>
      )}
      {more.right && (
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => push(1)} data-testid="mobile-tabs-right" className={`${PUSH_CLASS} -right-4`}>
          <ChevronRight className="w-5 h-5" strokeWidth={3} />
        </button>
      )}
    </nav>
  );
}

interface SidebarProps {
  username?: string;
}

/**
 * The menu. On big screens a narrow rail of icons (Rail); on smaller
 * screens a bar on top of the page whose tabs scroll sideways in one row (MobileTabs).
 */
export default function Sidebar({ username: savedName }: SidebarProps) {
  const path = currentPath();
  const { session, tier, status } = useAuth();
  return (
    <>
    <Rail path={path} signedIn={Boolean(session)} />
    <aside data-site-menu aria-label="Menu" className="xl:hidden bg-gradient-to-b from-[#0d0d0d] to-[#000000] border-b xl:border-b-0 xl:border-r border-white/10">
      <div className="flex flex-wrap xl:flex-col items-center xl:items-stretch gap-x-3 gap-y-2 px-4 pt-3 xl:pt-0 xl:flex-1 xl:min-h-0">
        {/* One row on a phone: the logo on the left, the level, the language and Login (or the account) on the right. */}
        <a
          href="/"
          className="side-logo flex items-center gap-2 sm:gap-3 min-w-0 flex-1 xl:flex-none xl:pt-6 xl:pb-4 xl:border-b xl:border-white/10"
          aria-label="Chess Tactics Guide home"
        >
          <img
            src="/assets/aistudio/chess-tactics-guide-logo.png"
            alt="Chess Tactics Guide logo"
            className="w-10 h-10 sm:w-14 sm:h-14 object-contain select-none shrink-0"
            draggable={false}
          />
          {/* On a phone the logo stands alone (the name would be cut off beside the level and the buttons); from a
              tablet on, the name on one line. */}
          <span className="hidden sm:flex min-w-0" data-testid="topbar-name-text" translate="no">
            <span className="brand-name block text-lg text-white whitespace-nowrap">Chess Tactics Guide</span>
          </span>
          {/* On a narrow phone the buttons need its place. */}
          <ChristmasTree className="w-6 h-6 -ms-0.5 max-[379px]:hidden" />
        </a>

        <div className="xl:hidden flex items-center gap-1 sm:gap-2 shrink-0" data-testid="topbar-controls">
          {/* A guest on a training page has Create account here instead of the level square on a phone (there is no
              room for both; a level up still shows as a message). It never appears later, so nothing moves. */}
          {/* Review only for someone signed in. The level too, and for a guest once they have played something; on a
              training page a guest has Create account there instead (no room for both on a phone). */}
          {/* Premium is the last of the tabs under this row, out of sight on a phone: an account without it has a crown here. The narrowest
              phones have no room for it. */}
          {tier === 'free' && status === 'ready' && path !== '/pricing' && (
            <a
              href="/pricing?from=top"
              data-testid="topbar-premium"
              title="Get Premium"
              aria-label="Get Premium"
              className="sm:hidden max-[359px]:hidden w-9 h-9 inline-flex items-center justify-center shrink-0 rounded-full border border-amber-300/50 bg-amber-300/10 text-amber-300 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Crown className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
            </a>
          )}
          {session && <ReviewButton compact />}
          {/* A guest's level only from a tablet on: on a phone Log in and Sign up need the room. */}
          <span className={session ? 'contents' : 'max-sm:hidden contents'}>
            <LevelBadge compact hideUntilPlayed={!session} />
          </span>
          <LanguageSwitcher compact />
          {/* Signed in: the profile icon, whose menu also signs out. A guest: Login. */}
          {/* A guest on a training page: Create account in the bar itself (it had a row of its own above the board). */}
          {/* Signed in: the profile icon. A guest: Log in and Sign up, the same on every page. */}
          {session ? <ProfileMenu guestName={savedName} align="right" testId="topbar-name" /> : <TopLogin compact />}
          {/* The sound on every page, always in the same place. Only the narrowest phones have no room for it beside Log in and Sign up. */}
          <span className={session ? 'contents' : 'max-[359px]:hidden contents'}>
            <SoundMenu />
          </span>
        </div>

        <MobileTabs path={path} />
      </div>

    </aside>
    </>
  );
}
