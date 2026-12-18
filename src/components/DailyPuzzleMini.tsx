// The daily puzzle near the top of Home: today's position (after the opponent's move) in the player's own board
// colours and pieces, who is to play, and a click opens /daily to solve it.
import { useEffect, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, History, X } from 'lucide-react';
import { BOARD_THEME_PALETTES } from '../utils/appearance';
import { piecesFromFen } from './DiagramBoard';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import {
  dailyStreak,
  dailyWeek,
  finalPosition,
  loadDailyResult,
  loadDailyStore,
  nextPuzzleClock,
  previousPuzzleDay,
  sideToPlay,
  untilNextPuzzle,
  type DailyStreak,
  type DailyWeekDay,
} from '../utils/daily';
import { archivePath, isArchiveDay } from '../utils/dailyArchive';
import { dateLocale } from '../i18n';
import DailyStreakNote from './DailyStreakNote';
import { useAuth } from '../auth';

interface MiniState {
  fen: string;
  lastMove?: [string, string];
  orientation: 'white' | 'black';
  side: 'White' | 'Black';
  solved: boolean;
  streak: DailyStreak;
  day: string;
  rating: number;
  week: DailyWeekDay[];
}

function xy(square: string, flipped: boolean): { x: number; y: number } {
  const file = 'abcdefgh'.indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  return { x: flipped ? 7 - file : file, y: flipped ? rank : 7 - rank };
}

/** The weekday of a puzzle day, one letter or two, in the page language ("P", "U"… in Serbian). */
function weekdayLetter(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(dateLocale, { weekday: 'narrow', timeZone: 'UTC' });
}

/** Ticks every second while the card is on the page. */
function NextPuzzleClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <span className="text-base font-bold text-white tabular-nums" data-testid="daily-clock">{nextPuzzleClock(now)}</span>;
}

