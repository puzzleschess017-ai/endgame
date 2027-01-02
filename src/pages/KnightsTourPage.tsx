// Knight's Tour: the knight goes over the whole board and stands on every square once. A jump can be taken back as often as one likes, so a
// tour ends when it is whole or when the player stops. The rules are in utils/knightsTour.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Undo2 } from '../components/icons';
import CoordinateBoard, { type SquareMark } from '../components/CoordinateBoard';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, segmentClass, StatTile } from '../components/panelUi';
import { PhoneTask } from '../components/PhoneBar';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { recordActivity } from '../utils/activity';
import { loadTourBest, loadTourMode, openJumps, pickStart, saveTourBest, saveTourMode, TOUR_BOARDS, tourBoard, waysOut, type TourMode } from '../utils/knightsTour';
import { setPageTitle } from '../utils/pageTitle';
import { formatDuration } from '../utils/chessHelpers';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp, levelFor, loadXp } from '../utils/xp';

type Phase = 'setup' | 'playing' | 'finished';

const PATH = '/knights-tour';
/** On the board before the first tour. */
const FIRST_LOOK = ['a1', 'b3', 'd4', 'e2', 'c1'];
/** The whole tour stays on the board for a moment before the result (on a phone the page then goes down to it). */
const DONE_MS = 900;

