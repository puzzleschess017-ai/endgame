// The entries of the menu, the pages that list them (src/pages/HubPage.tsx) and their icons. Apart from Sidebar.tsx, so that a page
// (Home, Statistics) can use them without the menu itself.
import { Glyph, RailIcon, glyphColour, type GlyphName, type RailIconName } from './RailIcons';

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
export const REVIEW_ITEM: NavItem = { id: 'review', href: '/review', label: 'Review Mistakes', text: 'Every puzzle you miss comes back: the next day, after 3 days and after a week.', icon: 'review' };

/** Five entries that are pages themselves (Woodpecker, the puzzles of the reels, the endgames, the openings), and Board Analysis with what you missed in your own games. */
const WOODPECKER_ITEM: NavItem = { id: 'woodpecker', href: '/woodpecker', label: 'Woodpecker Method', text: 'Solve one set again and again, faster each time, until you see the tactics at a glance.', icon: 'woodpecker' };
const MATE_ITEM: NavItem = { id: 'mate-in-2', href: '/mate-in-2', label: 'Mate in 2 - Extreme', text: 'Hard mates in 2, among them the ones from our Instagram reels.', icon: 'mate' };
const ENDGAME_ITEM: NavItem = { id: 'endgame-trainer', href: '/endgame-trainer', label: 'Endgame Trainer', text: 'Win or hold them against the computer', icon: 'endgameTrainer' };
const OPENING_ITEM: NavItem = { id: 'opening-trainer', href: '/opening-trainer', label: 'Opening Trainer', text: 'Play your lines from memory', icon: 'openings' };
/** The lessons: a link under the boards of their trainer (utils/theoryLinks.ts). */
const ENDGAME_THEORY: NavItem = { id: 'endgames', href: '/endgames', label: 'Endgame Theory', text: 'The endgames you must know', icon: 'endgames' };
const OPENING_THEORY: NavItem = { id: 'openings', href: '/openings', label: 'Opening Theory', text: 'The ideas behind the openings', icon: 'openings' };
const GAMES_ITEM: NavItem = { id: 'games', href: '/games', label: 'Your Games', text: 'Type your username on Lichess or Chess.com and solve the chances you missed.', icon: 'games' };
const ANALYSIS_ITEM: NavItem = { id: 'analysis', href: '/analysis', label: 'Board Analysis', text: 'Play moves and check them with Stockfish', icon: 'analysis' };

/** The pages with cards. Their order in the menu is that of MENU. */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'puzzles',
    href: '/puzzles',
    label: 'Challenges',
    intro: 'Solve puzzles and beat your best score.',
    icon: 'puzzles',
    items: [
      { id: 'rated-puzzles', href: '/rated-puzzles', label: 'Rated Puzzles', text: 'At your level: find your puzzle rating', icon: 'rated' },
      { id: 'streak', href: '/streak', label: 'Puzzle Streak', text: 'One mistake ends it', icon: 'streak' },
      { id: 'survival', href: '/survival', label: 'Puzzle Survival', text: 'Three lives, no clock', icon: 'survival' },
      { id: 'sprint', href: '/sprint', label: 'Puzzle Sprint', text: 'Race the clock', icon: 'sprint' },
      { id: 'spot-the-blunder', href: '/spot-the-blunder', label: 'Spot the Blunder', text: 'Two moves, and one of them loses', icon: 'blunder' },
      { id: 'chess-eval', href: '/chess-eval', label: 'Chess Eval', text: 'Who is better? Guess what Stockfish says', icon: 'eval' },
      { id: 'pawn-memory', href: '/pawn-memory', label: 'Pawn Memory', text: 'One more pawn to remember on every level', icon: 'memory' },
      { id: 'memory-cards', href: '/memory-cards', label: 'Memory Cards', text: 'Find the pairs of pieces, level by level', icon: 'cards' },
      { id: 'knights-tour', href: '/knights-tour', label: "Knight's Tour", text: 'Visit every square once', icon: 'tour' },
      { id: 'eight-queens', href: '/eight-queens', label: '8 Queens', text: 'None of them may attack another', icon: 'queens' },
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
    intro: 'Set up any position, time a game and read short lessons.',
    icon: 'tools',
    items: [
      { id: 'editor', href: '/editor', label: 'Board Editor', text: 'Set up any position', icon: 'editor' },
      { id: 'clock', href: '/chess-clock', label: 'Chess Clock', text: 'For a game over the board', icon: 'clock' },
      { id: 'tactics', href: '/tactics', label: 'Chess Tactics', text: 'Forks, pins and the other tactics', icon: 'tactics' },
      { id: 'legends', href: '/world-champions', label: 'World Champions', text: 'Their best games', icon: 'legends' },
    ],
  },
];

