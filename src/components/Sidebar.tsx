import { useEffect, useRef, useState, type MouseEvent } from 'react';
import LevelBadge from './LevelBadge';
import ReviewButton from './ReviewButton';
import {
  Bot,
  Brain,
  CalendarDays,
  BookMarked,
  BookOpen,
  Library,
  ChartColumn,
  Crown,
  Crosshair,
  Cpu,
  EyeOff,
  Flame,
  GraduationCap,
  Heart,
  Timer,
  House,
  LayoutDashboard,
  LogOut,
  PencilLine,
  Repeat,
  RotateCcw,
  Swords,
  type LucideIcon,
  LogIn,
  Play as PlayIcon,
  Puzzle,
  Glasses,
  Wrench,
  Menu,
  Ellipsis,
  X,
} from 'lucide-react';
import { useAuth } from '../auth';
import ProfileMenu from './ProfileMenu';
import { signOutToHome } from '../utils/signOut';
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

/** Review Mistakes is not in the menu: it is the icon beside the level at the top (ReviewButton), with the count due. */
export const REVIEW_ITEM: NavItem = { id: 'review', href: '/review', label: 'Review Mistakes', icon: RotateCcw, iconClass: 'text-sky-300' };

/** Puzzles made from your own games: under Tools, with the board editor and analysis. */
const GAMES_ITEM: NavItem = { id: 'games', href: '/games', label: 'From Your Games', icon: Swords, iconClass: 'text-violet-300' };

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
        id: 'sprint',
        href: '/sprint',
        label: 'Puzzle Sprint',
        icon: Timer,
        iconClass: 'text-yellow-300',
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
      {
        id: 'opening-trainer',
        href: '/opening-trainer',
        label: 'Opening Trainer',
        icon: Brain,
        iconClass: 'text-orange-200',
      },
      GAMES_ITEM,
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
        href: '/world-champions',
        label: 'World Champions',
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

/** The training modes with results (the puzzles, Review, From Your Games and Blindfold), in the order of the statistics. */
export const MODE_ITEMS: NavItem[] = [...groupItems('puzzles'), REVIEW_ITEM, GAMES_ITEM, ...groupItems('training')];

export const NAV_ITEMS: NavItem[] = [HOME_ITEM, PLAY_ITEM, ...NAV_GROUPS.flatMap((g) => g.items), REVIEW_ITEM];

/** The theory entries stay marked on every lesson (/endgames/<name>, /openings/<name>, /tactics/<name>, /guides/<name>). */
function isActive(item: NavItem, path: string): boolean {
  return (
    item.href === path ||
    (item.id === 'blindfold' && path === '/blindfold/guide') ||
    (item.id === 'theory' && path.startsWith('/endgames/')) ||
    (item.id === 'openings' && path.startsWith('/openings/')) ||
    (item.id === 'tactics' && path.startsWith('/tactics/')) ||
    (item.id === 'guides' && path.startsWith('/guides/')) ||
    (item.id === 'legends' && path.startsWith('/world-champions/'))
  );
}

