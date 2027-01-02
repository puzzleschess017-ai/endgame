import type { CSSProperties, ReactNode } from 'react';
import type { BadgeGroup } from '../utils/badges';
import { Lock } from './icons';
import { MEDAL_SHAPES, PIECE_SHAPES } from './iconPaths';

const shape = (d: string) => <path transform="scale(2)" d={d} />;

/** White on the medal; the signs of the menu, where the group is a part of the site. */
const SIGNS: Record<BadgeGroup, ReactNode> = {
  puzzles: shape(MEDAL_SHAPES.puzzles),
  woodpecker: (
    <path
      transform="scale(21.33)"
      fillRule="evenodd"
      d="M12.6 6.6C11.4 3.5 7.9 1.3 2.2 1.1c1.9 1.2 2.9 2.2 3.3 3.3-2-.2-3.7.1-5.1 1 2 .2 3.3.8 3.9 1.9C3 8.9 2.5 10.9 2.5 13.3c0 4.3-.7 6.7-2 9.6h11.7c.5-3 1.200-4.9 1.9-6.6L23.9 12.200 14.7 10c-.4-1.4-1.100-2.6-2.100-3.4zM10.200 9.200a1.4 1.4 0 1 0 0 2.800 1.4 1.4 0 0 0 0-2.800z"
    />
  ),
  streak: shape(MEDAL_SHAPES.streak),
  daily: shape(MEDAL_SHAPES.daily),
  level: shape(MEDAL_SHAPES.level),
  training: shape(MEDAL_SHAPES.training),
  blindfold: shape(MEDAL_SHAPES.blindfold),
  endgames: <path transform="translate(32 0)" d={PIECE_SHAPES.rook[2]} />,
  openings: <path transform="translate(32 0)" d={PIECE_SHAPES.knight[2]} />,
};

/** Every group has its own colour; a badge not earned yet is grey with a small lock. */
export const BADGE_COLORS: Record<BadgeGroup, string> = {
  puzzles: '#39ff88',
  woodpecker: '#f87171',
  streak: '#fb923c',
  daily: '#38bdf8',
  level: '#fbbf24',
  training: '#2dd4bf',
  blindfold: '#c084fc',
  endgames: '#f472b6',
  openings: '#818cf8',
};

/** The colour lit from above: light at the top, full in the middle, deep at the bottom. Dark enough for a white sign, on yellow and lime too. */
function tilePaint(colour: string): string {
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

/** A round medal. */
export default function BadgeIcon({ group, earned, size = 56 }: { group: BadgeGroup; earned: boolean; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0" aria-hidden="true">
      <span
        className={`tile ${earned ? '' : 'tile-off'}`}
        style={{ '--tile': `${size}px`, background: earned ? tilePaint(BADGE_COLORS[group]) : undefined } as CSSProperties}
      >
        <svg viewBox="0 0 512 512" fill="#fff">{SIGNS[group]}</svg>
      </span>
      {!earned && (
        <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[#0d0d0d] border border-white/15 p-[3px]">
          <Lock className="w-3 h-3 text-white/60" />
        </span>
      )}
    </span>
  );
}
