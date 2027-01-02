// Writes src/components/iconPaths.ts: the shapes of all icons of the site, taken from three free packs.
//   npm i --no-save @iconify-json/ph @iconify-json/fa6-solid && node scripts/build-icons.mjs
// Phosphor Icons (MIT), chess pieces of Font Awesome Free (CC BY 4.0). The About page names them.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const require = createRequire(process.env.ICONS_FROM ? `${process.env.ICONS_FROM}/x.js` : import.meta.url);
const pack = (name) => require(`@iconify-json/${name}/icons.json`);
const packs = { ph: pack('ph'), fa: pack('fa6-solid') };

function shape(from) {
  const [name, icon] = from.split(':');
  const p = packs[name];
  const found = p.icons[icon];
  if (!found) throw new Error(`No icon ${from}`);
  const d = [...found.body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join('');
  if (/<(circle|rect|g[^>]*transform)/.test(found.body)) throw new Error(`${from} is not made of paths alone`);
  return [found.width ?? p.width ?? 16, found.height ?? p.height ?? 16, d];
}

/** A soft shape under lines: the two layers of a duotone icon of Phosphor. */
function layers(icon) {
  const body = packs.ph.icons[`${icon}-duotone`].body;
  const paths = [...body.matchAll(/<path[^>]*>/g)].map(([tag]) => [/ opacity=/.test(tag), tag.match(/ d="([^"]+)"/)[1]]);
  if (!paths.some(([soft]) => soft)) throw new Error(`${icon} has one layer`);
  return [true, false].map((wanted) => paths.filter(([soft]) => soft === wanted).map(([, d]) => d).join(''));
}

/** The icons of the menu and the cards (RailIcons.tsx). */
const LINED = {
  home: 'house', games: 'magnifying-glass', analysis: 'microscope', puzzles: 'puzzle-piece', training: 'eye-slash', tools: 'toolbox',
  premium: 'crown', streak: 'fire', survival: 'heartbeat', rated: 'ranking', eval: 'scales', cards: 'cards', sprint: 'timer',
  blindfold: 'eye-closed', drills: 'brain', computer: 'robot', editor: 'checkerboard', tactics: 'lightning', legends: 'trophy',
  review: 'calendar-check', tour: 'horse',
};

/** The chess pieces, outlined by RailIcons.tsx itself. */
const PIECES = { king: 'chess-king', queen: 'chess-queen', rook: 'chess-rook', knight: 'chess-knight', pawn: 'chess-pawn' };

/** White on the medals (BadgeIcon.tsx). */
const MEDALS = {
  puzzles: 'puzzle-piece-fill', streak: 'fire-fill', daily: 'calendar-check-fill', level: 'lightning-fill', training: 'target-bold', blindfold: 'eye-slash-fill',
};

/** In buttons and lines of text (icons.tsx). */
const SMALL = {
  AlertCircle: 'warning-circle-fill', ArrowLeft: 'arrow-left-bold', ArrowRight: 'arrow-right-bold', Award: 'medal-fill',
  BookOpen: 'book-open-fill', Bookmark: 'bookmark-simple-fill', Bot: 'robot-fill', Brain: 'brain-fill',
  CalendarCheck: 'calendar-check-fill', CalendarClock: 'calendar-dots-fill', CalendarDays: 'calendar-dots-fill', Camera: 'camera-fill',
  ChartColumn: 'chart-bar-fill', Check: 'check-bold', CheckCircle2: 'check-circle-fill', ChevronDown: 'caret-down-bold',
  ChevronFirst: 'caret-line-left-bold', ChevronLast: 'caret-line-right-bold', ChevronLeft: 'caret-left-bold', ChevronRight: 'caret-right-bold',
  ChevronsLeft: 'caret-double-left-bold', ChevronsRight: 'caret-double-right-bold', Clock: 'clock-fill', Copy: 'copy-bold', Cpu: 'cpu-fill',
  Crown: 'crown-fill', Download: 'download-simple-bold', Eraser: 'eraser-fill', ExternalLink: 'arrow-square-out-bold', Eye: 'eye-fill',
  EyeOff: 'eye-slash-fill', Flag: 'flag-fill', Flame: 'fire-fill', FlipVertical2: 'arrows-down-up-bold', Globe: 'globe-bold', Hand: 'hand-grabbing-fill',
  Heart: 'heart-fill', HeartEmpty: 'heart-bold', HelpCircle: 'question-fill', History: 'clock-counter-clockwise-bold', Lightbulb: 'lightbulb-fill',
  Lock: 'lock-simple-fill', LogIn: 'sign-in-bold', LogOut: 'sign-out-bold', Mail: 'envelope-simple-fill', Microscope: 'microscope-fill',
  Minus: 'minus-bold', Pause: 'pause-fill', Pencil: 'pencil-simple-fill', PencilLine: 'note-pencil-fill', Play: 'play-fill', Plus: 'plus-bold',
  Puzzle: 'puzzle-piece-fill', Repeat: 'repeat-bold', RotateCcw: 'arrow-counter-clockwise-bold', Search: 'magnifying-glass-bold',
  Settings: 'gear-six-bold', Share2: 'share-network-fill', Sparkles: 'sparkle-fill', Target: 'target-bold',
  Trash2: 'trash-fill', TrendingDown: 'trend-down-bold', TrendingUp: 'trend-up-bold', Trophy: 'trophy-fill', Undo2: 'arrow-u-up-left-bold',
  UserPlus: 'user-plus-fill', UserRound: 'user-bold', Volume1: 'speaker-low-fill', Volume2: 'speaker-high-fill', VolumeX: 'speaker-x-fill',
  X: 'x-bold', XCircle: 'x-circle-fill', Zap: 'lightning-fill',
};

const rows = (map, from) => Object.entries(map).map(([name, icon]) => `  ${name}: ${JSON.stringify(from(icon))},`).join('\n');
writeFileSync(
  new URL('../src/components/iconPaths.ts', import.meta.url),
  `// Made by scripts/build-icons.mjs; do not edit by hand.
// Phosphor Icons, Copyright (c) 2020 Phosphor Icons, MIT License (https://phosphoricons.com)
// Chess pieces: Font Awesome Free by Fonticons, Inc., CC BY 4.0 (https://fontawesome.com)

/** Width and height of the drawing, and its path. */
export type Shape = readonly [number, number, string];

/** All of 256 by 256: the soft shape and the lines over it. */
export const LINED_SHAPES = {
${rows(LINED, layers)}
} satisfies Record<string, readonly [string, string]>;

export const PIECE_SHAPES = {
${rows(PIECES, (icon) => shape(`fa:${icon}`))}
} satisfies Record<string, Shape>;

/** All of 256 by 256. */
export const MEDAL_SHAPES = {
${rows(MEDALS, (icon) => shape(`ph:${icon}`)[2])}
} satisfies Record<string, string>;

/** All of 256 by 256. */
export const SMALL_SHAPES = {
${rows(SMALL, (icon) => shape(`ph:${icon}`)[2])}
} satisfies Record<string, string>;
`,
);
