// The coloured icons of the site: a white sign on a tile, like the apps on a phone. The menu (Sidebar.tsx), the cards of the pages behind it,
// Home, Statistics and the badges. Every icon has one colour of its own, the same one everywhere on the site.
// The shapes are in iconPaths.ts (the About page names their makers); five are our own. The small icons of the buttons are in icons.tsx.
import type { CSSProperties, ReactNode } from 'react';
import { TILE_SHAPES, type Shape } from './iconPaths';

/** The entries of the menu. The amber of the crown belongs to Premium alone. */
const COLOURS = {
  home: '#60a5fa',
  games: '#38bdf8',
  analysis: '#a3e635',
  mate: '#a78bfa',
  woodpecker: '#f87171',
  puzzles: '#22d3ee',
  training: '#f472b6',
  endgameTrainer: '#fb923c',
  openings: '#4ade80',
  tools: '#2dd4bf',
  premium: '#fbbf24',
} as const;

export type RailIconName = keyof typeof COLOURS;

/** A sign in the middle of a drawing of 512 by 512. */
const sign = ([w, h, d]: Shape): ReactNode => {
  const scale = 512 / Math.max(w, h);
  return <path transform={`translate(${(512 - w * scale) / 2} ${(512 - h * scale) / 2}) scale(${scale})`} d={d} />;
};

const { king, ...SHAPES } = TILE_SHAPES;

const OWN = {
  // A king with a 2 beside it: mate in 2.
  mate: (
    <g transform="translate(0 22) scale(.915)">
      <path transform="translate(-6 20) scale(.92)" d={king[2]} />
      <path d="M372 330c0-52 36-84 88-84 50 0 86 30 86 76 0 32-18 56-48 82l-40 34h92v62H372v-56l78-70c20-18 30-30 30-46 0-14-9-22-22-22-15 0-24 9-24 24z" />
    </g>
  ),
  // The head of a woodpecker: the crest blown back, the long beak.
  woodpecker: (
    <path
      transform="scale(21.33)"
      fillRule="evenodd"
      d="M12.6 6.6C11.4 3.5 7.9 1.3 2.2 1.1c1.9 1.2 2.9 2.2 3.3 3.3-2-.2-3.7.1-5.1 1 2 .2 3.3.8 3.9 1.9C3 8.9 2.5 10.9 2.5 13.3c0 4.3-.7 6.7-2 9.6h11.7c.5-3 1.200-4.9 1.9-6.6L23.9 12.200 14.7 10c-.4-1.4-1.100-2.6-2.100-3.4zM10.200 9.200a1.4 1.4 0 1 0 0 2.800 1.4 1.4 0 0 0 0-2.800z"
    />
  ),
  // "??", the sign of a blunder in chess books
  blunder: <path d="M160.7 323.4H67.4V310.5Q67.4 288.9 76 272.2Q84.5 255.5 111.9 229.7L128.4 214.4Q143.1 200.7 149.9 188.6Q156.8 176.5 156.8 164.4Q156.8 146 144.4 135.6Q132 125.2 109.8 125.2Q88.9 125.2 64.6 134Q40.3 142.8 14 160.2V77.6Q45.2 66.5 71.1 61.3Q96.9 56 120.9 56Q183.9 56 216.9 82.2Q250 108.4 250 158.6Q250 184.4 239.9 204.8Q229.9 225.2 205.6 248.6L189.1 263.6Q171.5 279.9 166.1 289.8Q160.7 299.7 160.7 311.5ZM67.4 362.3H160.7V456H67.4ZM408.7 323.4H315.4V310.5Q315.4 288.9 324 272.2Q332.5 255.5 359.9 229.7L376.4 214.4Q391.1 200.7 397.9 188.6Q404.8 176.5 404.8 164.4Q404.8 146 392.4 135.6Q380 125.2 357.8 125.2Q336.9 125.2 312.6 134Q288.3 142.8 262 160.2V77.6Q293.2 66.5 319.1 61.3Q344.9 56 368.9 56Q431.9 56 464.9 82.2Q498 108.4 498 158.6Q498 184.4 487.9 204.8Q477.9 225.2 453.6 248.6L437.1 263.6Q419.5 279.9 414.1 289.8Q408.7 299.7 408.7 311.5ZM315.4 362.3H408.7V456H315.4Z" />,
  // The name of a square
  coordinates: (
    <path
      transform="translate(-10 404) scale(.95)"
      fillRule="evenodd"
      d="M134 4C194 4 233 -22 245 -64L171 -75C166 -62 153 -55 136 -55C112 -55 97 -69 96 -98H249V-117C249 -192 203 -238 132 -238C59 -238 13 -189 13 -117C13 -41 59 4 134 4ZM96 -144C99 -166 111 -178 133 -178C154 -178 166 -166 169 -144ZM278 -49H430V0H512V-49H548V-115H512V-313H404L278 -115ZM433 -115H362V-117L430 -225H433Z"
    />
  ),
  // The two dials of a chess clock, one button pressed down
  clock: <path fillRule="evenodd" d="M112 88h80v52h-80zm208 28h80v24h-80zM56 156h400a24 24 0 0 1 24 24v204a24 24 0 0 1-24 24h-8v32h-64v-32H128v32H64v-32h-8a24 24 0 0 1-24-24V180a24 24 0 0 1 24-24zm96 36a90 90 0 1 0 0 180 90 90 0 0 0 0-180zm208 0a90 90 0 1 0 0 180 90 90 0 0 0 0-180zM140 222h24v55l36 36-17 17-43-43zm208 0h24v65l-43 43-17-17 36-36z" />,
} satisfies Record<string, ReactNode>;