/** Beside the daily puzzle on Home: this week's daily puzzles, the puzzle's rating, the time to the next one, yesterday's. */
function DailySidePanel({ state }: { state: MiniState }) {
  const yesterday = previousPuzzleDay(state.day);
  return (
    <div
      className="flex flex-col gap-4 border-t border-white/10 pt-4 md:border-t-0 md:pt-0 md:border-l md:pl-6 md:w-[250px] md:shrink-0"
      data-testid="daily-side"
    >
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-white/60">This week</span>
        <ol className="flex gap-1.5" aria-label="Daily puzzles this week">
          {state.week.map((d) => {
            const label = d.result === 'solved' ? 'solved' : d.result === 'failed' ? 'played' : d.isToday ? 'not played yet' : 'missed';
            return (
              <li key={d.day} className="flex flex-col items-center gap-1" title={label}>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center ${
                    d.result === 'solved'
                      ? 'bg-[#39ff88] text-[#06130b]'
                      : d.result === 'failed'
                        ? 'bg-amber-300/20 text-amber-300 border border-amber-300/50'
                        : d.isToday
                          ? 'border-2 border-dashed border-amber-300/70'
                          : 'border border-white/15'
                  }`}
                >
                  {d.result === 'solved' && <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" />}
                  {d.result === 'failed' && <X className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />}
                  <span className="sr-only">
                    <span>{`${d.day} `}</span>
                    <span>{label}</span>
                  </span>
                </span>
                <span className={`text-[11px] font-semibold ${d.isToday ? 'text-white' : 'text-white/50'}`} aria-hidden="true">
                  {weekdayLetter(d.day)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-[#101b2f] border border-white/10 px-3 py-2 flex flex-col">
          <span className="text-[11px] font-semibold text-white/60">Rating</span>
          <span className="text-base font-bold text-white tabular-nums" data-testid="daily-rating">{state.rating}</span>
        </div>
        <div className="rounded-xl bg-[#101b2f] border border-white/10 px-3 py-2 flex flex-col">
          <span className="text-[11px] font-semibold text-white/60">Next puzzle in</span>
          <NextPuzzleClock />
        </div>
      </div>
      {isArchiveDay(yesterday) && (
        <a
          href={archivePath(yesterday)}
          className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#39ff88] hover:text-[#8dffbd] no-underline"
          data-testid="daily-yesterday"
        >
          <History className="w-4 h-4" aria-hidden="true" /> Yesterday's puzzle
        </a>
      )}
    </div>
  );
}

/**
 * `card`: a wide card of its own (Home for someone signed in). `hero`: an upright one for beside the welcome text
 * (Home for a guest), where it takes the place of the phone screenshots: a puzzle to play beats a picture of one.
 */
export default function DailyPuzzleMini({ variant = 'card' }: { variant?: 'card' | 'hero' }) {
  const [state, setState] = useState<MiniState | null>(null);
  // "No account needed" is only for someone who has none yet.
  const signedIn = useAuth().session !== null;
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
        // Solved today in this browser: show the checkmate at the end. Not solved yet: the puzzle starts before the
        // opponent's move, so show the position after it, as the player sees it.
        const solved = loadDailyResult(day) === 'solved';
        const shown = finalPosition(puzzle.fen, solved ? puzzle.moves : puzzle.moves.slice(0, 1));
        setState({
          fen: shown.fen,
          lastMove: shown.lastMove,
          orientation: shown.orientation,
          side: sideToPlay(puzzle.fen),
          solved,
          streak: dailyStreak(loadDailyStore(), day),
          day,
          rating: puzzle.rating,
          week: dailyWeek(loadDailyStore(), day),
        });
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (failed) return null;
  const flipped = state?.orientation === 'black';
  const hero = variant === 'hero';

  const board = (
    <span
      className={`block aspect-square w-full shrink-0 rounded-md overflow-hidden bg-[#101b2f] shadow-[0_8px_24px_rgba(4,9,20,0.45)] group-hover:shadow-[0_0_0_2px_#39ff88] ${
        hero ? 'max-w-[380px]' : 'max-w-[320px] sm:w-[200px] mx-auto sm:mx-0'
      }`}
    >
      {state && (
        <svg viewBox="0 0 8 8" className="w-full h-full block" role="img" aria-label={state.solved ? "Today's puzzle, solved: the checkmate" : `Today's puzzle: ${state.side} to play`}>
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
  );

  const badge = (
    <span className="self-start rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
      Puzzle of the day
    </span>
  );
  const title = state?.solved ? 'Solved: checkmate!' : state ? `Mate in 2, ${state.side} to play` : 'Mate in 2';
  const note = state?.solved
    ? `You solved today's puzzle. The next one comes in ${untilNextPuzzle(new Date())}.`
    : signedIn
      ? 'A new puzzle every day.'
      : 'A new puzzle every day. No account needed.';
  const action = state?.solved ? (
    <span className="flex items-center gap-1.5 text-sm font-bold text-[#39ff88]">
      <CheckCircle2 aria-hidden="true" className="w-4 h-4" /> Solved today
    </span>
  ) : (
    <span className="self-start inline-flex items-center gap-2 rounded-xl bg-[#39ff88] px-4 py-2.5 text-sm font-bold text-[#0b1424] group-hover:bg-[#5cff9d]">
      Solve it <ArrowRight aria-hidden="true" className="w-4 h-4" />
    </span>
  );

  if (hero) {
    // Upright, beside the welcome text: the badge, the board, who is to play and the button, one under the other.
    return (
      <section aria-label="Puzzle of the day" className="w-full max-w-[420px] bg-[#101b2f] border border-white/10 rounded-2xl p-4 sm:p-5" data-testid="daily-mini">
        <a
          href="/daily"
          className="group flex flex-col gap-3 no-underline focus-visible:outline-2 focus-visible:outline-[#39ff88] rounded-xl"
          data-testid="daily-mini-link"
        >
          {badge}
          {board}
          <span className="flex flex-wrap items-center justify-between gap-3">
            {state ? (
              <span className="text-lg font-bold text-white tracking-tight">{title}</span>
            ) : (
              // Until the puzzle arrives, the title keeps the room of the full one, so the button does not jump.
              <span className="relative text-lg font-bold text-white tracking-tight">
                <span className="invisible" aria-hidden="true">Mate in 2, White to play</span>
                <span className="absolute inset-0">{title}</span>
              </span>
            )}
            {action}
          </span>
          {state && <DailyStreakNote streak={state.streak} compact />}
          <span className="text-sm font-medium text-white/60 leading-snug" data-testid="daily-mini-note">{note}</span>
        </a>
      </section>
    );
  }

  // A card near the top of Home: the board on the left, who is to play and a "Solve it" button on the right.
  return (
    <section
      aria-label="Puzzle of the day"
      className="w-full bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] p-4 sm:p-5"
      data-testid="daily-mini"
    >
      <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
      <a
        href="/daily"
        className="group flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 no-underline focus-visible:outline-2 focus-visible:outline-[#39ff88] rounded-xl"
        data-testid="daily-mini-link"
      >
        {board}
        <span className="flex flex-col gap-2 min-w-0">
          {badge}
          <span className="text-2xl font-bold text-white tracking-tight">{title}</span>
          <span className="text-sm font-medium text-white/70 leading-relaxed max-w-[48ch]">
            {signedIn ? 'A new puzzle every day, the same one for everybody.' : 'A new puzzle every day, the same one for everybody. No account needed.'}
          </span>
          {state && <DailyStreakNote streak={state.streak} />}
          <span className="mt-1 flex">{action}</span>
        </span>
      </a>
      {state && <DailySidePanel state={state} />}
      </div>
    </section>
  );
}
