// The evaluation bar beside the analysis board, as on every chess site: White's share from the bottom (or from the top
// when the board is turned), the score written at the end of the side that is better (without its sign: the place says whose it is, and the bar is narrow).
import type { EngineLine } from '../engine/uci';
import { formatScore, whiteShare } from '../engine/uci';

export default function EvalBar({ line, orientation, won }: { line: Pick<EngineLine, 'cp' | 'mate'> | null; orientation: 'white' | 'black'; /** The side that has given mate: the bar is all its own. */ won?: 'white' | 'black' }) {
  const share = won ? (won === 'white' ? 100 : 0) : line ? whiteShare(line) : 50;
  const text = line ? formatScore(line).replace(/^[+-]/, '') : '';
  const whiteBetter = share >= 50;
  // The white part grows from White's side of the board.
  const fromBottom = orientation === 'white';
  return (
    <div
      className="relative w-5 sm:w-6 shrink-0 self-stretch overflow-hidden rounded-md bg-[#2e2e2e] border border-white/10"
      role="img"
      aria-label={line ? `Evaluation ${formatScore(line)} for White` : 'Evaluation not known yet'}
      data-testid="eval-bar"
    >
      <div
        className={`absolute inset-x-0 bg-[#f2f2f2] transition-[height] duration-300 ${fromBottom ? 'bottom-0' : 'top-0'}`}
        style={{ height: `${share}%` }}
      />
      {text && (
        <span
          className={`absolute inset-x-0 text-center text-[9px] sm:text-[10px] font-bold tabular-nums leading-none ${
            whiteBetter ? 'text-[#2e2e2e]' : 'text-white'
          } ${whiteBetter === fromBottom ? 'bottom-1' : 'top-1'}`}
        >
          {text}
        </span>
      )}
    </div>
  );
}
