// The daily puzzle as a small picture at the bottom of Home, like "Puzzle of the day" on Lichess:
// today's position (after the opponent's move), who is to play, and a click opens /daily to solve it.
import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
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

  return (
    <section aria-label="Puzzle of the day" className="w-full max-w-[300px] flex flex-col gap-1.5" data-testid="daily-mini">
      <a
        href="/daily"
        className="group flex flex-col gap-1.5 no-underline focus-visible:outline-2 focus-visible:outline-[#4ade80] rounded-lg"
        data-testid="daily-mini-link"
      >
        <span className="text-right text-sm font-semibold text-white/60 group-hover:text-white">Puzzle of the day</span>
        <span className="block aspect-square w-full rounded-md overflow-hidden bg-[#2a3341] shadow-[0_8px_24px_rgba(4,9,20,0.45)] group-hover:shadow-[0_0_0_2px_#4ade80]">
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
        <span className="flex items-center justify-end gap-1.5 text-sm font-semibold text-white/60 group-hover:text-white">
          {state?.solved && <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#4ade80]" />}
          {state ? (state.solved ? 'Solved today' : `${state.side} to play`) : ' '}
        </span>
      </a>
    </section>
  );
}
