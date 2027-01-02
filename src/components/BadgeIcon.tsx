import type { CSSProperties } from 'react';
import type { BadgeGroup } from '../utils/badges';
import { Lock } from './icons';
import { Sign, tilePaint, type GlyphName } from './RailIcons';

/** The signs of the menu, where the group is a part of the site. */
const SIGNS: Record<BadgeGroup, GlyphName> = {
  puzzles: 'puzzles',
  woodpecker: 'woodpecker',
  streak: 'streak',
  daily: 'review',
  level: 'tactics',
  training: 'goal',
  blindfold: 'training',
  endgames: 'endgameTrainer',
  openings: 'openings',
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

/** A round medal in the look of the tiles of the menu. */
export default function BadgeIcon({ group, earned, size = 56 }: { group: BadgeGroup; earned: boolean; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0" aria-hidden="true">
      <span
        className={`tile tile-round ${earned ? '' : 'tile-off'}`}
        style={{ '--tile': `${size}px`, background: earned ? tilePaint(BADGE_COLORS[group]) : undefined } as CSSProperties}
      >
        <Sign name={SIGNS[group]} />
      </span>
      {!earned && (
        <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[#0d0d0d] border border-white/15 p-[3px]">
          <Lock className="w-3 h-3 text-white/60" />
        </span>
      )}
    </span>
  );
}
