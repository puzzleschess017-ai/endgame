import { useEffect, useRef, useState, type MouseEvent } from 'react';
import LevelBadge from './LevelBadge';
import {
  Bot,
  CalendarDays,
  BookMarked,
  BookOpen,
  Library,
  ChartColumn,
  ChevronDown,
  Crown,
  Crosshair,
  Cpu,
  EyeOff,
  Flame,
  GraduationCap,
  Heart,
  House,
  LayoutDashboard,
  LogOut,
  PencilLine,
  Repeat,
  RotateCcw,
  Swords,
  type LucideIcon,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../auth';
import ProfileMenu from './ProfileMenu';
import { signOutAndSync } from '../sync';
import SoundMenu from './SoundMenu';
import SignUpPrompt, { useShowsSignUp } from './SignUpPrompt';
import { RailIcon, type RailIconName } from './RailIcons';
import { signUpHref } from '../utils/signup';
import { isMembersOnlyPath } from '../site';
import { tr } from '../i18n';
import LanguageSwitcher from './LanguageSwitcher';
import { appPathname } from '../i18n/paths.ts';

export interface NavItem {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Colour of the icon on the Statistics page (the menu itself draws every icon in one style). */
  iconClass: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

// Every page is a normal link (full page load); the server serves the same app for all paths.
export const HOME_ITEM: NavItem = {
  id: 'home',
  href: '/',
  label: 'Home',
  icon: House,
  iconClass: 'text-[#39ff88]',
};

/** The same page is "Home" for a guest and the "Dashboard" of someone signed in. */
export const DASHBOARD_ITEM: NavItem = { ...HOME_ITEM, label: 'Dashboard', icon: LayoutDashboard };

/** A game against the computer: right under Home / Dashboard, outside the groups. */
export const PLAY_ITEM: NavItem = {
  id: 'play',
  href: '/play',
  label: 'Play vs Computer',
  icon: Bot,
  iconClass: 'text-[#39ff88]',
};

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'puzzles',
    label: 'Puzzles',
    items: [
      {
        id: 'woodpecker',
        href: '/woodpecker',
        label: 'Woodpecker Method',
        icon: Repeat,
        iconClass: 'text-amber-300',
      },
      {
        id: 'streak',
        href: '/streak',
        label: 'Puzzle Streak',
        icon: Flame,
        iconClass: 'text-orange-400',
      },
      {
        id: 'survival',
        href: '/survival',
        label: 'Puzzle Survival',
        icon: Heart,
        iconClass: 'text-rose-400',
      },
      {
        id: 'review',
        href: '/review',
        label: 'Review Mistakes',
        icon: RotateCcw,
        iconClass: 'text-sky-300',
      },
      {
        id: 'games',
        href: '/games',
        label: 'From Your Games',
        icon: Swords,
        iconClass: 'text-violet-300',
      },
    ],
  },
  {
    id: 'training',
    label: 'Blindfold',
    items: [
      {
        id: 'coordinates',
        href: '/coordinates',
        label: 'Coordinate Training',
        icon: Crosshair,
        iconClass: 'text-violet-400',
      },
      {
        id: 'blindfold',
        href: '/blindfold',
        label: 'Blindfold Training',
        icon: EyeOff,
        iconClass: 'text-pink-400',
      },
      {
        id: 'blindfold-play',
        href: '/blindfold/play',
        label: 'Blindfold vs Computer',
        icon: Bot,
        iconClass: 'text-pink-300',
      },
      {
        id: 'blindfold-daily',
        href: '/blindfold/daily',
        label: 'Daily Blindfold Puzzle',
        icon: CalendarDays,
        iconClass: 'text-pink-300',
      },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    items: [
      {
        id: 'editor',
        href: '/editor',
        label: 'Board Editor',
        icon: PencilLine,
        iconClass: 'text-lime-300',
      },
      {
        id: 'analysis',
        href: '/analysis',
        label: 'Board Analysis',
        icon: Cpu,
        iconClass: 'text-cyan-300',
      },
    ],
  },
  {
    id: 'library',
    label: 'Library',
    items: [
      {
        id: 'theory',
        href: '/endgames',
        label: 'Endgame Theory',
        icon: BookOpen,
        iconClass: 'text-yellow-300',
      },
      {
        id: 'openings',
        href: '/openings',
        label: 'Opening Theory',
        icon: Library,
        iconClass: 'text-orange-300',
      },
      {
        id: 'tactics',
        href: '/tactics',
        label: 'Tactics Theory',
        icon: Swords,
        iconClass: 'text-emerald-300',
      },
      {
        id: 'guides',
        href: '/guides',
        label: 'Training Guides',
        icon: GraduationCap,
        iconClass: 'text-sky-300',
      },
      {
        id: 'legends',
        href: '/legends',
        label: 'Chess Legends',
        icon: Crown,
        iconClass: 'text-amber-300',
      },
      {
        id: 'ebooks',
        href: '/ebooks',
        label: 'eBooks',
        icon: BookMarked,
        iconClass: 'text-rose-300',
      },
    ],
  },
  {
    id: 'premium',
    label: 'Premium',
    items: [
      {
        id: 'pricing',
        href: '/pricing',
        label: 'Pricing',
        icon: Crown,
        iconClass: 'text-amber-300',
      },
    ],
  },
];

/** The training modes (puzzles and training, not Tools or Home), in menu order. */
export const MODE_ITEMS: NavItem[] = NAV_GROUPS.filter((g) => g.id === 'puzzles' || g.id === 'training').flatMap((g) => g.items);

export const NAV_ITEMS: NavItem[] = [HOME_ITEM, PLAY_ITEM, ...NAV_GROUPS.flatMap((g) => g.items)];

export const COLLAPSED_STORAGE_KEY = 'ctg_sidebar_collapsed_v1';

/** The theory entries stay marked on every lesson (/endgames/<name>, /openings/<name>, /tactics/<name>, /guides/<name>). */
function isActive(item: NavItem, path: string): boolean {
  return (
    item.href === path ||
    (item.id === 'blindfold' && path === '/blindfold/guide') ||
    (item.id === 'theory' && path.startsWith('/endgames/')) ||
    (item.id === 'openings' && path.startsWith('/openings/')) ||
    (item.id === 'tactics' && path.startsWith('/tactics/')) ||
    (item.id === 'guides' && path.startsWith('/guides/')) ||
    (item.id === 'legends' && path.startsWith('/legends/'))
  );
}

export function currentPath(): string {
  if (typeof window === 'undefined') return '/';
  return appPathname().replace(/\/+$/, '') || '/';
}

function loadCollapsed(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(COLLAPSED_STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveCollapsed(ids: string[]): void {
  try {
    localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function NavLink({ item, active, hideOnPhone }: { item: NavItem; active: boolean; hideOnPhone?: boolean }) {
  const Icon = item.icon;
  return (
    <a
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`nav-item flex items-center gap-3 px-3 py-1.5 xl:py-1 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
        hideOnPhone ? 'max-sm:hidden' : ''
      } ${
        active
          ? 'bg-[#39ff88]/12 border-[#39ff88]/40 text-white'
          : 'border-transparent text-white/80 hover:text-white hover:bg-white/5'
      }`}
    >
      {/* One style for every entry: a grey icon, green when pointed at (index.css) and for the page you are on. */}
      <span
        className={`nav-chip w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
          item.href === '/pricing' ? 'bg-amber-400/12' : active ? 'bg-[#39ff88]/15' : 'bg-white/[0.06]'
        }`}
        data-premium={item.href === '/pricing' || undefined}
      >
        <Icon
          className={`w-[17px] h-[17px] ${item.href === '/pricing' ? 'text-amber-300' : active ? 'text-[#39ff88]' : 'text-white/70'}`}
          aria-hidden="true"
        />
      </span>
      {tr(item.label)}
    </a>
  );
}

/** The icon of each group on the rail. */
const RAIL_ICONS: Record<string, RailIconName> = {
  puzzles: 'puzzles',
  training: 'training',
  tools: 'tools',
  library: 'library',
};

const RAIL_ITEM_CLASS =
  'rail-item w-[84px] py-2 rounded-2xl flex flex-col items-center text-center gap-1.5 text-[13px] font-bold leading-none border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';

function railItemState(active: boolean, open = false): string {
  if (open) return 'bg-[#16233b] border-[#39ff88]/55 text-white';
  if (active) return 'bg-[#16233b] border-transparent text-white';
  return 'border-transparent text-[#b3bccb] hover:text-white hover:bg-white/5';
}

/**
 * The menu of big screens: a narrow rail of big icons. Home, Play and Premium are links (the statistics are in the
 * profile menu, "My statistics"); every other icon is a
 * group, and pointing at it (or clicking, or Enter) opens a panel beside it with only the entries of that group.
 */
function Rail({ path, signedIn, showsSignUp }: { path: string; signedIn: boolean; showsSignUp: boolean }) {
  const [open, setOpen] = useState<{ id: string; top: number } | null>(null);
  const closeTimer = useRef<number | null>(null);
  const railRef = useRef<HTMLElement | null>(null);
  const flyRef = useRef<HTMLDivElement | null>(null);
  const focusFirst = useRef(false);

  const cancelClose = () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpen(null), 200);
  };
  const show = (id: string, el: HTMLElement) => {
    cancelClose();
    setOpen({ id, top: el.getBoundingClientRect().top });
  };
  useEffect(() => cancelClose, []);

  // Escape, a click elsewhere or scrolling the page closes the panel.
  useEffect(() => {
    if (!open) return;
    if (focusFirst.current) {
      focusFirst.current = false;
      flyRef.current?.querySelector<HTMLElement>('a')?.focus();
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(null);
      railRef.current?.querySelector<HTMLElement>(`[data-rail-group="${open.id}"]`)?.focus();
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!railRef.current?.contains(target) && !flyRef.current?.contains(target)) setOpen(null);
    };
    const onScroll = () => setOpen(null);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open]);

  const openGroup = NAV_GROUPS.find((g) => g.id === open?.id);
  const link = (href: string, label: string, icon: RailIconName, active: boolean) => (
    <a href={href} aria-current={active ? 'page' : undefined} className={`${RAIL_ITEM_CLASS} ${railItemState(active)}`} onMouseEnter={() => setOpen(null)}>
      <RailIcon name={icon} active={active} />
      {tr(label)}
    </a>
  );

  return (
    <aside
      data-site-menu
      data-testid="menu-rail"
      ref={railRef}
      className="hidden xl:flex xl:flex-col items-center xl:w-[104px] xl:shrink-0 xl:sticky xl:top-0 xl:h-screen bg-[#060c17] border-r border-white/10"
    >
      <a href="/" className="shrink-0 pt-4 pb-3" aria-label="Chess Tactics Guide home">
        <img src="/assets/aistudio/chess-tactics-guide-logo.png" alt="Chess Tactics Guide logo" className="w-14 h-14 object-contain select-none" draggable={false} />
      </a>
      <nav aria-label="Main menu" className="rail-nav flex-1 min-h-0 w-full overflow-y-auto flex flex-col items-center gap-1 pb-3 [scrollbar-width:none]">
        {link('/', signedIn ? 'Dashboard' : 'Home', 'home', path === '/')}
        {link('/play', 'Play', 'play', path === '/play')}
        {NAV_GROUPS.filter((group) => group.id !== 'premium').map((group) => {
          const active = group.items.some((item) => isActive(item, path));
          const isOpen = open?.id === group.id;
          const toggle = (event: MouseEvent<HTMLButtonElement>) => {
            // A mouse click does nothing: the panel opens by pointing at the icon and stays while the pointer is on it.
            if (event.detail > 0) return;
            if (isOpen) return setOpen(null);
            // Opened with the keyboard (Enter / Space): go into the panel.
            focusFirst.current = event.detail === 0;
            show(group.id, event.currentTarget);
          };
          return (
            <button
              key={group.id}
              type="button"
              data-rail-group={group.id}
              aria-expanded={isOpen}
              aria-controls={`rail-panel-${group.id}`}
              aria-haspopup="true"
              onClick={toggle}
              onMouseEnter={(event) => show(group.id, event.currentTarget)}
              onMouseLeave={scheduleClose}
              onFocus={() => {
                if (open && open.id !== group.id) setOpen(null);
              }}
              className={`${RAIL_ITEM_CLASS} ${railItemState(active, isOpen)}`}
            >
              <RailIcon name={RAIL_ICONS[group.id] ?? 'puzzles'} active={active || isOpen} />
              {tr(group.label)}
            </button>
          );
        })}
        {/* Premium has one page only, so the icon opens it straight away. */}
        {link('/pricing', 'Premium', 'premium', path === '/pricing')}
      </nav>
      {/* A locked mode (Woodpecker, Blindfold) already shows its own sign-up card over the page. */}
      {!signedIn && !showsSignUp && !isMembersOnlyPath(path) && (
        <a href={signUpHref(path)} className="shrink-0 mb-4 mt-1 flex flex-col items-center gap-1.5 text-[11px] font-semibold text-[#b3bccb] hover:text-white focus-visible:outline-2 focus-visible:outline-[#39ff88] rounded-xl px-2 py-1">
          <span className="w-11 h-11 rounded-full bg-[#39ff88] text-[#060c17] flex items-center justify-center text-2xl font-extrabold leading-none" aria-hidden="true">+</span>
          Sign up
        </a>
      )}

      {open && openGroup && (
        <div
          ref={flyRef}
          id={`rail-panel-${openGroup.id}`}
          role="group"
          aria-label={tr(openGroup.label)}
          data-testid="rail-panel"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          style={{ top: Math.max(8, open.top - 6) }}
          className="fixed left-[112px] z-[300] w-[290px] bg-[#16233b] border border-white/12 rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.45)] p-2.5 flex flex-col gap-1"
        >
          {openGroup.items.map((item) => (
            <NavLink key={item.id} item={item} active={isActive(item, path)} />
          ))}
        </div>
      )}
    </aside>
  );
}

/**
 * The sign-out button of someone signed in. A guest gets nothing here: the person icon next to it already goes
 * to the sign-in page, so a second Login button beside it only repeated it.
 */
/** The Login button: light blue like the other Login buttons, small and still. In the top bar on a phone, at the top right of Home on a big screen. */
export function TopLogin({ compact = false }: { compact?: boolean | 'tight' }) {
  return (
    <a
      href="/login?next=%2F"
      data-testid="top-login"
      className={`flex items-center justify-center gap-1.5 shrink-0 ${compact === 'tight' ? 'min-h-[38px] px-2.5' : compact ? 'min-h-[38px] px-3' : 'min-h-[40px] px-3.5'} rounded-xl bg-sky-300 hover:bg-sky-200 text-[#0b1a33] text-sm font-bold no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300`}
    >
      {compact !== 'tight' && <LogIn className="w-4 h-4" aria-hidden="true" />} Login
    </a>
  );
}

/** The pages with a board that plays sounds: there the top bar on a phone keeps the volume button. */
const SOUND_PAGES = ['/woodpecker', '/streak', '/survival', '/review', '/play', '/daily', '/blindfold', '/coordinates'];

export function playsSounds(path: string): boolean {
  const clean = path.replace(/\/+$/, '') || '/';
  return SOUND_PAGES.some((page) => clean === page || clean.startsWith(`${page}/`));
}

export function AccountControls() {
  const { session } = useAuth();
  if (!session) return null;
  return (
    <button
      type="button"
      data-testid="sign-out-button"
      onClick={() => void signOutAndSync().then(() => window.location.assign('/'))}
      className="rounded-xl text-white/85 hover:text-[#39ff88] hover:bg-[#16233b] border border-transparent hover:border-white/15 cursor-pointer flex items-center justify-center shrink-0 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#39ff88] min-h-[40px] min-w-[40px]"
      aria-label="Sign out"
      title="Sign out"
    >
      <LogOut className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}

interface SidebarProps {
  username?: string;
}

/**
 * The menu. On big screens a narrow rail of icons whose groups open a panel beside them (Rail); on smaller
 * screens a bar on top of the page whose entries scroll sideways in one row.
 */
export default function Sidebar({ username: savedName }: SidebarProps) {
  const path = currentPath();
  const showsSignUp = useShowsSignUp(path);
  const { session, name: accountName } = useAuth();
  // Someone signed in is greeted by the account name; a guest by the name saved in this browser.
  const username = session ? accountName : savedName;
  const [collapsed, setCollapsed] = useState<string[]>(() => loadCollapsed());

  useEffect(() => {
    saveCollapsed(collapsed);
  }, [collapsed]);

  // On a phone the entries scroll sideways: bring the current one to the middle, so after opening a page
  // the menu does not jump back to the start.
  const navRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const center = () => {
      const nav = navRef.current;
      const active = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
      const navBox = nav.getBoundingClientRect();
      const box = active.getBoundingClientRect();
      nav.scrollLeft += box.left + box.width / 2 - (navBox.left + navBox.width / 2);
    };
    center();
    // The font arrives after the first paint and changes the widths.
    void document.fonts?.ready.then(center);
  }, []);

  const toggle = (id: string) =>
    setCollapsed((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <>
    <Rail path={path} signedIn={Boolean(session)} showsSignUp={showsSignUp} />
    <aside data-site-menu className="xl:hidden bg-gradient-to-b from-[#101c33] to-[#080f1c] border-b xl:border-b-0 xl:border-r border-white/10">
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
            <span className="block text-lg font-bold tracking-tight text-white whitespace-nowrap">Chess Tactics Guide</span>
          </span>
        </a>

        <div className={`xl:hidden flex items-center ${showsSignUp ? 'gap-1' : 'gap-1.5'} sm:gap-2 shrink-0`} data-testid="topbar-controls">
          {/* A guest on a training page has Create account here instead of the level square on a phone (there is no
              room for both; a level up still shows as a message). It never appears later, so nothing moves. */}
          <span className={showsSignUp ? 'max-sm:hidden contents' : 'contents'}>
            <LevelBadge compact />
          </span>
          <LanguageSwitcher compact />
          {/* Signed in: the profile icon, whose menu also signs out. A guest: Login. */}
          {/* A guest on a training page: Create account in the bar itself (it had a row of its own above the board). */}
          {session ? <ProfileMenu guestName={savedName} align="right" testId="topbar-name" /> : <TopLogin compact={showsSignUp ? 'tight' : true} />}
          {showsSignUp && <SignUpPrompt path={path} compact />}
          {/* The volume only where sounds play: the training boards. */}
          {playsSounds(path) && (
            // The narrowest phones have no room for it beside Create account (the sound stays on).
            <span className={showsSignUp ? 'max-[379px]:hidden contents' : 'contents'}>
              <SoundMenu />
            </span>
          )}
        </div>

        <nav
          ref={navRef}
          aria-label="Training modes"
          className="side-nav w-full xl:flex-1 xl:min-h-0 flex xl:flex-col gap-1 overflow-x-auto xl:overflow-x-visible xl:overflow-y-auto pb-3 xl:pt-5 xl:pb-2"
        >
          <div className="contents xl:block xl:mb-6 nav-home">
            <NavLink item={session ? DASHBOARD_ITEM : HOME_ITEM} active={HOME_ITEM.href === path} />
            <NavLink item={PLAY_ITEM} active={isActive(PLAY_ITEM, path)} />
          </div>
          {NAV_GROUPS.map((group) => {
            const hasActive = group.items.some((item) => isActive(item, path));
            // The group of the current page stays open, so the current entry is never hidden.
            const open = hasActive || !collapsed.includes(group.id);
            return (
              <div key={group.id} className="nav-group contents xl:flex xl:flex-col xl:gap-1 xl:mt-2">
                <button
                  type="button"
                  onClick={() => toggle(group.id)}
                  aria-expanded={open}
                  aria-controls={`nav-group-${group.id}`}
                  className="nav-group-btn hidden xl:flex items-center justify-between px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white/50 hover:text-white/80 cursor-pointer"
                >
                  {tr(group.label)}
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-150 ${open ? '' : '-rotate-90'}`}
                    aria-hidden="true"
                  />
                </button>
                <div id={`nav-group-${group.id}`} className={`contents xl:flex xl:flex-col xl:gap-1 ${open ? '' : 'xl:hidden'}`}>
                  {group.items.map((item) => (
                    <NavLink key={item.id} item={item} active={isActive(item, path)} hideOnPhone={group.id === 'tools'} />
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

    </aside>
    </>
  );
}
