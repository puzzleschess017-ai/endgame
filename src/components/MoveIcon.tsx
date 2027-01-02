// The marks of the moves in Board Analysis: a coloured circle with the sign chess players write after a move (!!, !, ?!, ?, ??), and a drawing
// for the ones that have no sign.
import type { ReactNode } from 'react';
import type { MoveRating } from '../utils/moveRating';

interface Look {
  color: string;
  label: string;
  sign?: string;
  draw?: ReactNode;
}

const line = { fill: 'none', stroke: '#fff', strokeWidth: 2.9, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const MOVE_LOOKS: Record<MoveRating, Look> = {
  brilliant: { color: '#12b5b0', label: 'Brilliant move', sign: '!!' },
  great: { color: '#3f86e0', label: 'Great move', sign: '!' },
  best: { color: '#23a94f', label: 'Best move', draw: <path fill="#fff" d="M12 4.6l2.2 4.7 5.1.6-3.8 3.5 1 5.1L12 16l-4.5 2.5 1-5.1-3.8-3.5 5.1-.6z" /> },
  excellent: { color: '#5aa83c', label: 'Excellent move', draw: <path {...line} d="M5.6 12.6l2.9 3 4.2-6.6M11.9 15.2l.5.4 5.6-7" /> },
  good: { color: '#7d9a55', label: 'Good move', draw: <path {...line} d="M7 12.6l3.4 3.4L17 8.6" /> },
  book: { color: '#a77b52', label: 'Book move', draw: <path fill="#fff" d="M11.3 8.1C9.8 7 7.6 6.7 5.4 7v9.6c2.2-.3 4.4 0 5.9 1.1zM12.7 8.1c1.5-1.1 3.7-1.4 5.9-1.1v9.6c-2.2-.3-4.4 0-5.9 1.1z" /> },
  inaccuracy: { color: '#e0a800', label: 'Inaccuracy', sign: '?!' },
  mistake: { color: '#e87722', label: 'Mistake', sign: '?' },
  miss: { color: '#e0567a', label: 'Missed chance', draw: <path {...line} d="M8 8l8 8M16 8l-8 8" /> },
  blunder: { color: '#d92c2c', label: 'Blunder', sign: '??' },
  forced: { color: '#7c8594', label: 'The only move', draw: <path {...line} d="M6.5 12h10M12.5 7.8l4.2 4.2-4.2 4.2" /> },
};

/** The colour of the mark, lit from above like the tiles of the menu. */
const lit = (color: string) => `linear-gradient(165deg, color-mix(in srgb, ${color} 76%, white), ${color} 50%, color-mix(in srgb, ${color} 74%, black))`;

export default function MoveIcon({ rating, className = 'w-4 h-4', title = true }: { rating: MoveRating; className?: string; /** Off where the name stands beside it. */ title?: boolean }) {
  const { color, label, sign, draw } = MOVE_LOOKS[rating];
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 rounded-full ${className}`} style={{ background: lit(color) }} role={title ? 'img' : undefined} aria-label={title ? label : undefined} aria-hidden={title ? undefined : true} data-rating={rating}>
      <circle cx="12" cy="12" r="11.2" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.3" />
      {sign ? (
        <text x="12" y="17.2" textAnchor="middle" fontSize="14.5" fontWeight="900" letterSpacing={sign.length > 1 ? '-0.8' : undefined} fill="#fff" fontFamily="'Inter Variable', Inter, system-ui, sans-serif" direction="ltr">
          {sign}
        </text>
      ) : (
        draw
      )}
    </svg>
  );
}

/** The mark on the board, at the corner of the square the piece went to. It stays inside the board at its edges. */
export function BoardMark({ rating, square, orientation }: { rating: MoveRating; square: string; orientation: 'white' | 'black' }) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const col = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 7 - rank : rank;
  const SIZE = 5.6;
  const left = Math.min(100 - SIZE - 0.3, (col + 1) * 12.5 - SIZE * 0.68);
  const top = Math.max(0.3, row * 12.5 - SIZE * 0.32);
  return (
    <span className="move-mark absolute z-[21] pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" style={{ left: `${left}%`, top: `${top}%`, width: `${SIZE}%`, height: `${SIZE}%` }} data-testid="board-mark">
      <MoveIcon rating={rating} className="block w-full h-full" />
    </span>
  );
}
