// The archive of daily puzzles: /daily/archive lists every past day, /daily/<day> shows that day's puzzle with its
// solution behind a button. Search engines read the same text from the server (server/prerender.ts).
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Eye } from 'lucide-react';
import AppShell from '../components/AppShell';
import DiagramBoard from '../components/DiagramBoard';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { normalizePath } from '../utils/navigation';
import {
  ARCHIVE_INDEX_PATH,
  archiveDayOf,
  archiveDays,
  archivePath,
  formatDay,
  isArchiveDay,
  neighbourDays,
  solutionLine,
  solvePuzzle,
  type SolvedPuzzle,
} from '../utils/dailyArchive';
import { appPathname } from '../i18n/paths.ts';

const CARD = 'bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)]';
const LINK = 'inline-flex items-center gap-1.5 py-2.5 text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2';

function ArchiveIndex() {
  const days = archiveDays();
  return (
    <div className="w-full max-w-[960px] mx-auto flex flex-col gap-6" data-testid="daily-archive">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-white">Daily Chess Puzzle Archive</h1>
        <p className="text-[15px] font-medium leading-relaxed text-white/75 max-w-[70ch]">
          Every past daily chess puzzle, one page per day. Each is a popular mate in 2 from the open Lichess puzzle database: find
          the mate first, then check the solution. Today&apos;s puzzle is on the daily puzzle page and joins the archive tomorrow.
        </p>
        <a href="/daily" className={LINK}>
          Solve today&apos;s puzzle <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>
      {days.length === 0 ? (
        <p className="text-white/70">The first puzzle joins the archive tomorrow.</p>
      ) : (
        <ul className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
          {days.map((day) => (
            <li key={day}>
              <a href={archivePath(day)} className={`${CARD} flex items-center gap-3 px-4 py-3.5 no-underline hover:border-[#39ff88]/50`}>
                <CalendarDays className="w-4 h-4 text-[#39ff88] shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-white">{formatDay(day)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Loaded {
  puzzle: SolvedPuzzle;
  rating: number;
  id: string;
}

function ArchiveDay({ day }: { day: string }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);
  const { previous, next } = neighbourDays(day);

  useEffect(() => {
    let active = true;
    fetch(`/api/puzzles/daily/${day}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ puzzle: { puzzleId: string; fen: string; moves: string[]; rating: number } }>) : Promise.reject(new Error(String(res.status)))))
      .then(({ puzzle }) => {
        if (active) setLoaded({ puzzle: solvePuzzle(puzzle.fen, puzzle.moves), rating: puzzle.rating, id: puzzle.puzzleId });
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [day]);

  return (
    <div className="w-full max-w-[960px] mx-auto flex flex-col gap-6" data-testid="daily-archive-day">
      <div className="flex flex-col gap-2">
        <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
          <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" /> Daily puzzle archive
        </span>
        {/* One text each (not split around the date, the move or the rating), so the page translates as whole sentences. */}
        <h1 className="text-3xl font-bold tracking-tight text-white">{`Daily Chess Puzzle, ${formatDay(day)}`}</h1>
      </div>

      <section className={`${CARD} p-5 sm:p-7 grid gap-6 md:grid-cols-[minmax(0,360px)_1fr] items-start`}>
        <div className="w-full">
          {loaded && <DiagramBoard fen={loaded.puzzle.fen} orientation={loaded.puzzle.side === 'White' ? 'white' : 'black'} />}
          {!loaded && !failed && <div className="aspect-square w-full max-w-[360px] rounded-lg bg-[#101b2f]" aria-hidden="true" />}
        </div>
        <div className="flex flex-col gap-4">
          {failed && <p className="text-sm font-medium text-rose-300">The puzzle could not be loaded.</p>}
          {loaded && (
            <>
              <h2 className="text-xl font-bold text-white tracking-tight">{`${loaded.puzzle.side} to play and mate in 2`}</h2>
              <p className="text-[15px] font-medium leading-relaxed text-white/75">
                <span className="text-white">{`Your opponent has just played ${loaded.puzzle.opponentMove}.`}</span>{' '}
                <span>{`A popular puzzle from the Lichess puzzle database, rated ${loaded.rating}.`}</span>
              </p>
              {shown ? (
                <div className="rounded-xl bg-[#101b2f] border border-white/10 px-4 py-3" data-testid="archive-solution">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50">Solution</h3>
                  <p className="mt-1 text-lg font-bold text-white tabular-nums">{solutionLine(loaded.puzzle)}</p>
                </div>
              ) : (
                <button type="button" onClick={() => setShown(true)} className={`${SECONDARY_BUTTON_CLASS} sm:w-auto self-start px-4 flex items-center gap-2`}>
                  <Eye className="w-4 h-4" aria-hidden="true" /> Show solution
                </button>
              )}
              <a href={`https://lichess.org/training/${loaded.id}`} className="text-sm font-semibold text-white/60 hover:text-white underline underline-offset-4">
                Play it on Lichess
              </a>
            </>
          )}
          <a href="/daily" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto self-start px-5 flex items-center justify-center gap-2 no-underline`}>
            Solve today&apos;s puzzle <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Other days">
        {previous ? (
          <a href={archivePath(previous)} className={LINK}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> {formatDay(previous)}
          </a>
        ) : (
          <span />
        )}
        <a href={ARCHIVE_INDEX_PATH} className={LINK}>
          All daily puzzles
        </a>
        {next ? (
          <a href={archivePath(next)} className={LINK}>
            {formatDay(next)} <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}

export default function DailyArchivePage() {
  const path = normalizePath(appPathname());
  const day = archiveDayOf(path);
  return <AppShell>{day && isArchiveDay(day) ? <ArchiveDay day={day} /> : <ArchiveIndex />}</AppShell>;
}
