import { useEffect, useRef, useState } from 'react';
import type { BoardTheme } from '../types';
import { BOARD_FRAME_CLASS, BOARD_THEMES, snapBoardSize } from '../utils/appearance';
import { FILES, RANKS, isDarkSquare } from '../utils/coordinates';

export type SquareMark = 'correct' | 'wrong' | 'missed' | 'visited' | 'here' | 'attacked';
export type SmallBoardSize = 4 | 5 | 6 | 7 | 8;

interface CoordinateBoardProps {
  orientation: 'white' | 'black';
  theme: BoardTheme;
  /** Overlay per square, e.g. { e4: 'correct' }. */
  marks: Partial<Record<string, SquareMark>>;
  /** When set, every square is a button that reports its name. */
  onSquareClick?: (square: string) => void;
  /** Pieces on the board: the address of the image per square. */
  pieces?: Partial<Record<string, string>>;
  /** The squares are called by their names for a screen reader (where finding the name is not the exercise). */
  named?: boolean;
  /** Squares on one side: a smaller board fills the same frame with larger squares. */
  size?: SmallBoardSize;
  /** A number on a square: the order the knight came there in. */
  labels?: Partial<Record<string, string>>;
  /** Squares that can be gone to now: a dot, or a number instead of it. */
  dots?: Partial<Record<string, string | true>>;
  /** A square with a piece on it is a switch that is on (for a screen reader): a queen is put down and taken off with the same press. */
  toggles?: boolean;
}

const GRID_CLASS = { 4: 'grid-cols-4 grid-rows-4', 5: 'grid-cols-5 grid-rows-5', 7: 'grid-cols-7 grid-rows-7', 6: 'grid-cols-6 grid-rows-6', 8: 'grid-cols-8 grid-rows-8' };

const MARK_CLASS: Record<SquareMark, string> = {
  correct: 'bg-[#39ff88]/75',
  wrong: 'bg-[#ff5a5a]/75',
  missed: 'bg-[#fbbf24]/70',
  visited: 'bg-[#1f8f55]/80',
  here: 'bg-[#fbbf24]/70',
  attacked: 'bg-[#0d0d0d]/45',
};

/**
 * Empty board (Pawn Memory puts pawns on it) made of plain HTML so it can be clicked square by square.
 * It deliberately has no file or rank labels: the point is to learn the squares without them.
 */
export default function CoordinateBoard({
  orientation,
  theme,
  marks,
  onSquareClick,
  pieces,
  named = false,
  size = 8,
  labels,
  dots,
  toggles = false,
}: CoordinateBoardProps) {
  const colors = BOARD_THEMES.find((t) => t.id === theme) ?? BOARD_THEMES[0];
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [boardPx, setBoardPx] = useState<number | null>(null);

  // Same measuring rule as the Woodpecker board, so both are exactly the same size.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const snapped = snapBoardSize(Math.min(rect.width, rect.height), undefined, size);
      if (snapped !== null) setBoardPx((prev) => (prev === snapped ? prev : snapped));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size]);

  const files = FILES.slice(0, size);
  const ranks = RANKS.slice(0, size);
  if (orientation === 'white') ranks.reverse();
  else files.reverse();

  return (
    <div ref={wrapRef} className="w-full aspect-square flex items-center justify-center">
      <div
        role="group"
        aria-label="Chessboard"
        style={boardPx ? { width: `${boardPx}px`, height: `${boardPx}px` } : undefined}
        className={`${boardPx ? 'shrink-0' : 'w-full h-full'} grid ${GRID_CLASS[size]} select-none ${BOARD_FRAME_CLASS}`}
      >
        {ranks.map((rank) =>
          files.map((file) => {
            const square = `${file}${rank}`;
            const dark = isDarkSquare(square);
            const mark = marks[square];
            const base = `relative min-w-0 min-h-0 ${dark ? colors.darkClass : colors.lightClass}`;

            const piece = pieces?.[square];
            const content = (
              <>
                {mark && <span aria-hidden="true" className={`absolute inset-0 ${MARK_CLASS[mark]}`} />}
                {dots?.[square] === true && <span aria-hidden="true" className="absolute inset-[34%] rounded-full bg-[#0d0d0d]/45" />}
                {typeof dots?.[square] === 'string' && (
                  <span aria-hidden="true" className="absolute inset-[22%] flex items-center justify-center rounded-full bg-[#0d0d0d]/75 text-[min(5vw,20px)] font-bold leading-none text-white tabular-nums">
                    {dots[square]}
                  </span>
                )}
                {labels?.[square] && (
                  <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-[min(5vw,20px)] font-bold text-white tabular-nums">
                    {labels[square]}
                  </span>
                )}
                {piece && <img src={piece} alt="" draggable={false} className="absolute inset-0 h-full w-full pointer-events-none" />}
              </>
            );

            if (!onSquareClick) {
              return (
                <div key={square} data-square={square} className={base}>
                  {content}
                </div>
              );
            }

            return (
              <button
                key={square}
                type="button"
                data-square={square}
                aria-label={named ? square : 'Board square'}
                aria-pressed={toggles ? !!piece : undefined}
                onClick={() => onSquareClick(square)}
                className={`${base} cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#39ff88]`}
              >
                {content}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
