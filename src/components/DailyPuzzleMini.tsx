// The daily puzzle near the top of Home: today's position (after the opponent's move) in the player's own board
// colours and pieces, who is to play, and a click opens /daily to solve it.
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { BOARD_THEME_PALETTES } from './ChessboardPanel';
import { piecesFromFen } from './DiagramBoard';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import { finalPosition, loadDailyResult, sideToPlay } from '../utils/daily';

interface MiniState {
  fen: string;
  lastMove?: [string, string];
  orientation: 'white' | 'black';
  side: 'White' | 'Black';
  solved: boolean;
}

function xy(square: string, flipped: boolean): { x: number; y: number } {
  const file = 'abcdefgh'.indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  return { x: flipped ? 7 - file : file, y: flipped ? rank : 7 - rank };
}

export default function DailyPuzzleMini() {
  const [state, setState] = useState<MiniState | null>(null);
  const [failed, setFailed] = useState(false);
  // The same board colours and pieces as Woodpecker and the other training boards.
  const [appearance] = useAppearance();
  const palette = BOARD_THEME_PALETTES[appearance.boardTheme] ?? BOARD_THEME_PALETTES.green;

  useEffect(() => {
    let active = true;
    fetch('/api/puzzles/daily')
      .then((res) => (res.ok ? (res.json() as Promise<{ day: string; puzzle: Puzzle }>) : Promise.reject(new Error(String(res.status)))))
      .then(({ day, puzzle }) => {
        if (!active) return;
        // The puzzle starts before the opponent's move: show the position after it, as the player sees it.
        const start = finalPosition(puzzle.fen, puzzle.moves.slice(0, 1));
        setState({
          fen: start.fen,
          lastMove: start.lastMove,
          orientation: start.orientation,
          side: sideToPlay(puzzle.fen),
          solved: loadDailyResult(day) === 'solved',
        });
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (failed) return null;
  const flipped = state?.orientation === 'black';

  // A card near the top of Home: the board on the left, who is to play and a "Solve it" button on the right.
  return (
    <section
      aria-label="Puzzle of the day"
      className="w-full bg-[#2a3341] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] p-4 sm:p-5"
      data-testid="daily-mini"
    >
      <a
        href="/daily"
        className="group flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 no-underline focus-visible:outline-2 focus-visible:outline-[#4ade80] rounded-xl"
        data-testid="daily-mini-link"
      >
        <span className="block aspect-square w-full max-w-[320px] sm:w-[200px] mx-auto sm:mx-0 shrink-0 rounded-md overflow-hidden bg-[#252e3b] shadow-[0_8px_24px_rgba(4,9,20,0.45)] group-hover:shadow-[0_0_0_2px_#4ade80]">
          {state && (
            <svg viewBox="0 0 8 8" className="w-full h-full block" role="img" aria-label={`Today's puzzle: ${state.side} to play`}>
              {Array.from({ length: 64 }, (_, i) => (
                <rect key={i} x={i % 8} y={Math.floor(i / 8)} width="1" height="1" fill={(Math.floor(i / 8) + (i % 8)) % 2 === 0 ? palette.light : palette.dark} />
              ))}
              {state.lastMove?.map((sq) => {
                const p = xy(sq, flipped);
                return <rect key={`m${sq}`} x={p.x} y={p.y} width="1" height="1" fill={palette.lastMove} />;
              })}
              {piecesFromFen(state.fen).map((piece) => {
                const p = xy(piece.square, flipped);
                return <image key={piece.square} href={`/pieces/${appearance.pieceSet}/${piece.code}.svg`} x={p.x} y={p.y} width="1" height="1" />;
              })}
            </svg>
          )}
        </span>
        <span className="flex flex-col gap-2 min-w-0">
          <span className="self-start rounded-full bg-[#4ade80]/10 border border-[#4ade80]/30 px-3 py-1 text-xs font-bold text-[#4ade80]">
            Puzzle of the day
          </span>
          <span className="text-2xl font-bold text-white tracking-tight">
            {state ? `Mate in 2, ${state.side} to play` : 'Mate in 2'}
          </span>
          <span className="text-sm font-medium text-white/70 leading-relaxed max-w-[48ch]">
            A new puzzle every day, the same one for everybody. No account needed.
          </span>
          {state?.solved ? (
            <span className="flex items-center gap-1.5 text-sm font-bold text-[#4ade80]">
              <CheckCircle2 aria-hidden="true" className="w-4 h-4" /> Solved today
            </span>
          ) : (
            <span className="mt-1 self-start inline-flex items-center gap-2 rounded-xl bg-[#4ade80] px-4 py-2.5 text-sm font-bold text-[#1f2733] group-hover:bg-[#6ee7a0]">
              Solve it <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </span>
          )}
        </span>
      </a>
    </section>
  );
}