export function currentPath(): string {
  if (typeof window === 'undefined') return '/';
  return appPathname().replace(/\/+$/, '') || '/';
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <a
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`nav-item flex items-center gap-3 px-3 py-1.5 xl:py-1 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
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
  'rail-item w-full px-3 py-2 rounded-lg flex items-center gap-3 text-left text-sm font-medium border cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';

function railItemState(active: boolean, open = false): string {
  // The page you are on: a light background and green text; the item under the mouse (or with its panel open) white.
  if (active) return 'bg-[#39ff88]/10 border-transparent text-[#39ff88]';
  if (open) return 'bg-white/[0.04] border-transparent text-white';
  return 'border-transparent text-[#b3bccb] hover:text-white hover:bg-white/[0.04]';
}

/** One thin outline icon per entry of the menu, as in the design. Premium keeps its gold crown. */
const MENU_ICONS: Record<RailIconName, LucideIcon> = {
  home: House,
  play: PlayIcon,
  puzzles: Puzzle,
  training: Glasses,
  tools: Wrench,
  library: BookOpen,
  premium: Crown,
};

function MenuIcon({ name, className = 'w-[18px] h-[18px]' }: { name: RailIconName; className?: string }) {
  const Icon = MENU_ICONS[name];
  return <Icon className={`${className} shrink-0 ${name === 'premium' ? 'text-amber-300' : ''}`} strokeWidth={1.8} aria-hidden="true" />;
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
  // While a panel is open, the pointer on its way to it often crosses the next icon of the rail (the panel's
  // entries sit lower than the icon). Pointing at another icon therefore switches only after a short pause, and
  // reaching the panel first cancels the switch.
  const switchTimer = useRef<number | null>(null);
  const cancelSwitch = () => {
    if (switchTimer.current !== null) window.clearTimeout(switchTimer.current);
    switchTimer.current = null;
  };
  // The switch waits until the pointer rests on the icon: every move restarts the wait, so a pointer only passing
  // over it, however slowly, never switches the panel.
  const pendingSwitch = useRef<(() => void) | null>(null);
  // Where the pointer was a moment ago, to tell "heading for the open panel" from "moving along the rail".
  const trail = useRef<{ x: number; y: number; t: number }[]>([]);
  const track = (event: MouseEvent<HTMLElement>) => {
    const now = performance.now();
    trail.current = [...trail.current.filter((p) => now - p.t < 80), { x: event.clientX, y: event.clientY, t: now }];
  };
  const headingForPanel = () => {
    const points = trail.current;
    if (points.length < 2) return false;
    const dx = points[points.length - 1].x - points[0].x;
    const dy = points[points.length - 1].y - points[0].y;
    return dx > 2 && dx >= Math.abs(dy) * 0.5;
  };
  // Moving up or down the rail switches the panel at once, like the tabs on Lichess. Only a pointer on its way
  // to the open panel (moving right) waits, so crossing the next icon does not take the panel away.
  const hover = (next: () => void) => {
    cancelSwitch();
    if (!open || !headingForPanel()) return next();
    pendingSwitch.current = next;
    switchTimer.current = window.setTimeout(next, 90);
  };
  const restartSwitch = () => {
    if (switchTimer.current === null || !pendingSwitch.current) return;
    window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(pendingSwitch.current, 90);
  };
  useEffect(() => () => {
    cancelClose();
    cancelSwitch();
  }, []);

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
    <a href={href} aria-current={active ? 'page' : undefined} className={`${RAIL_ITEM_CLASS} ${railItemState(active)}`} onMouseEnter={() => hover(() => setOpen(null))} onMouseMove={restartSwitch} onMouseLeave={cancelSwitch}>
      <MenuIcon name={icon} />
      {tr(label)}
    </a>
  );

  return (
    <aside
      data-site-menu
      data-testid="menu-rail"
      ref={railRef}
      onMouseMove={track}
      className="hidden xl:flex xl:flex-col xl:w-[220px] xl:shrink-0 xl:sticky xl:top-0 xl:z-[60] xl:h-screen bg-[#0a111d] border-r border-white/10"
    >
      {/* The logo and the name, the height of the top bar beside it. */}
      <a href="/" className="shrink-0 h-16 px-4 flex items-center gap-2.5 border-b border-white/10 no-underline" aria-label="Chess Tactics Guide home">
        <img src="/assets/aistudio/chess-tactics-guide-logo.png" alt="Chess Tactics Guide logo" className="w-9 h-9 object-contain select-none shrink-0" draggable={false} />
        <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap" translate="no">Chess Tactics Guide</span>
      </a>
      <nav aria-label="Main menu" className="rail-nav flex-1 min-h-0 w-full overflow-y-auto flex flex-col gap-1 px-3 py-4 [scrollbar-width:none]">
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
              onMouseEnter={(event) => {
                const el = event.currentTarget;
                if (open?.id === group.id) return show(group.id, el);
                hover(() => show(group.id, el));
              }}
              onMouseMove={restartSwitch}
              onMouseLeave={() => {
                cancelSwitch();
                scheduleClose();
              }}
              onFocus={() => {
                if (open && open.id !== group.id) setOpen(null);
              }}
              className={`${RAIL_ITEM_CLASS} ${railItemState(active, isOpen)}`}
            >
              <MenuIcon name={RAIL_ICONS[group.id] ?? 'puzzles'} />
              {tr(group.label)}
            </button>
          );
        })}
        {/* Premium has one page only, so the icon opens it straight away. */}
        {link('/pricing', 'Premium', 'premium', path === '/pricing')}
      </nav>
      {open && openGroup && (
        <div
          ref={flyRef}
          id={`rail-panel-${openGroup.id}`}
          role="group"
          aria-label={tr(openGroup.label)}
          data-testid="rail-panel"
          onMouseEnter={() => {
            cancelSwitch();
            cancelClose();
          }}
          onMouseLeave={scheduleClose}
          style={{ top: Math.max(8, open.top - 6) }}
          className="fixed left-[228px] z-[300] w-[290px] bg-[#16233b] border border-white/12 rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.45)] p-2.5 flex flex-col gap-1"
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
  if (!compact) {
    // Big screens (Home, for a guest): Log in outlined and Sign up in green, side by side.
    return (
      <span className="flex items-center gap-2 shrink-0">
        <a
          href="/login?next=%2F"
          data-testid="top-login"
          className="flex items-center justify-center min-h-[40px] px-4 rounded-xl border border-white/20 hover:border-white text-white text-sm font-bold no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
        >
          Log in
        </a>
        <a
          href="/login?tab=signup&next=%2F"
          data-testid="top-signup"
          className="flex items-center justify-center min-h-[40px] px-4 rounded-xl bg-[#39ff88] hover:bg-[#5cff9d] text-[#0b1424] text-sm font-bold no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
        >
          Sign up
        </a>
      </span>
    );
  }
  return (
    <a
      href="/login?next=%2F"
      data-testid="top-login"
      className={`flex items-center justify-center shrink-0 min-h-[36px] ${compact === 'tight' ? 'px-2.5' : 'px-3'} rounded-lg border border-white/20 hover:border-white text-white text-sm font-bold no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]`}
    >
      Log in
    </a>
  );
}

/** The pages with a board that plays sounds: there the top bar on a phone keeps the volume button. */
const SOUND_PAGES = ['/woodpecker', '/streak', '/survival', '/sprint', '/opening-trainer', '/review', '/play', '/daily', '/blindfold', '/coordinates'];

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
      onClick={() => void signOutToHome()}
      className="rounded-xl text-white/85 hover:text-[#39ff88] hover:bg-[#16233b] border border-transparent hover:border-white/15 cursor-pointer flex items-center justify-center shrink-0 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#39ff88] min-h-[40px] min-w-[40px]"
      aria-label="Sign out"
      title="Sign out"
    >
      <LogOut className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}

function groupItems(id: string): NavItem[] {
  return NAV_GROUPS.find((group) => group.id === id)?.items ?? [];
}

/**
 * The tabs at the bottom of a phone or tablet, as in the design: Home and Play are links; Puzzles and Blindfold open a
 * list of their pages above the bar; More opens Tools, Library and Premium.
 */
const BOTTOM_TABS: { id: string; label: string; icon: RailIconName | 'more'; href?: string; groups?: string[] }[] = [
  { id: 'home', label: 'Home', icon: 'home', href: '/' },
  { id: 'play', label: 'Play', icon: 'play', href: '/play' },
  { id: 'puzzles', label: 'Puzzles', icon: 'puzzles', groups: ['puzzles'] },
  { id: 'training', label: 'Blindfold', icon: 'training', groups: ['training'] },
  { id: 'more', label: 'More', icon: 'more', groups: ['tools', 'library', 'premium'] },
];

/** Closes a menu sheet on Escape or a press outside it. */
function useDismiss(open: boolean, close: () => void, ref: { current: HTMLElement | null }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const onDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open, close, ref]);
}

/** The entries of some groups, each group under its name. */
function GroupList({ ids, path }: { ids: string[]; path: string }) {
  return (
    <div className="flex flex-col gap-3">
      {ids.map((id) => {
        const group = NAV_GROUPS.find((g) => g.id === id);
        if (!group) return null;
        return (
          <div key={id} className="flex flex-col gap-1">
            {ids.length > 1 && <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-white/45">{tr(group.label)}</span>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {group.items.map((item) => (
                <NavLink key={item.id} item={item} active={isActive(item, path)} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BottomTabs({ path }: { path: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLElement | null>(null);
  useDismiss(open !== null, () => setOpen(null), ref);
  const openTab = BOTTOM_TABS.find((tab) => tab.id === open);
  return (
    <nav
      ref={ref}
      aria-label="Main menu"
      data-site-tabs
      data-testid="mobile-tabs"
      className="xl:hidden fixed bottom-0 inset-x-0 z-[90] bg-[#0a111d]/95 backdrop-blur border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
    >
      {openTab?.groups && (
        <div
          id={`mobile-panel-${openTab.id}`}
          role="group"
          aria-label={tr(openTab.label)}
          data-testid="mobile-panel"
          className="absolute left-2 right-2 bottom-full mb-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-white/12 bg-[#16233b] p-2.5 shadow-[0_-12px_40px_rgba(0,0,0,0.45)]"
        >
          <GroupList ids={openTab.groups} path={path} />
        </div>
      )}
      <div className="flex">
        {BOTTOM_TABS.map((tab) => {
          const items = tab.groups?.flatMap(groupItems) ?? [];
          const active = tab.href ? (tab.href === '/' ? path === '/' : path === tab.href) : items.some((item) => isActive(item, path));
          const isOpen = open === tab.id;
          const colour = active || isOpen ? 'text-[#39ff88]' : 'text-[#9aa6b8]';
          const inner = (
            <>
              {tab.icon === 'more' ? <Ellipsis className="w-5 h-5" strokeWidth={1.8} aria-hidden="true" /> : <MenuIcon name={tab.icon} className="w-5 h-5" />}
              <span className="text-[11px] font-semibold leading-none">{tr(tab.label)}</span>
            </>
          );
          const cls = `flex-1 min-w-0 flex flex-col items-center gap-1 pt-2.5 pb-2 ${colour} no-underline focus-visible:outline-2 focus-visible:outline-[#39ff88]`;
          return tab.href ? (
            <a key={tab.id} href={tab.href} aria-current={active ? 'page' : undefined} data-testid={`mobile-tab-${tab.id}`} className={cls}>
              {inner}
            </a>
          ) : (
            <button
              key={tab.id}
              type="button"
              aria-expanded={isOpen}
              aria-controls={`mobile-panel-${tab.id}`}
              data-testid={`mobile-tab-${tab.id}`}
              onClick={() => setOpen(isOpen ? null : tab.id)}
              className={`${cls} cursor-pointer`}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** The menu button at the top right of a phone: the whole menu in one sheet, with the language. */
function MenuSheet({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useDismiss(open, () => setOpen(false), ref);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? 'Close menu' : 'Menu'}
        data-testid="mobile-menu-button"
        onClick={() => setOpen((o) => !o)}
        className="w-9 h-9 rounded-lg flex items-center justify-center text-white/85 hover:text-white hover:bg-white/[0.06] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      >
        {open ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
      </button>
      {open && (
        <div
          data-testid="mobile-menu"
          className="fixed left-2 right-2 top-[60px] z-[300] max-h-[calc(100vh-150px)] overflow-y-auto rounded-2xl border border-white/12 bg-[#16233b] p-3 shadow-[0_18px_50px_rgba(0,0,0,0.5)] flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-1">
            <NavLink item={HOME_ITEM} active={path === '/'} />
            <NavLink item={PLAY_ITEM} active={path === '/play'} />
          </div>
          <GroupList ids={NAV_GROUPS.map((g) => g.id)} path={path} />
          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="text-sm font-semibold text-white/70">{tr('Language')}</span>
            <LanguageSwitcher compact />
          </div>
        </div>
      )}
    </div>
  );
}

interface SidebarProps {
  username?: string;
}

/**
 * The menu. On big screens a column on the left with the logo and one entry per section, whose groups open a panel
 * beside it (Rail). On phones and tablets: a bar on top (logo, review, level, login, menu) and tabs at the bottom.
 */
export default function Sidebar({ username: savedName }: SidebarProps) {
  const path = currentPath();
  const showsSignUp = useShowsSignUp(path);
  const { session } = useAuth();
  return (
    <>
      <Rail path={path} signedIn={Boolean(session)} showsSignUp={showsSignUp} />
      <aside data-site-menu className="xl:hidden sticky top-0 z-[70] bg-[#0a111d]/95 backdrop-blur border-b border-white/10">
        <div className="h-14 px-4 flex items-center gap-2">
          <a href="/" className="side-logo flex items-center gap-2 min-w-0 flex-1 no-underline" aria-label="Chess Tactics Guide home">
            <img
              src="/assets/aistudio/chess-tactics-guide-logo.png"
              alt="Chess Tactics Guide logo"
              className="w-8 h-8 object-contain select-none shrink-0"
              draggable={false}
            />
            {/* The name beside the logo from a tablet on; on a phone the logo alone (no room beside review, level and login). */}
            <span className="hidden sm:inline text-lg font-bold tracking-tight text-white whitespace-nowrap" data-testid="topbar-name-text" translate="no">
              Chess Tactics Guide
            </span>
          </a>
          <div className={`flex items-center ${showsSignUp ? 'gap-1' : 'gap-1.5'} shrink-0`} data-testid="topbar-controls">
            {/* A guest on a training page has Create account here instead of the review and the level on a phone. */}
            <span className={showsSignUp ? 'max-sm:hidden contents' : 'contents'}>
              <ReviewButton compact />
              <LevelBadge compact />
            </span>
            {session ? <ProfileMenu guestName={savedName} align="right" testId="topbar-name" /> : <TopLogin compact={showsSignUp ? 'tight' : true} />}
            {showsSignUp && <SignUpPrompt path={path} compact />}
            {playsSounds(path) && (
              <span className={showsSignUp ? 'max-[379px]:hidden contents' : 'contents'}>
                <SoundMenu />
              </span>
            )}
            <MenuSheet path={path} />
          </div>
        </div>
      </aside>
      <BottomTabs path={path} />
    </>
  );
}
