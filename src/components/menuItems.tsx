// The entries of the menu, the pages that list them (src/pages/HubPage.tsx) and their icons. Apart from Sidebar.tsx, so that a page
// (Home, Statistics) can use them without the menu itself.
import { Glyph, RailIcon, railColour, type GlyphName, type RailIconName } from './RailIcons';

export interface NavItem {
  id: string;
  href: string;
  label: string;
  /** One line on the card of the page: what you do there. */
  text: string;
  icon: GlyphName;
}

/** An entry of the menu that opens a page with cards, one for each of its trainings. */
export interface NavGroup {
  id: string;
  /** The page with the cards. */
  href: string;
  label: string;
  /** Under the heading of that page. */
  intro: string;
  icon: RailIconName;
  items: NavItem[];
}

// Every page is a normal link; the server serves the same app for all paths. Home has no entry: the logo leads there.

/** Review Mistakes is not in the menu: it is the button beside the level in the top bar (ReviewButton), with the count due. */
export const REVIEW_ITEM: NavItem = { id: 'review', href: '/review', label: 'Review Mistakes', text: 'The puzzles you missed come back', icon: 'review' };

/** Two entries that are pages themselves: the puzzles of the reels and what you missed in your own games. */
const MATE_ITEM: NavItem = { id: 'mate-in-2', href: '/mate-in-2', label: 'Mate in 2 - Extreme', text: 'The puzzles from our reels', icon: 'mate' };
const GAMES_ITEM: NavItem = { id: 'games', href: '/games', label: 'From Your Games', text: 'The chances you missed, as puzzles', icon: 'games' };

/** The groups in the order of the menu. The first card of Puzzles is the one to learn with. */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'puzzles',
    href: '/puzzles',
    label: 'Puzzles',
    intro: 'Learn the patterns with Woodpecker, then test them.',
    icon: 'puzzles',
    items: [
      { id: 'woodpecker', href: '/woodpecker', label: 'Woodpecker Method', text: 'Solve one set again and again, faster each time, until you see the tactics at a glance.', icon: 'woodpecker' },
      { id: 'streak', href: '/streak', label: 'Puzzle Streak', text: 'One mistake ends it', icon: 'streak' },
      { id: 'survival', href: '/survival', label: 'Puzzle Survival', text: 'Three lives, no clock', icon: 'survival' },
      { id: 'sprint', href: '/sprint', label: 'Puzzle Sprint', text: 'Race the clock', icon: 'sprint' },
    ],
  },
  {
    id: 'training',
    href: '/blindfold',
    label: 'Blindfold',
    intro: 'Learn to see the board in your head, one step at a time.',
    icon: 'training',
    items: [
      { id: 'blindfold-drills', href: '/blindfold/drills', label: 'Blindfold Drills', text: 'Short exercises for your board vision', icon: 'drills' },
      { id: 'blindfold', href: '/blindfold/tactics', label: 'Blindfold Tactics', text: 'Memorize the position. The pieces vanish. Find the mate.', icon: 'blindfold' },
      { id: 'coordinates', href: '/coordinates', label: 'Coordinate Training', text: 'Know every square', icon: 'coordinates' },
      { id: 'blindfold-play', href: '/blindfold/play', label: 'Blindfold vs Computer', text: 'A whole game, the pieces hidden', icon: 'computer' },
    ],
  },
  {
    id: 'tools',
    href: '/tools',
    label: 'Tools',
    intro: 'Check any position, and train openings and endgames.',
    icon: 'tools',
    items: [
      { id: 'opening-trainer', href: '/opening-trainer', label: 'Openings Trainer', text: 'Play your lines from memory', icon: 'openingTrainer' },
      { id: 'endgame-trainer', href: '/endgame-trainer', label: 'Endgame Trainer', text: 'Win or hold them against the computer', icon: 'endgameTrainer' },
      { id: 'analysis', href: '/analysis', label: 'Board Analysis', text: 'Play moves and check them with Stockfish', icon: 'analysis' },
      { id: 'editor', href: '/editor', label: 'Board Editor', text: 'Set up any position', icon: 'editor' },
    ],
  },
  {
    id: 'library',
    href: '/library',
    label: 'Library',
    intro: 'Short lessons and the best games of the champions.',
    icon: 'learn',
    items: [
      { id: 'openings', href: '/openings', label: 'Openings Theory', text: 'The ideas behind the openings', icon: 'openings' },
      { id: 'endgames', href: '/endgames', label: 'Endgames Theory', text: 'The endgames you must know', icon: 'endgames' },
      { id: 'tactics', href: '/tactics', label: 'Chess Motifs', text: 'Forks, pins and the other tactics', icon: 'tactics' },
      { id: 'legends', href: '/world-champions', label: 'World Champions', text: 'Their best games', icon: 'legends' },
    ],
  },
];