export default function KnightsTourPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const syncVersion = useSyncVersion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<TourMode>(loadTourMode);
  const board = tourBoard(mode);
  const all = board.size ** 2;
  const [path, setPath] = useState<string[]>([]);
  const [exits, setExits] = useState(false);
  const [result, setResult] = useState<{ best: number; isNewBest: boolean; ms: number } | null>(null);
  const bestBefore = useRef(0);
  const runRef = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => setPageTitle("Knight's Tour Puzzle Online: 5×5, 6×6 and 8×8 | Chess Tactics Guide"), []);

  const best = useMemo(() => loadTourBest(board), [board, phase, syncVersion]);
  const next = useMemo(() => (phase === 'playing' ? openJumps(path, board.size) : []), [phase, path, board]);
  const whole = path.length === all;
  const stuck = phase === 'playing' && !whole && next.length === 0;

  const start = () => {
    runRef.current += 1;
    startedAt.current = Date.now();
    bestBefore.current = loadTourBest(board);
    setResult(null);
    setPath([pickStart(board.size)]);
    setPhase('playing');
  };

  const finish = (visited: number) => {
    const ms = Date.now() - startedAt.current;
    setResult({ best: loadTourBest(board), isNewBest: visited > bestBefore.current, ms });
    recordActivity({ mode: 'tour', ms: Math.min(ms, 60 * 60_000), correct: 0, wrong: 0 });
    setPhase('finished');
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (phase !== 'playing' || !whole) return;
    addXp(board.xp);
    playMoveSound('success');
    const id = window.setTimeout(() => finishRef.current(all), DONE_MS);
    return () => window.clearTimeout(id);
  }, [phase, whole, board, all]);

  const jump = (square: string) => {
    if (!next.includes(square)) return;
    const now = [...path, square];
    setPath(now);
    // Saved at once: a tour that is left before its end keeps its best.
    saveTourBest(board, now.length);
    if (now.length < all) playMoveSound('move');
  };
  const back = () => setPath((now) => (now.length > 1 ? now.slice(0, -1) : now));

  const shown = phase === 'setup' ? FIRST_LOOK : path;
  const here = shown[shown.length - 1];
  const marks: Partial<Record<string, SquareMark>> = {};
  const labels: Partial<Record<string, string>> = {};
  shown.forEach((square, i) => {
    marks[square] = 'visited';
    if (square !== here) labels[square] = String(i + 1);
  });
  if (here) marks[here] = 'here';
  const dots: Partial<Record<string, string | true>> = {};
  for (const square of next) dots[square] = exits ? String(waysOut(square, path, board.size)) : true;

  const status = whole ? 'You visited every square!' : stuck ? 'No way out. Take some jumps back.' : 'Jump to a square you have not visited yet.';
  const count = `${path.length}/${all}`;

  const tools = (
    <div className="grid grid-cols-2 gap-2.5">
      <button type="button" onClick={back} disabled={path.length < 2 || whole} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:opacity-50`} data-testid="tour-back">
        <Undo2 className="h-4 w-4 shrink-0" aria-hidden="true" /> Take back
      </button>
      <button type="button" aria-pressed={exits} onClick={() => setExits((on) => !on)} className={`${SECONDARY_BUTTON_CLASS} ${exits ? '!border-[#39ff88] !text-[#39ff88]' : ''}`} data-testid="tour-exits">
        Ways out
      </button>
    </div>
  );

  return (
    <TrainerLayout
      setupFirst={phase === 'setup'}
      playing={phase === 'playing'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={phase === 'setup' ? <PageFaq path={PATH} collapsible /> : undefined}
      phoneBar={phase === 'playing' ? <PhoneTask text={status} right={count} steady /> : undefined}
      belowBoard={phase === 'playing' && !wide ? tools : undefined}
      board={
        <CoordinateBoard
          orientation="white"
          theme={appearance.boardTheme}
          size={board.size}
          marks={marks}
          labels={labels}
          dots={dots}
          pieces={here ? { [here]: `/pieces/${appearance.pieceSet}/wN.svg` } : undefined}
          named
          onSquareClick={phase === 'playing' && !whole ? jump : undefined}
        />
      }
      panel={
        phase === 'finished' && result ? (
          <RunEnd
            title={whole ? 'Tour complete!' : 'Tour ended'}
            score={path.length}
            scoreTestId="tour-score"
            label={`of ${all} squares visited`}
            isNewBest={result.isNewBest}
            toBeat={{ mine: path.length, best: result.best }}
            xpKey={`tour-${runRef.current}`}
            path={PATH}
            onAgain={start}
            back={{ label: 'Settings', onClick: () => setPhase('setup') }}
            share={
              path.length > 1
                ? {
                    text: whole
                      ? `I finished the Knight's Tour on the ${board.size}×${board.size} board. Can you? https://www.chesstacticsguide.com${PATH}`
                      : `I visited ${path.length} of ${all} squares in the Knight's Tour. Can you beat it? https://www.chesstacticsguide.com${PATH}`,
                    card: {
                      kicker: "Knight's Tour",
                      title: whole ? 'Tour complete!' : result.isNewBest ? 'New best!' : 'Tour ended',
                      big: String(path.length),
                      bigLabel: `of ${all} squares visited`,
                      stats: [
                        { label: 'Board', value: `${board.size}×${board.size}` },
                        { label: 'Time', value: formatDuration(result.ms) },
                        { label: 'Level', value: String(levelFor(loadXp().total).level) },
                      ],
                      footer: 'Can you beat it?',
                    },
                  }
                : undefined
            }
          >
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Time" value={formatDuration(result.ms)} />
              <StatTile label="Best" value={`${result.best}/${all}`} tone="good" />
            </div>
          </RunEnd>
        ) : phase === 'playing' ? (
          <div className={CARD_CLASS} data-testid="tour-run">
            <RunHead xpKey={`tour-${runRef.current}`} onEnd={() => (path.length > 1 ? finish(path.length) : setPhase('setup'))} endLabel="End run" />
            <p className="flex items-baseline gap-2 text-sm font-semibold text-white/65">
              <span className="flex items-baseline gap-2 tabular-nums" dir="ltr">
                <strong className="text-5xl font-bold leading-none text-white" data-testid="tour-count">{path.length}</strong>
                <span>/ {all}</span>
              </span>
              <span>squares visited</span>
            </p>
            <div className="h-2 rounded-full bg-[#0d0d0d] overflow-hidden" aria-hidden="true">
              <div className="h-full bg-[#39ff88]" style={{ width: `${(path.length / all) * 100}%` }} />
            </div>
            <p className={`min-h-[52px] text-lg font-bold leading-snug ${stuck ? 'text-[#ff9a9a]' : whole ? 'text-[#39ff88]' : 'text-white'}`} role="status" data-testid="tour-status">
              {status}
            </p>
            {wide && tools}
            {exits && <p className="text-sm font-medium leading-snug text-white/75">The number says how many ways out that square has.</p>}
          </div>
        ) : (
          <div className={CARD_CLASS} data-testid="tour-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Knight&apos;s Tour</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">Take the knight over the whole board. It may stand on every square only once.</p>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-[#0d0d0d] p-1.5 rounded-xl border border-white/10" role="group" aria-label="Difficulty" data-testid="tour-modes">
              {TOUR_BOARDS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={mode === option.id}
                  onClick={() => {
                    setMode(option.id);
                    saveTourMode(option.id);
                  }}
                  className={`${segmentClass(mode === option.id)} flex flex-col items-center gap-0.5`}
                >
                  <span>{option.label}</span>
                  <span className="text-xs font-semibold" dir="ltr">{`${option.size}×${option.size}`}</span>
                </button>
              ))}
            </div>
            {best > 0 && <p className="text-sm font-semibold text-white/75 tabular-nums">{`Your best: ${best}/${all}`}</p>}
            <button type="button" onClick={start} className={PRIMARY_BUTTON_CLASS} data-testid="tour-start">
              Start
            </button>
          </div>
        )
      }
    />
  );
}