export type MenuEntry = { id: string; href: string; label: string; icon: RailIconName; items?: NavItem[] };

/** The entry of a page with cards. */
function groupEntry(groupId: string): MenuEntry {
  const { id, href, label, icon, items } = groupById(groupId);
  return { id, href, label, icon, items };
}

/** The menu itself, in its order, on the rail of big screens and in the tabs of small ones. Every entry opens a page:
 * first the training, then the runs for a score and the tools. Analyze is Board Analysis, high up because everybody has a game to
 * look at; Your Games belongs to it (a link on that page), and its search field is on Home. */
export const MENU: MenuEntry[] = [
  { id: 'woodpecker', href: '/woodpecker', label: 'Woodpecker', icon: 'woodpecker' },
  { id: 'mate', href: '/mate-in-2', label: 'Mate in 2', icon: 'mate' },
  { id: 'analyze', href: '/analysis', label: 'Analyze', icon: 'analysis', items: [GAMES_ITEM] },
  { id: 'endgames', href: '/endgame-trainer', label: 'Endgames', icon: 'endgameTrainer', items: [ENDGAME_THEORY] },
  { id: 'openings', href: '/opening-trainer', label: 'Openings', icon: 'openings', items: [OPENING_THEORY] },
  groupEntry('training'),
  groupEntry('puzzles'),
  groupEntry('tools'),
  { id: 'premium', href: '/pricing', label: 'Premium', icon: 'premium' },
];

/** A part of the site as the About page shows it: an entry of the menu, a line about it, and the pages on its cards. */
export interface SitePart extends Omit<NavItem, 'icon'> {
  items: NavItem[];
}

/** The whole site, from the menu itself: a page added there is on the About page too. */
export const SITE_PARTS: SitePart[] = [
  ...MENU.filter((entry) => entry.id !== 'premium').map((entry) => {
    const page = [WOODPECKER_ITEM, MATE_ITEM, ANALYSIS_ITEM, ENDGAME_ITEM, OPENING_ITEM].find((item) => item.href === entry.href);
    if (page) return { ...page, items: entry.items ?? [] };
    const { id, href, label, intro, items } = groupById(entry.id);
    return { id, href, label, text: intro, items };
  }),
  { ...REVIEW_ITEM, items: [] },
];

/** Whether the open page is the one of this entry, one of the pages on its cards, or a page under one of those (/tactics/fork). */
export function isHere(entry: Pick<MenuEntry, 'href' | 'items'>, path: string): boolean {
  if (path === entry.href) return true;
  return Boolean(entry.items) && [entry.href, ...entry.items!.map((item) => item.href)].some((href) => path === href || path.startsWith(`${href}/`));
}

export function groupById(id: string): NavGroup {
  return NAV_GROUPS.find((group) => group.id === id)!;
}

/** The training modes with results on the Statistics page, in menu order. */
export const MODE_ITEMS: NavItem[] = [WOODPECKER_ITEM, MATE_ITEM, ...groupById('training').items, ...groupById('puzzles').items, GAMES_ITEM, REVIEW_ITEM];

/** The icon of a page, the same on its card, on Home and on the Statistics page, in the same colour. */
export function MenuIcon({ id, size = 30 }: { id: string; size?: number }) {
  if (id === MATE_ITEM.id) return <RailIcon name="mate" size={size} />;
  if (id === WOODPECKER_ITEM.id) return <RailIcon name="woodpecker" size={size} />;
  if (id === ENDGAME_ITEM.id) return <RailIcon name="endgameTrainer" size={size} />;
  if (id === GAMES_ITEM.id) return <RailIcon name="games" size={size} />;
  if (id === REVIEW_ITEM.id) return <Glyph name={REVIEW_ITEM.icon} colour={glyphColour(REVIEW_ITEM.icon)} size={size} />;
  if (id === OPENING_ITEM.id) return <RailIcon name="openings" size={size} />;
  if (id === 'analyze' || id === ANALYSIS_ITEM.id) return <RailIcon name="analysis" size={size} />;
  const theory = [ENDGAME_THEORY, OPENING_THEORY].find((item) => item.id === id);
  if (theory) return <Glyph name={theory.icon} colour={glyphColour(theory.icon)} size={size} />;
  // A group itself.
  const whole = NAV_GROUPS.find((g) => g.id === id);
  if (whole) return <RailIcon name={whole.icon} size={size} />;
  const group = NAV_GROUPS.find((g) => g.items.some((item) => item.id === id));
  const item = group?.items.find((entry) => entry.id === id);
  return item ? <Glyph name={item.icon} colour={glyphColour(item.icon)} size={size} /> : null;
}
