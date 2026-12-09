// The big icons of the menu rail on big screens (src/components/Sidebar.tsx): one per group, all in one style.
import type { ReactNode } from 'react';

export type RailIconName = 'home' | 'play' | 'puzzles' | 'training' | 'tools' | 'library' | 'stats' | 'premium';

const ICONS: Record<RailIconName, { top: string; bottom: string; body: ReactNode }> = {
  home: { top: '#2dd4bf', bottom: '#0f766e', body: <path d="M12 3 2.5 11h2.5v9.5h5.5v-6h3v6H19V11h2.5z" /> },
  play: {
    top: '#86efac',
    bottom: '#16a34a',
    body: (
      <>
        <rect x="4" y="7" width="16" height="12" rx="4" />
        <rect x="11" y="2.5" width="2" height="4" rx="1" />
        <circle cx="12" cy="2.5" r="1.6" />
        <circle cx="9" cy="13" r="1.8" fill="#060c17" />
        <circle cx="15" cy="13" r="1.8" fill="#060c17" />
        <rect x="1.5" y="11" width="2" height="5" rx="1" />
        <rect x="20.5" y="11" width="2" height="5" rx="1" />
      </>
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
  stats: {
    top: '#7dd3fc',
    bottom: '#0284c7',
    body: (
      <>
        <rect x="3" y="13" width="4.5" height="8" rx="1.2" />
        <rect x="9.75" y="8" width="4.5" height="13" rx="1.2" />
        <rect x="16.5" y="3" width="4.5" height="18" rx="1.2" />
      </>
    ),
  },
  premium: { top: '#fde047', bottom: '#ca8a04', body: <path d="M2.5 8.5 7.5 12l4.5-7 4.5 7 5-3.5-2 11h-15z" /> },
};

/**
 * One style for the whole menu: a solid icon in the colour of its text (grey, white on hover), green for the page you are
 * on. Premium keeps its gold crown, the colour of Premium everywhere on the site.
 */
export function RailIcon({ name, size = 32, active = false }: { name: RailIconName; size?: number; active?: boolean }) {
  const colour = name === 'premium' ? '#fbbf24' : active ? '#39ff88' : 'currentColor';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0" data-active={active || undefined}>
      <g fill={colour}>{ICONS[name].body}</g>
    </svg>
  );
}