export type GlyphName = keyof typeof OWN | keyof typeof SHAPES | 'endgames';

function drawing(name: GlyphName): ReactNode {
  if (name in OWN) return OWN[name as keyof typeof OWN];
  // The theory of the endgames has the sign of their trainer.
  return sign(SHAPES[name === 'endgames' ? 'endgameTrainer' : (name as keyof typeof SHAPES)]);
}

/** The icons on the pages behind the menu. Neighbours on one page differ. */
const CARD_COLOURS: Partial<Record<GlyphName, string>> = {
  streak: '#fb923c',
  survival: '#f87171',
  sprint: '#60a5fa',
  rated: '#a78bfa',
  blunder: '#38bdf8',
  eval: '#a78bfa',
  memory: '#facc15',
  cards: '#f472b6',
  tour: '#4ade80',
  queens: '#2dd4bf',
  drills: '#c084fc',
  blindfold: '#f472b6',
  coordinates: '#60a5fa',
  computer: '#4ade80',
  editor: '#fb923c',
  tactics: '#4ade80',
  clock: '#60a5fa',
  legends: '#facc15',
  endgames: '#fb923c',
  review: '#f87171',
};

/** The colour of any icon of the set. */
export function glyphColour(name: GlyphName): string {
  return CARD_COLOURS[name] ?? (COLOURS as Partial<Record<GlyphName, string>>)[name] ?? '#ffffff';
}

export function railColour(name: RailIconName): string {
  return COLOURS[name];
}

/** The same colour lit from above: light at the top, full in the middle, deep at the bottom. Dark enough for a white sign, on yellow and lime too. */
export function tilePaint(colour: string): string {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  const turn = range === 0 ? 0 : max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  const hue = Math.round(turn * 60);
  // Yellow, lime and green look lighter to the eye than blue at the same number.
  const bright = hue >= 35 && hue <= 195 ? 9 : 0;
  // Gold and orange go to a deeper orange at the bottom, not to brown.
  const gold = hue >= 35 && hue < 60;
  const deep = gold ? 30 : hue < 35 ? hue - 8 : hue + 8;
  return `linear-gradient(165deg, hsl(${hue} 90% ${72 - bright}%), hsl(${hue} ${gold ? 88 : 68}% ${57 - bright}%) 48%, hsl(${deep} ${gold ? 85 : 66}% ${41 - (gold ? 0 : bright)}%))`;
}

/** The white sign alone, for a tile of another shape (BadgeIcon.tsx). */
export function Sign({ name }: { name: GlyphName }) {
  return (
    <svg viewBox="0 0 512 512" fill="#fff">
      {drawing(name)}
    </svg>
  );
}

/** Any icon of the set on its tile. */
export function Glyph({ name, size = 36 }: { name: GlyphName; size?: number }) {
  return (
    <span className="tile" style={{ '--tile': `${size}px`, background: tilePaint(glyphColour(name)) } as CSSProperties} aria-hidden="true">
      <Sign name={name} />
    </span>
  );
}

/** The icon of an entry of the menu. The page you are on is marked by the frame around it, not by the icon. */
export function RailIcon({ name, size = 36 }: { name: RailIconName; size?: number }) {
  return <Glyph name={name} size={size} />;
}
