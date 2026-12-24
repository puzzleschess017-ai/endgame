// The big icons of the menu rail on big screens (src/components/Sidebar.tsx): one per group, all in one style.
import type { ReactNode } from 'react';

export type RailIconName = 'home' | 'games' | 'mate' | 'woodpecker' | 'puzzles' | 'training' | 'tools' | 'library' | 'premium';

const ICONS: Record<RailIconName, { top: string; bottom: string; body: ReactNode }> = {
  home: { top: '#2dd4bf', bottom: '#0f766e', body: <path d="M12 3 2.5 11h2.5v9.5h5.5v-6h3v6H19V11h2.5z" /> },
  // A pawn under a magnifying glass: what you missed in your own games.
  games: {
    top: '#ddd6fe',
    bottom: '#a78bfa',
    body: (
      <>
        <path fillRule="evenodd" d="M10 1.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zm0 2.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" />
        <path d="m15 16.8 1.8-1.8 5.6 5.6a1.27 1.27 0 0 1-1.8 1.8z" />
        <circle cx="10" cy="7.4" r="1.75" />
        <path d="M8.9 9h2.2c.1 1.5.6 2.4 1.7 3.2v1.3H7.2v-1.3C8.3 11.4 8.8 10.5 8.9 9z" />
      </>
    ),
  },
  // A king with a 2 beside it: mate in 2.
  mate: {
    top: '#fecaca',
    bottom: '#f87171',
    body: (
      <>
        <g transform="translate(-1.2) scale(.92)">
          <path d="M8.1 1h1.8v1.5h1.6v1.7H9.9v1.5H8.1V4.2H6.5V2.5h1.6z" />
          <path d="M9 7.6c1.7-2 6.8-1.8 6.8 2.1 0 2.3-1.7 3.9-2.8 6H5c-1.1-2.1-2.8-3.7-2.8-6C2.2 5.8 7.3 5.6 9 7.6z" />
          <path d="M4.3 16.8h9.4v1.7H4.3z" />
          <path d="M3.3 19.6h9.2v2.5H2.4v-1.6a.9.9 0 0 1 .9-.9z" />
        </g>
        <path
          fillRule="evenodd"
          d="M18.3 11.6a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zm-2.1 8.9v-1.3l2.1-1.9c.7-.6.9-.9.9-1.3 0-.4-.3-.7-.8-.7-.5 0-.8.3-.9.8h-1.5c.1-1.4 1.1-2.2 2.5-2.2 1.4 0 2.3.8 2.3 2 0 .9-.4 1.4-1.3 2.2l-1.1 1h2.5v1.4z"
        />
      </>
    ),
  },
  // The head of a woodpecker: a crest and a long beak.
  woodpecker: {
    top: '#bae6fd',
    bottom: '#38bdf8',
    body: (
      <path
        fillRule="evenodd"
        d="M4.2 22.5c0-3.6.5-6.3 1.5-8.6-.6-1-.9-2.1-.9-3.3L1.5 9.3l3.7-1.5L2 4l4.9 1.2L7 1.2l3.6 2.9c3 0 5.3 1.7 6.2 4.3l6.7 2.2-6.8 1.7c-.7 1.8-1.7 3.2-1.8 5.1 0 1.7.3 3.4.8 5.1zM12 7.3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"
      />
    ),
  },
  puzzles: {
    top: '#fdba74',
    bottom: '#ea580c',
    body: (
      <path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z" />
    ),
  },
  // Sunglasses: the blindfold drills.
  training: {
    top: '#c4b5fd',
    bottom: '#7c3aed',
    body: (
      <>
        <path d="M1.5 9.2h21v1.6h-1.3c-.3 3.6-1.9 5.4-4.6 5.4-2.6 0-4-1.7-4.4-4.6h-.4c-.4 2.9-1.8 4.6-4.4 4.6-2.7 0-4.3-1.8-4.6-5.4H1.5z" />
        <path d="M1.5 9.2 3.5 5.5l1.2.5-1.6 3.2zM22.5 9.2l-2-3.7-1.2.5 1.6 3.2z" />
      </>
    ),
  },
  tools: {
    top: '#93c5fd',
    bottom: '#2563eb',
    body: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  },
  library: {
    top: '#fde68a',
    bottom: '#d97706',
    body: (
      <>
        <rect x="3" y="4" width="4.5" height="16.5" rx="1" />
        <rect x="8.5" y="2.5" width="4.5" height="18" rx="1" />
        <rect x="14.2" y="4.6" width="4.5" height="16.4" rx="1" transform="rotate(-14 16.4 12.8)" />
      </>
    ),
  },
  premium: { top: '#fde047', bottom: '#ca8a04', body: <path d="M2.5 8.5 7.5 12l4.5-7 4.5 7 5-3.5-2 11h-15z" /> },
};

/** The entries that open a page have a colour of their own; the ones that open a panel are grey. */
const OWN_COLOUR: Partial<Record<RailIconName, string>> = { games: '#c4b5fd', mate: '#ff9a8b', woodpecker: '#7dd3fc', premium: '#fbbf24' };

/**
 * One style for the whole menu: a solid grey icon that turns green when you point at it (index.css, .rail-item:hover)
 * and stays green for the page you are on, except for the ones with their own colour.
 */
export function RailIcon({ name, size = 32, active = false }: { name: RailIconName; size?: number; active?: boolean }) {
  const own = OWN_COLOUR[name];
  const colour = own ?? (active ? '#39ff88' : 'currentColor');
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0" data-active={active || undefined} data-own={own ? true : undefined}>
      <g fill={colour}>{ICONS[name].body}</g>
    </svg>
  );
}
