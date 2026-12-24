// The entries of the menu and their icons. Apart from Sidebar.tsx, so that a page (Home, Statistics) can use them without the menu itself.
import { Bot, Brain, CalendarDays, BookOpen, Crown, Crosshair, Cpu, EyeOff, Flame, GraduationCap, Timer, House, PencilLine, Repeat, Skull, RotateCcw, Swords, type LucideIcon } from 'lucide-react';
import { RailIcon, railColour, type RailIconName } from './RailIcons';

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
        // One entry for the three parts: the page has a button for each (utils/theoryParts.ts).
        id: 'theory',
        href: '/openings',
        label: 'Theory',
        icon: BookOpen,
        iconClass: 'text-yellow-300',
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

export function groupItems(id: string): NavItem[] {
  return NAV_GROUPS.find((group) => group.id === id)?.items ?? [];
}

/** The icon of each group on the rail. */
export const RAIL_ICONS: Record<string, RailIconName> = {
  puzzles: 'puzzles',
  training: 'training',
  learn: 'learn',
};

/** The entries that stand on the rail themselves, with the big icon they have there. */
const LINK_ICONS: Record<string, RailIconName> = {
  home: 'home',
  games: 'games',
  'mate-in-2': 'mate',
  woodpecker: 'woodpecker',
  'opening-trainer': 'openings',
  pricing: 'premium',
};

/** The icon of a page exactly as the menu shows it, for a card elsewhere: the rail's own, or the panel's in the colour of its group. */
export function MenuIcon({ id, size = 30 }: { id: string; size?: number }) {
  if (LINK_ICONS[id]) return <RailIcon name={LINK_ICONS[id]} size={size} />;
  const group = NAV_GROUPS.find((g) => g.items.some((item) => item.id === id));
  const item = group?.items.find((entry) => entry.id === id);
  if (!group || !item) return null;
  const Icon = item.icon;
  return <Icon width={size} height={size} color={railColour(RAIL_ICONS[group.id] ?? 'puzzles')} className="shrink-0" aria-hidden="true" />;
}
