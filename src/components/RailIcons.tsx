// The icons of the menu (Sidebar.tsx), of the cards of the pages behind it, of Home and Statistics: thin lines in a colour, and the same colour
// softly inside. Every icon has one colour of its own, the same one everywhere; the amber of the crown belongs to Premium alone.
// The shapes are in iconPaths.ts (the About page names their makers); the woodpecker, "??", "e4" and the chess clock are our own.
// How a layer is painted is in index.css (.sign). The small icons of the buttons are in icons.tsx, the medals in BadgeIcon.tsx.
import type { CSSProperties, ReactNode } from 'react';
import { LINED_SHAPES, PIECE_SHAPES, type Shape } from './iconPaths';

/** The soft layer, and the lines over it. */
const lined = ([soft, line]: readonly [string, string]): ReactNode => (
  <g transform="scale(2)">
    <path className="sign-soft" d={soft} />
    <path className="sign-line" d={line} />
  </g>
);

/** A full shape, softly filled, with a line around it as thick as the lines of the others. `size`: how much of the 512 it takes. */
function outlined([w, h, d]: Shape, size = 400, x = 256, y = 256): ReactNode {
  const scale = size / Math.max(w, h);
  return (
    <g transform={`translate(${x - (w * scale) / 2} ${y - (h * scale) / 2}) scale(${scale})`}>
      <path className="sign-soft sign-edge" strokeWidth={32 / scale} fillRule="evenodd" d={d} />
    </g>
  );
}

const OWN = {
  // A king with a 2 beside it: mate in 2.
  mate: (
    <>
      {outlined(PIECE_SHAPES.king, 372, 196, 250)}
      {/* The dark edge keeps it apart from the king. */}
      <path className="sign-line" stroke="#0d0d0d" strokeWidth={40} paintOrder="stroke" strokeLinejoin="round" transform="translate(-52 -2) scale(1.01)" d="M372 330c0-52 36-84 88-84 50 0 86 30 86 76 0 32-18 56-48 82l-40 34h92v62H372v-56l78-70c20-18 30-30 30-46 0-14-9-22-22-22-15 0-24 9-24 24z" />
    </>
  ),
  // The head of a woodpecker: the crest blown back, the long beak.
  woodpecker: outlined([24, 24, 'M12.6 6.6C11.4 3.5 7.9 1.3 2.2 1.1c1.9 1.2 2.9 2.2 3.3 3.3-2-.2-3.7.1-5.1 1 2 .2 3.3.8 3.9 1.9C3 8.9 2.5 10.9 2.5 13.3c0 4.3-.7 6.7-2 9.6h11.7c.5-3 1.200-4.9 1.9-6.6L23.9 12.200 14.7 10c-.4-1.4-1.100-2.6-2.100-3.4zM10.200 9.200a1.4 1.4 0 1 0 0 2.800 1.4 1.4 0 0 0 0-2.800z'], 424),
  // "??", the sign of a blunder in chess books
  blunder: <path className="sign-line" d="M160.7 323.4H67.4V310.5Q67.4 288.9 76 272.2Q84.5 255.5 111.9 229.7L128.4 214.4Q143.1 200.7 149.9 188.6Q156.8 176.5 156.8 164.4Q156.8 146 144.4 135.6Q132 125.2 109.8 125.2Q88.9 125.2 64.6 134Q40.3 142.8 14 160.2V77.6Q45.2 66.5 71.1 61.3Q96.9 56 120.9 56Q183.9 56 216.9 82.2Q250 108.4 250 158.6Q250 184.4 239.9 204.8Q229.9 225.2 205.6 248.6L189.1 263.6Q171.5 279.9 166.1 289.8Q160.7 299.7 160.7 311.5ZM67.4 362.3H160.7V456H67.4ZM408.7 323.4H315.4V310.5Q315.4 288.9 324 272.2Q332.5 255.5 359.9 229.7L376.4 214.4Q391.1 200.7 397.9 188.6Q404.8 176.5 404.8 164.4Q404.8 146 392.4 135.6Q380 125.2 357.8 125.2Q336.9 125.2 312.6 134Q288.3 142.8 262 160.2V77.6Q293.2 66.5 319.1 61.3Q344.9 56 368.9 56Q431.9 56 464.9 82.2Q498 108.4 498 158.6Q498 184.4 487.9 204.8Q477.9 225.2 453.6 248.6L437.1 263.6Q419.5 279.9 414.1 289.8Q408.7 299.7 408.7 311.5ZM315.4 362.3H408.7V456H315.4Z" />,
  // The name of a square
  coordinates: <path className="sign-line" fillRule="evenodd" transform="translate(-8 400) scale(.94)" d="M134 4C194 4 233 -22 245 -64L171 -75C166 -62 153 -55 136 -55C112 -55 97 -69 96 -98H249V-117C249 -192 203 -238 132 -238C59 -238 13 -189 13 -117C13 -41 59 4 134 4ZM96 -144C99 -166 111 -178 133 -178C154 -178 166 -166 169 -144ZM278 -49H430V0H512V-49H548V-115H512V-313H404L278 -115ZM433 -115H362V-117L430 -225H433Z" />,
  // The two dials of a chess clock, one button pressed down
  clock: (
    <>
      <path className="sign-soft sign-edge" strokeWidth={32} d="M72 150h368a32 32 0 0 1 32 32v196a32 32 0 0 1-32 32H72a32 32 0 0 1-32-32V182a32 32 0 0 1 32-32z" />
      <path className="sign-edge" strokeWidth={32} strokeLinecap="round" fill="none" d="M104 100h84M324 120h84M146 104v40M366 124v20" />
      <path className="sign-dial sign-edge" strokeWidth={28} d="M152 212a68 68 0 1 0 0 136 68 68 0 0 0 0-136zM360 212a68 68 0 1 0 0 136 68 68 0 0 0 0-136z" />
      <path className="sign-edge" strokeWidth={24} strokeLinecap="round" fill="none" d="M152 246v36l22 18M360 246v36l-22 18" />
    </>
  ),
  endgameTrainer: outlined(PIECE_SHAPES.rook),
  // The theory of the endgames has the sign of their trainer.
  endgames: outlined(PIECE_SHAPES.rook),
  openings: outlined(PIECE_SHAPES.knight),
  memory: outlined(PIECE_SHAPES.pawn),
  queens: outlined(PIECE_SHAPES.queen, 416),
} satisfies Record<string, ReactNode>;

export type GlyphName = keyof typeof OWN | keyof typeof LINED_SHAPES;
export type RailIconName = 'home' | 'games' | 'analysis' | 'mate' | 'woodpecker' | 'puzzles' | 'training' | 'endgameTrainer' | 'openings' | 'tools' | 'premium';

/** Neighbours in the menu and on one page differ. */
const COLOURS: Record<GlyphName, string> = {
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

/** The colour of an icon, also for what stands around it: the frame of its card, the mark of the open page. */
export function glyphColour(name: GlyphName): string {
  return COLOURS[name];
}

/** Any icon of the set. */
export function Glyph({ name, size = 36 }: { name: GlyphName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="sign shrink-0" style={{ '--sign': COLOURS[name] } as CSSProperties}>
      {name in OWN ? OWN[name as keyof typeof OWN] : lined(LINED_SHAPES[name as keyof typeof LINED_SHAPES])}
    </svg>
  );
}

/** The icon of an entry of the menu. The page you are on is marked by the frame around it, not by the icon. */
export function RailIcon({ name, size = 36 }: { name: RailIconName; size?: number }) {
  return <Glyph name={name} size={size} />;
}
