// Writes src/components/iconPaths.ts: the shapes of all icons of the site, taken from three free packs.
//   npm i --no-save @iconify-json/ph @iconify-json/fa6-solid @iconify-json/game-icons && node scripts/build-icons.mjs
// Phosphor Icons (MIT), chess pieces of Font Awesome Free (CC BY 4.0), game-icons.net (CC BY 3.0). The About page names them.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const require = createRequire(process.env.ICONS_FROM ? `${process.env.ICONS_FROM}/x.js` : import.meta.url);
const pack = (name) => require(`@iconify-json/${name}/icons.json`);
const packs = { ph: pack('ph'), fa: pack('fa6-solid'), gi: pack('game-icons') };

function shape(from) {
  const [name, icon] = from.split(':');
  const p = packs[name];
  const found = p.icons[icon];
  if (!found) throw new Error(`No icon ${from}`);
  const d = [...found.body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join('');
  if (/<(circle|rect|g[^>]*transform)/.test(found.body)) throw new Error(`${from} is not made of paths alone`);
  return [found.width ?? p.width ?? 16, found.height ?? p.height ?? 16, d];
}

/** On the coloured tiles (RailIcons.tsx). */
const TILES = {
  home: 'ph:house-fill', games: 'ph:magnifying-glass-bold', analysis: 'ph:microscope-fill', puzzles: 'ph:puzzle-piece-fill',
  training: 'ph:eye-slash-fill', endgameTrainer: 'fa:chess-rook', openings: 'fa:chess-knight', tools: 'ph:toolbox-fill',
  premium: 'ph:crown-fill', streak: 'ph:fire-fill', survival: 'ph:heartbeat-fill', rated: 'ph:chart-line-up-bold',
  eval: 'ph:scales-fill', memory: 'fa:chess-pawn', tour: 'gi:horse-head', queens: 'fa:chess-queen', cards: 'gi:card-random',
  sprint: 'ph:timer-fill', blindfold: 'ph:eye-closed-bold', drills: 'ph:brain-fill', computer: 'ph:robot-fill',
  editor: 'ph:checkerboard-fill', tactics: 'ph:lightning-fill', legends: 'ph:trophy-fill', review: 'ph:calendar-check-fill', goal: 'ph:target-bold', king: 'fa:chess-king',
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
// The horse and the cards: game-icons.net, CC BY 3.0 (https://game-icons.net)

/** Width and height of the drawing, and its path. */
export type Shape = readonly [number, number, string];

export const TILE_SHAPES = {
${rows(TILES, shape)}
} satisfies Record<string, Shape>;

/** All of 256 by 256. */
export const SMALL_SHAPES = {
${rows(SMALL, (icon) => shape(`ph:${icon}`)[2])}
} satisfies Record<string, string>;
`,
);
