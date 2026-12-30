import { cardRows, type CardPiece } from '../utils/memoryCards';

const NAMES: Record<string, string> = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
/** "White knight", for a screen reader. */
const spoken = (piece: CardPiece) => `${piece[0] === 'w' ? 'White' : 'Black'} ${NAMES[piece[1]]}`;

export type CardState = 'down' | 'up' | 'found' | 'miss';

interface PieceCardsProps {
  cards: CardPiece[];
  states: CardState[];
  pieceSet: string;
  onTurn?: (index: number) => void;
}

const FACE: Record<Exclude<CardState, 'down'>, string> = {
  up: 'bg-[#e9e4d8] ring-2 ring-white',
  found: 'bg-[#9fe8bf] ring-2 ring-[#39ff88]',
  miss: 'bg-[#f3b4b4] ring-2 ring-[#ff5a5a]',
};

/** The cards of Memory Cards, in the place where the other pages have the board: square, and as large as they can be there. */
export default function PieceCards({ cards, states, pieceSet, onTurn }: PieceCardsProps) {
  const rows = cardRows(cards.length);
  const across = Math.max(rows.length, ...rows);
  let index = 0;
  return (
    <div className="w-full aspect-square rounded-xl border border-white/10 bg-[#171717] p-2 sm:p-3 flex flex-col justify-center" role="group" aria-label="Cards" data-testid="cards">
      {rows.map((count, row) => (
        <div key={row} className="flex justify-center">
          {Array.from({ length: count }, () => {
            const at = index++;
            const state = states[at];
            const piece = cards[at];
            const open = state !== 'down';
            return (
              <div key={at} style={{ width: `${100 / across}%` }} className="aspect-square p-1 sm:p-1.5">
                <button
                  type="button"
                  data-testid="card"
                  data-state={state}
                  disabled={!onTurn}
                  aria-disabled={state === 'found' || undefined}
                  aria-label={open ? spoken(piece) : 'Card face down'}
                  onClick={() => onTurn?.(at)}
                  className={`flex h-full w-full items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88] ${
                    open ? FACE[state] : `border border-[#39ff88]/35 bg-[#14402f] ${onTurn ? 'cursor-pointer hover:border-[#39ff88] hover:bg-[#1b523d]' : ''}`
                  }`}
                >
                  {open ? (
                    <img src={`/pieces/${pieceSet}/${piece}.svg`} alt="" draggable={false} className="h-[88%] w-[88%] pointer-events-none" />
                  ) : (
                    // The back: four small squares of a board.
                    <span aria-hidden="true" className="grid h-1/3 w-1/3 grid-cols-2 overflow-hidden rounded-[3px] opacity-60">
                      <i className="bg-[#39ff88]/60" />
                      <i className="bg-[#0d0d0d]/60" />
                      <i className="bg-[#0d0d0d]/60" />
                      <i className="bg-[#39ff88]/60" />
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