export type MenuEntry = { id: string; href: string; label: string; icon: RailIconName; items?: NavItem[] };

/** The entry of a page with cards. Woodpecker is a card of Puzzles too, but on its page only its own entry is marked. */
function groupEntry(groupId: string): MenuEntry {
  const { id, href, label, icon, items } = groupById(groupId);
  return { id, href, label, icon, items: items.filter((item) => item.id !== 'woodpecker') };
}

/** The menu itself, in its order, on the rail of big screens and in the tabs of small ones. Every entry opens a page. */
export const MENU: MenuEntry[] = [
  { id: 'mate', href: '/mate-in-2', label: 'Mate in 2', icon: 'mate' },
  { id: 'woodpecker', href: '/woodpecker', label: 'Woodpecker', icon: 'woodpecker' },
  groupEntry('training'),
  groupEntry('puzzles'),
  { id: 'games', href: '/games', label: 'Your Games', icon: 'games' },
  groupEntry('tools'),
  groupEntry('library'),
  { id: 'premium', href: '/pricing', label: 'Premium', icon: 'premium' },
];

/** Whether the open page is the one of this entry, one of the pages on its cards, or a page under one of those (/tactics/fork). */
export function isHere(entry: Pick<MenuEntry, 'href' | 'items'>, path: string): boolean {
  if (path === entry.href) return true;
  return Boolean(entry.items) && [entry.href, ...entry.items!.map((item) => item.href)].some((href) => path === href || path.startsWith(`${href}/`));
}

export function groupById(id: string): NavGroup {
  return NAV_GROUPS.find((group) => group.id === id)!;
}

const [WOODPECKER_ITEM, ...PUZZLE_ITEMS] = groupById('puzzles').items;

/** The training modes with results on the Statistics page, in menu order. */
export const MODE_ITEMS: NavItem[] = [MATE_ITEM, WOODPECKER_ITEM, ...groupById('training').items, ...PUZZLE_ITEMS, GAMES_ITEM, REVIEW_ITEM];

/** The icon of a page, the same on its card, on Home and on the Statistics page, in the colour of its entry in the menu. */
export function MenuIcon({ id, size = 30 }: { id: string; size?: number }) {
  if (id === MATE_ITEM.id) return <RailIcon name="mate" size={size} />;
  if (id === GAMES_ITEM.id) return <RailIcon name="games" size={size} />;
  // Review Mistakes has no place in the menu: the colour of its button in the top bar.
  if (id === REVIEW_ITEM.id) return <Glyph name={REVIEW_ITEM.icon} colour="#ffffff" size={size} />;
  // A group itself (the Library card on Home).
  const whole = NAV_GROUPS.find((g) => g.id === id);
  if (whole) return <RailIcon name={whole.icon} size={size} />;
  const group = NAV_GROUPS.find((g) => g.items.some((item) => item.id === id));
  const item = group?.items.find((entry) => entry.id === id);
  return group && item ? <Glyph name={item.icon} colour={railColour(group.icon)} size={size} /> : null;
}
