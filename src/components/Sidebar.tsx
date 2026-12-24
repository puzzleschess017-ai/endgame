import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import LevelBadge from './LevelBadge';
import ReviewButton from './ReviewButton';
import {
  Bot,
  Brain,
  CalendarDays,
  BookOpen,
  Library,
  Crown,
  Crosshair,
  Cpu,
  EyeOff,
  Flame,
  GraduationCap,
  Timer,
  House,
  LogOut,
  PencilLine,
  Repeat,
  Skull,
  RotateCcw,
  Swords,
  type LucideIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../auth';
import ProfileMenu from './ProfileMenu';
import { signOutToHome } from '../utils/signOut';
import SoundMenu from './SoundMenu';
import { RailIcon, railColour, type RailIconName } from './RailIcons';
import { currentLang, tr } from '../i18n';
import LanguageSwitcher from './LanguageSwitcher';
import { appPathname } from '../i18n/paths.ts';

export interface NavItem {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Colour of the icon on the Statistics page (the menu itself draws every icon in one style). */
  iconClass: string;
  /** A thin line stands above it in the panel of its group: other kinds of pages begin here. */
  newBlock?: boolean;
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

/** Review Mistakes is not in the menu: it is the button beside the level in the top bar (ReviewButton), with the count due. */
export const REVIEW_ITEM: NavItem = { id: 'review', href: '/review', label: 'Review Mistakes', icon: RotateCcw, iconClass: 'text-sky-300' };

/** What you missed in your own games: a place of its own in the menu, right under Home. */
const GAMES_ITEM: NavItem = { id: 'games', href: '/games', label: 'From Your Games', icon: Swords, iconClass: 'text-violet-300' };

/** The Woodpecker Method and Mate in 2 - Extreme (the puzzles of the Instagram reels) have an icon of their own under Your Games. */
const WOODPECKER_ITEM: NavItem = { id: 'woodpecker', href: '/woodpecker', label: 'Woodpecker Method', icon: Repeat, iconClass: 'text-amber-300' };
const MATE_ITEM: NavItem = { id: 'mate-in-2', href: '/mate-in-2', label: 'Mate in 2 - Extreme', icon: Skull, iconClass: 'text-[#39ff88]' };
/** The Opening Trainer has one too, "Openings"; the lessons about openings are under Learn. */
const OPENINGS_ITEM: NavItem = { id: 'opening-trainer', href: '/opening-trainer', label: 'Opening Trainer', icon: Brain, iconClass: 'text-orange-200' };

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'puzzles',
    label: 'Puzzles',
    items: [
      {
        id: 'streak',
        href: '/streak',
        label: 'Puzzle Streak',
        icon: Flame,
        iconClass: 'text-orange-400',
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
    id: 'learn',
    label: 'Learn',
    items: [
      {
        id: 'openings',
        href: '/openings',
        label: 'Opening Theory',
        icon: Library,
        iconClass: 'text-orange-300',
      },
      {
        id: 'theory',
        href: '/endgames',
        label: 'Endgame Theory',
        icon: BookOpen,
        iconClass: 'text-yellow-300',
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
        id: 'analysis',
        href: '/analysis',
        label: 'Board Analysis',
        icon: Cpu,
        iconClass: 'text-cyan-300',
        newBlock: true,
      },
      {
        id: 'editor',
        href: '/editor',
        label: 'Board Editor',
        icon: PencilLine,
        iconClass: 'text-lime-300',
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

/** The training modes with results on the Statistics page, in menu order. */
export const MODE_ITEMS: NavItem[] = [WOODPECKER_ITEM, MATE_ITEM, ...groupItems('puzzles'), GAMES_ITEM, REVIEW_ITEM, ...groupItems('training')];

export const NAV_ITEMS: NavItem[] = [HOME_ITEM, GAMES_ITEM, MATE_ITEM, WOODPECKER_ITEM, OPENINGS_ITEM, ...NAV_GROUPS.flatMap((g) => g.items), REVIEW_ITEM];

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

/** One entry in the panel of a group; its icon has the colour of the group (green when pointed at, index.css). */
function NavLink({ item, active, colour }: { item: NavItem; active: boolean; colour: string }) {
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
      <span className={`nav-chip w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${active ? 'bg-[#39ff88]/15' : 'bg-white/[0.06]'}`}>
        <Icon className="w-[17px] h-[17px]" color={active ? '#39ff88' : colour} aria-hidden="true" />
      </span>
      {tr(item.label)}
    </a>
  );
}

/** The entries in the panel of a group, with a thin line where another kind of pages begins. */
function PanelItems({ items, path, colour }: { items: NavItem[]; path: string; colour: string }) {
  return items.map((item) => (
    <Fragment key={item.id}>
      {item.newBlock && <span className="col-span-full my-1 mx-3 border-t border-white/12" aria-hidden="true" />}
      <NavLink item={item} active={isActive(item, path)} colour={colour} />
    </Fragment>
  ));
}

/** The icon of each group on the rail. */
const RAIL_ICONS: Record<string, RailIconName> = {
  puzzles: 'puzzles',
  training: 'training',
  learn: 'learn',
};

const RAIL_ITEM_CLASS =
  'rail-item w-[84px] px-0.5 py-1.5 rounded-2xl flex flex-col items-center text-center gap-1 text-[12.5px] font-bold leading-[1.1] border cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';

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

function railItemState(active: boolean, open = false, frame = false): string {
  // No frame and no fade: the item under the mouse (or with its panel open) keeps its background
  // and its word turns white, at once.
  // The icon of the current page keeps its light background, also while its panel is open.
  // On the big-screen rail the current page also has a green frame; the phone tabs keep their look.
  if (active) return frame ? 'bg-[#16233b] border-[#39ff88] text-white' : 'bg-[#16233b] border-transparent text-white';
  if (open) return 'border-transparent text-white';
  return 'border-transparent text-[#b3bccb] hover:text-white';
}

/**
 * The menu of big screens: a narrow rail of big icons. Home (the "Dashboard" of someone signed in), Your Games, Mate in 2,
 * Woodpecker, Openings and Premium are links (the statistics are in the profile menu, "My statistics"); every other icon is a
 * group, and pointing at it (or clicking, or Enter) opens a panel beside it with only the entries of that group.
 */
function Rail({ path, signedIn }: { path: string; signedIn: boolean }) {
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
  /** The panel starts beside its icon; the one of a low icon (Learn) as much higher as it takes to end inside the window. */
  const placePanel = (panel: HTMLDivElement | null) => {
    flyRef.current = panel;
    if (panel && open) panel.style.top = `${Math.max(8, Math.min(open.top - 6, window.innerHeight - panel.offsetHeight - 8))}px`;
  };
  const link = (href: string, label: string, icon: RailIconName, active: boolean) => (
    <a href={href} aria-current={active ? 'page' : undefined} className={`${RAIL_ITEM_CLASS} ${railItemState(active, false, true)}`} onMouseEnter={() => hover(() => setOpen(null))} onMouseMove={restartSwitch} onMouseLeave={cancelSwitch}>
      <RailIcon name={icon} size={34} />
      <RailLabel label={label} />
    </a>
  );

  return (
    <aside
      data-site-menu
      data-testid="menu-rail"
      aria-label="Menu"
      ref={railRef}
      onMouseMove={track}
      className="hidden xl:flex xl:flex-col items-center xl:w-[104px] xl:shrink-0 xl:sticky xl:top-0 xl:z-[60] xl:h-screen bg-[#060c17] border-r border-white/10"
    >
      {/* As high as the top bar beside it, with the same line under it: the bar's line runs on between the logo and Home. */}
      <a href="/" className="logo-hop shrink-0 w-full h-20 flex items-center justify-center border-b border-white/10" aria-label="Chess Tactics Guide home">
        <span className="logo-frame flex items-center justify-center w-14 h-14 rounded-xl">
          <img src="/assets/aistudio/chess-tactics-guide-logo.png" alt="Chess Tactics Guide logo" className="w-12 h-12 object-contain select-none" draggable={false} />
        </span>
      </a>
      <nav aria-label="Main menu" className="rail-nav flex-1 min-h-0 w-full overflow-y-auto flex flex-col items-center gap-0.5 pt-3 pb-3 [scrollbar-width:none]">
        {link('/', signedIn ? 'Dashboard' : 'Home', 'home', path === '/')}
        {link('/games', 'Your Games', 'games', path === '/games')}
        {link('/mate-in-2', 'Mate in 2', 'mate', path === '/mate-in-2')}
        {link('/woodpecker', 'Woodpecker', 'woodpecker', path === '/woodpecker')}
        {link('/opening-trainer', 'Openings', 'openings', path === '/opening-trainer')}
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
              className={`${RAIL_ITEM_CLASS} ${railItemState(active, isOpen, true)}`}
            >
              <RailIcon name={RAIL_ICONS[group.id] ?? 'puzzles'} size={34} />
              <RailLabel label={group.label} />
            </button>
          );
        })}
        {/* Premium has one page only, so the icon opens it straight away. */}
        {link('/pricing', 'Premium', 'premium', path === '/pricing')}
      </nav>
      {/* No Sign up here: the top bar has Log in and Sign up on every page. */}

      {open && openGroup && (
        <div
          ref={placePanel}
          id={`rail-panel-${openGroup.id}`}
          role="group"
          aria-label={tr(openGroup.label)}
          data-testid="rail-panel"
          onMouseEnter={() => {
            cancelSwitch();
            cancelClose();
          }}
          onMouseLeave={scheduleClose}
          className="fixed left-[112px] z-[300] w-[290px] bg-[#16233b] border border-white/12 rounded-2xl shadow-[0_10px_28px_rgba(0,0,0,0.45)] p-2.5 flex flex-col gap-1"
        >
          <PanelItems items={openGroup.items} path={path} colour={railColour(RAIL_ICONS[openGroup.id] ?? 'puzzles')} />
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
export function TopLogin({ compact = false, next = '/' }: { compact?: boolean | 'tight'; next?: string }) {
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
          className="flex items-center justify-center min-h-[40px] px-4 rounded-xl bg-[#39ff88] hover:bg-[#5cff9d] text-[#0b1424] text-sm font-bold whitespace-nowrap no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
        >
          Sign up
        </a>
      </span>
    );
  }
  // Phones: the same pair as on big screens (Log in outlined, Sign up green), only smaller.
  const back = encodeURIComponent(next || '/');
  const pad = compact === 'tight' ? 'px-2' : 'px-2.5';
  return (
    <span className="flex items-center gap-1.5 shrink-0">
      <a
        href={`/login?next=${back}`}
        data-testid="top-login"
        className={`flex items-center justify-center min-h-[36px] ${pad} rounded-lg border border-white/20 hover:border-white text-white text-[13px] font-bold no-underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]`}
      >
        Log in
      </a>
      <a
        href={`/login?tab=signup&next=${back}`}
        data-testid="top-signup"
        className={`flex items-center justify-center min-h-[36px] ${pad} rounded-lg bg-[#39ff88] hover:bg-[#5cff9d] text-[#0b1424] text-[13px] font-bold no-underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]`}
      >
        Sign up
      </a>
    </span>
  );
}

/** The pages with a board that plays sounds: there the top bar on a phone keeps the volume button. */
const SOUND_PAGES = ['/woodpecker', '/streak', '/sprint', '/opening-trainer', '/review', '/daily', '/mate-in-2', '/games', '/blindfold', '/coordinates'];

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

/**
 * The tabs of the phone and tablet menu: the same as on the rail, in the same order. Puzzles, Blindfold and Learn open a list
 * of their pages under the bar; the others open their page.
 */
const MOBILE_TABS: { id: string; label: string; icon: RailIconName; items?: NavItem[]; href?: string }[] = [
  { id: 'games', label: 'Your Games', icon: 'games', href: '/games' },
  { id: 'mate', label: 'Mate in 2', icon: 'mate', href: '/mate-in-2' },
  { id: 'woodpecker', label: 'Woodpecker', icon: 'woodpecker', href: '/woodpecker' },
  { id: 'openings', label: 'Openings', icon: 'openings', href: '/opening-trainer' },
  { id: 'puzzles', label: 'Puzzles', icon: 'puzzles', items: groupItems('puzzles') },
  { id: 'training', label: 'Blindfold', icon: 'training', items: groupItems('training') },
  { id: 'learn', label: 'Learn', icon: 'learn', items: groupItems('learn') },
  { id: 'premium', label: 'Premium', icon: 'premium', href: '/pricing' },
];

function groupItems(id: string): NavItem[] {
  return NAV_GROUPS.find((group) => group.id === id)?.items ?? [];
}

const TAB_CLASS =
  'flex-auto shrink-0 min-w-[76px] flex flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[13px] font-bold leading-tight whitespace-nowrap border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#39ff88]';

/** The arrow on an edge of the row, as high as the tabs. */
const PUSH_CLASS = 'absolute top-0 bottom-2 w-7 flex items-center justify-center text-white/80 cursor-pointer';

/** Whether tabs are hidden behind the left and the right edge of the row. Works from right to left too. */
function hiddenTabs(row: HTMLElement): { left: boolean; right: boolean } {
  const box = row.getBoundingClientRect();
  const tabs = [...row.children].map((tab) => tab.getBoundingClientRect());
  return { left: Math.min(...tabs.map((t) => t.left)) < box.left, right: Math.max(...tabs.map((t) => t.right)) > box.right };
}

/** Brings a tab to the middle of the row, as far as the row goes. */
function centreTab(row: HTMLElement, id: string, behavior: ScrollBehavior): void {
  const tab = row.querySelector(`[data-testid="mobile-tab-${id}"]`)?.getBoundingClientRect();
  const box = row.getBoundingClientRect();
  if (tab) row.scrollBy({ left: tab.left + tab.width / 2 - (box.left + box.width / 2), behavior });
}

/**
 * Eight tabs with big icons do not fit on a phone: the row scrolls sideways, and opens with the tab of the page in the
 * middle. An edge with more tabs behind it fades out under an arrow, which moves the row too (with a mouse, nobody can push it).
 */
function MobileTabs({ path }: { path: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const ref = useRef<HTMLElement | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);
  /** The visitor has moved the row: from then on it stays where they left it. */
  const moved = useRef(false);

  const look = useCallback(() => {
    const now = rowRef.current && hiddenTabs(rowRef.current);
    if (now) setMore((before) => (before.left === now.left && before.right === now.right ? before : now));
  }, []);
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const place = () => {
      const here = MOBILE_TABS.find((tab) => isHere(tab, path));
      if (here && !moved.current) centreTab(row, here.id, 'instant');
      look();
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    // The words get their real width a moment later, with the font and the translation.
    const sizes = new ResizeObserver(place);
    for (const el of [row, ...row.children]) sizes.observe(el);
    return () => sizes.disconnect();
  }, [path, look]);
  const push = (way: 1 | -1) => {
    moved.current = true;
    rowRef.current?.scrollBy({ left: way * rowRef.current.clientWidth * 0.7, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null);
    };
    const onDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const openTab = MOBILE_TABS.find((tab) => tab.id === open);
  return (
    <nav ref={ref} aria-label="Main menu" data-testid="mobile-tabs" className="relative w-full pb-2">
      {/* From one edge of the screen to the other, so a tab that is cut off shows that there are more. */}
      <div
        ref={rowRef}
        onScroll={look}
        onPointerDown={() => (moved.current = true)}
        onWheel={() => (moved.current = true)}
        onFocus={() => (moved.current = true)}
        data-testid="mobile-tab-row"
        className="tab-row flex gap-1 -mx-4 px-3"
        style={{ '--fade-left': more.left ? '48px' : '0px', '--fade-right': more.right ? '48px' : '0px' } as CSSProperties}
      >
        {MOBILE_TABS.map((tab) => {
          // While a menu is open, only its tab is lit: the tab of the current page would look open too.
          const here = isHere(tab, path);
          const active = !open && here;
          const isOpen = open === tab.id;
          const inside = (
            <>
              <RailIcon name={tab.icon} size={38} />
              <span>{menuWord(tab.label)}</span>
            </>
          );
          if (!tab.items) {
            return (
              <a
                key={tab.id}
                href={tab.href}
                aria-current={here ? 'page' : undefined}
                data-testid={`mobile-tab-${tab.id}`}
                className={`${TAB_CLASS} no-underline ${railItemState(active)}`}
              >
                {inside}
              </a>
            );
          }
          return (
            <button
              key={tab.id}
              type="button"
              aria-expanded={isOpen}
              aria-controls={`mobile-panel-${tab.id}`}
              data-testid={`mobile-tab-${tab.id}`}
              onClick={() => {
                setOpen(isOpen ? null : tab.id);
                if (!isOpen && rowRef.current) centreTab(rowRef.current, tab.id, 'smooth');
              }}
              className={`${TAB_CLASS} ${railItemState(active || isOpen)}`}
            >
              {inside}
            </button>
          );
        })}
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
      {openTab?.items && (
        <div
          id={`mobile-panel-${openTab.id}`}
          role="group"
          aria-label={tr(openTab.label)}
          data-testid="mobile-panel"
          className="absolute left-0 right-0 top-full z-[300] mt-1 grid grid-cols-1 sm:grid-cols-2 gap-1 rounded-2xl border border-white/12 bg-[#16233b] p-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
        >
          <PanelItems items={openTab.items} path={path} colour={railColour(openTab.icon)} />
        </div>
      )}
    </nav>
  );
}

/** Whether the open page is the one of this tab, or one of the pages in its list. */
function isHere(tab: { items?: NavItem[]; href?: string }, path: string): boolean {
  return tab.items ? tab.items.some((item) => isActive(item, path)) : path === tab.href;
}

interface SidebarProps {
  username?: string;
}

/**
 * The menu. On big screens a narrow rail of icons whose groups open a panel beside them (Rail); on smaller
 * screens a bar on top of the page whose tabs scroll sideways in one row (MobileTabs).
 */
export default function Sidebar({ username: savedName }: SidebarProps) {
  const path = currentPath();
  const { session } = useAuth();
  return (
    <>
    <Rail path={path} signedIn={Boolean(session)} />
    <aside data-site-menu aria-label="Menu" className="xl:hidden bg-gradient-to-b from-[#101c33] to-[#080f1c] border-b xl:border-b-0 xl:border-r border-white/10">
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
        </a>

        <div className="xl:hidden flex items-center gap-1 sm:gap-2 shrink-0" data-testid="topbar-controls">
          {/* A guest on a training page has Create account here instead of the level square on a phone (there is no
              room for both; a level up still shows as a message). It never appears later, so nothing moves. */}
          {/* Review only for someone signed in. The level too, and for a guest once they have played something; on a
              training page a guest has Create account there instead (no room for both on a phone). */}
          {session && <ReviewButton compact />}
          {/* A guest's level only from a tablet on: on a phone Log in and Sign up need the room. */}
          <span className={session ? 'contents' : 'max-sm:hidden contents'}>
            <LevelBadge compact hideUntilPlayed={!session} />
          </span>
          <LanguageSwitcher compact />
          {/* Signed in: the profile icon, whose menu also signs out. A guest: Login. */}
          {/* A guest on a training page: Create account in the bar itself (it had a row of its own above the board). */}
          {/* Signed in: the profile icon. A guest: Log in and Sign up, the same on every page. */}
          {session ? <ProfileMenu guestName={savedName} align="right" testId="topbar-name" /> : <TopLogin compact={playsSounds(path) ? 'tight' : true} />}
          {/* The volume only where sounds play: the training boards. */}
          {playsSounds(path) && (
            // The narrowest phones have no room for it beside Create account (the sound stays on).
            <span className={session ? 'contents' : 'max-[379px]:hidden contents'}>
              <SoundMenu />
            </span>
          )}
        </div>

        <MobileTabs path={path} />
      </div>

    </aside>
    </>
  );
}
