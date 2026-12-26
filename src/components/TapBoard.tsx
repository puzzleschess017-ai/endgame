import { useEffect, useState } from 'react';
import { tappedMove } from '../utils/veil';

const PROMOTIONS = [
  { role: 'q', name: 'Queen' },
  { role: 'r', name: 'Rook' },
  { role: 'b', name: 'Bishop' },
  { role: 'n', name: 'Knight' },
] as const;

/**
 * A move tapped on a board with no pieces to take hold of: the square it leaves, then the square it goes to. It lies
 * over the board; nothing on it says where the pieces are.
 */
export default function TapBoard({
  fen,
  orientation,
  onMove,
}: {
  fen: string;
  orientation: 'white' | 'black';
  onMove: (san: string) => void;
}) {
  const [from, setFrom] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<string | null>(null);

  useEffect(() => {
    setFrom(null);
    setPromotion(null);
  }, [fen]);

  const tap = (square: string) => {
    if (!from) return setFrom(square);
    if (from === square) return setFrom(null);
    const move = tappedMove(fen, from, square);
    if (move === 'promotion') return setPromotion(square);
    // Not a move: the second tap starts again from that square.
    if (!move) return setFrom(square);
    setFrom(null);
    onMove(move.san);
  };

  const files = orientation === 'white' ? 'abcdefgh' : 'hgfedcba';
  const ranks = orientation === 'white' ? '87654321' : '12345678';

  return (
    <div className="absolute inset-0 z-30 grid grid-cols-8 grid-rows-8 touch-manipulation" dir="ltr" data-testid="tap-board">
      {[...ranks].flatMap((rank) =>
        [...files].map((file) => {
          const square = `${file}${rank}`;
          return (
            <button
              key={square}
              type="button"
              tabIndex={-1}
              aria-label={square}
              aria-pressed={from === square}
              data-square={square}
              onClick={() => tap(square)}
              className={`cursor-pointer ${from === square ? 'bg-[#39ff88]/45 ring-2 ring-inset ring-[#39ff88]' : ''}`}
              translate="no"
            />
          );
        }),
      )}
      {promotion && from && (
        <div className="absolute inset-0 bg-[#0d0d0d]/80 flex flex-col items-center justify-center gap-2" role="dialog" aria-label="Choose promotion piece">
          {PROMOTIONS.map((p) => (
            <button
              key={p.role}
              type="button"
              onClick={() => {
                const move = tappedMove(fen, from, promotion, p.role);
                setFrom(null);
                setPromotion(null);
                if (move && move !== 'promotion') onMove(move.san);
              }}
              className="min-h-[44px] w-40 rounded-xl bg-[#171717] border border-white/25 hover:border-[#39ff88] text-white text-sm font-bold cursor-pointer"
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
