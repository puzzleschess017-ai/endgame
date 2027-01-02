import type { MoveRatings } from '../hooks/useMoveRatings';
import { summarize, type MoveRating, type RatedMove } from '../utils/moveRating';
import type { Players } from '../utils/analysis';
import MoveIcon from './MoveIcon';

/** Every kind but the only move, which nobody chose: the good ones first, then the ones to learn from. A kind nobody played is left out,
 * but for the brilliant ones: everybody looks for those first. */
const COUNTED: MoveRating[] = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];

/** This many moves may be waiting without a progress bar. */
const PENDING = 2;

/** Under the moves of Board Analysis: how exactly each side played and how many moves of each kind it made, or how far the engine is. */
export default function ReviewSummary({ ratings, blackFirst, players }: { ratings: MoveRatings; blackFirst: boolean; players?: Players }) {
  const all = ratings.moves.length;
  // While somebody is playing moves on the board, each new one is rated in a moment: the table stays.
  if (all - ratings.done > PENDING) {
    return (
      <div className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-[#0d0d0d] px-3 py-2" data-testid="review-progress">
        <p className="text-xs font-semibold text-white/70 tabular-nums">{`Rating the moves: ${ratings.done} of ${all}`}</p>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
          <div className="h-full rounded-full bg-[#39ff88] transition-[width] duration-300" style={{ width: `${(ratings.done / all) * 100}%` }} />
        </div>
      </div>
    );
  }
  const side = (black: boolean) => summarize(ratings.moves.filter((m, i): m is RatedMove => m !== null && (i % 2 === 1) !== blackFirst === black));
  const sides = [
    { name: 'White', player: players?.white.name, dot: 'bg-white', summary: side(false) },
    { name: 'Black', player: players?.black.name, dot: 'bg-black border border-white/60', summary: side(true) },
  ];
  const shown = COUNTED.filter((rating) => rating === 'brilliant' || sides.some(({ summary }) => summary.counts[rating]));
  // Nine or ten kinds: the names and the gaps give way, or the table is wider than the card.
  const many = shown.length > 8;
  const width = many ? 'max-w-[52px] min-[400px]:max-w-[64px]' : 'max-w-[60px] min-[400px]:max-w-[76px] sm:max-w-[88px]';
  const gap = many ? 'px-0' : 'px-0 sm:px-0.5';
  return (
    <table className="w-full rounded-xl bg-[#0d0d0d] border border-separate border-spacing-0 border-white/10 px-1.5 sm:px-2.5 py-1 text-xs font-bold text-white tabular-nums" data-testid="review-summary">
      <thead>
        <tr>
          <th className="py-0.5 pr-2 text-left font-semibold text-white/60" colSpan={2}>Accuracy</th>
          {shown.map((rating) => (
            <th key={rating} className={`${gap} py-0.5`}>
              <MoveIcon rating={rating} className="mx-auto w-4 h-4" />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sides.map(({ name, player, dot, summary }) => (
          <tr key={name}>
            <th scope="row" className="pr-1 sm:pr-2 text-left font-bold">
              <span className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
                {player ? <span className={`block ${width} truncate`} translate="no" title={player}>{player}</span> : name}
              </span>
            </th>
            <td className="pr-1 sm:pr-2 text-sm leading-5">{summary.accuracy === null ? '–' : `${summary.accuracy}%`}</td>
            {shown.map((rating) => (
              <td key={rating} className={`${gap} text-center ${summary.counts[rating] ? '' : 'text-white/40'}`}>{summary.counts[rating] ?? 0}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
