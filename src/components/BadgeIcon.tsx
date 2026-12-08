import { Bird, CalendarCheck, EyeOff, Flame, Lock, Puzzle, Target, TrendingUp } from 'lucide-react';
import type { BadgeGroup } from '../utils/badges';

const ICONS = {
  puzzles: Puzzle,
  woodpecker: Bird,
  streak: Flame,
  daily: CalendarCheck,
  rating: TrendingUp,
  training: Target,
  blindfold: EyeOff,
} satisfies Record<BadgeGroup, unknown>;

/** Each group of badges has its own colour; a badge not earned yet is grey with a small lock. */
export const BADGE_COLORS: Record<BadgeGroup, string> = {
  puzzles: '#39ff88',
  woodpecker: '#fbbf24',
  streak: '#fb7185',
  daily: '#38bdf8',
  rating: '#a78bfa',
  training: '#2dd4bf',
  blindfold: '#f472b6',
};

export default function BadgeIcon({ group, earned, size = 56 }: { group: BadgeGroup; earned: boolean; size?: number }) {
  const Icon = ICONS[group];
  const color = BADGE_COLORS[group];
  return (
    <span
      className="relative inline-flex items-center justify-center rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        background: earned ? `radial-gradient(circle at 30% 25%, ${color}55, ${color}1f 70%)` : 'rgba(255,255,255,0.05)',
        boxShadow: earned ? `inset 0 0 0 2px ${color}, 0 0 18px ${color}40` : 'inset 0 0 0 2px rgba(255,255,255,0.12)',
      }}
      aria-hidden="true"
    >
      <Icon style={{ width: size * 0.46, height: size * 0.46, color: earned ? color : 'rgba(255,255,255,0.3)' }} />
      {!earned && (
        <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[#101b2f] border border-white/15 p-[3px]">
          <Lock className="w-3 h-3 text-white/50" />
        </span>
      )}
    </span>
  );
}
