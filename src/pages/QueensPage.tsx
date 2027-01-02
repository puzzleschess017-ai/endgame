// 8 Queens: as many queens as the board has rows, none of them attacking another. Every board has several solutions, and the ones found are
// kept, so there is something left to look for after the first. The rules are in utils/queens.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from '../components/icons';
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
import { formatDuration } from '../utils/chessHelpers';
import { boardSquares } from '../utils/knightsTour';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { attacks, foundOn, inConflict, isSolved, loadQueens, QUEENS_SIZES, QUEENS_SOLUTIONS, QUEENS_XP, saveSolution, solutionId, type QueensSize } from '../utils/queens';
import { playMoveSound } from '../utils/sound';
import { addXp, levelFor, loadXp } from '../utils/xp';

type Phase = 'setup' | 'playing' | 'finished';

const PATH = '/eight-queens';
/** On the board before the first try. */
const FIRST_LOOK: Record<QueensSize, string[]> = { 4: ['a2', 'c1'], 5: ['a1', 'b3'], 6: ['a2', 'c1', 'e5'], 7: ['a1', 'c5', 'e2'], 8: ['a4', 'c5', 'e3', 'g7'] };
const DONE_MS = 900;

/** The first board that still has a solution to find. */
function firstOpen(): QueensSize {
  const found = loadQueens();
  return QUEENS_SIZES.find((size) => foundOn(size, found) === 0) ?? QUEENS_SIZES.find((size) => foundOn(size, found) < QUEENS_SOLUTIONS[size]) ?? 8;
}

export default function QueensPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const syncVersion = useSyncVersion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  const [size, setSize] = useState<QueensSize>(firstOpen);
  const [queens, setQueens] = useState<string[]>([]);
  const [shade, setShade] = useState(false);
  const [ms, setMs] = useState(0);
  const runRef = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => setPageTitle('8 Queens Puzzle Online: Can You Find All 92? | Chess Tactics Guide'), []);

  const found = useMemo(() => loadQueens(), [phase, syncVersion]);
  const here = foundOn(size, found);
  const clash = useMemo(() => inConflict(queens), [queens]);
  const solved = isSolved(queens, size);
  /** Decided once, when the last queen is put down: by then it is not written down yet. */
  const known = solved && phase === 'playing' && !!found[solutionId(queens, size)];

  const start = (on: QueensSize) => {
    runRef.current += 1;
    startedAt.current = Date.now();
    setSize(on);
    setQueens([]);
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing' || !solved || known) return;
    // Two devices can find the same one: XP only when it is new here.
    if (saveSolution(queens, size)) addXp(QUEENS_XP);
    playMoveSound('success');
    const id = window.setTimeout(() => {
      const spent = Date.now() - startedAt.current;
      setMs(spent);
      recordActivity({ mode: 'queens', ms: Math.min(spent, 60 * 60_000), correct: 0, wrong: 0 });
      setPhase('finished');
    }, DONE_MS);
    return () => window.clearTimeout(id);
  }, [phase, solved, known]);

  const tap = (square: string) => {
    if (queens.includes(square)) {
      setQueens(queens.filter((queen) => queen !== square));
      playMoveSound('move');
      return;
    }
    if (queens.length >= size) return;
    playMoveSound(queens.some((queen) => attacks(queen, square)) ? 'error' : 'move');
    setQueens([...queens, square]);
  };

  const shown = phase === 'setup' ? FIRST_LOOK[size] : queens;
  const pieces: Partial<Record<string, string>> = {};
  const marks: Partial<Record<string, SquareMark>> = {};
  if (shade && phase === 'playing' && !solved) for (const square of boardSquares(size)) if (queens.some((queen) => attacks(queen, square))) marks[square] = 'attacked';
  for (const queen of shown) {
    pieces[queen] = `/pieces/${appearance.pieceSet}/wQ.svg`;
    if (phase !== 'setup') {
      if (clash.has(queen)) marks[queen] = 'wrong';
      else if (known) marks[queen] = 'missed';
      else if (solved) marks[queen] = 'correct';
      else delete marks[queen];
    }
  }

  const status = known
    ? 'You have found this one before. Try another.'
    : solved
      ? 'Solved!'
      : clash.size > 0
        ? 'The red queens attack each other.'
        : `Place ${size} queens so that none attacks another.`;
  const count = `${queens.length}/${size}`;
  const left = QUEENS_SOLUTIONS[size] - here;
  const bigger = QUEENS_SIZES[QUEENS_SIZES.indexOf(size) + 1];

  const tools = (
    <div className="grid grid-cols-2 gap-2.5">
      <button type="button" onClick={() => setQueens([])} disabled={queens.length === 0 || (solved && !known)} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:opacity-50`} data-testid="queens-clear">
        <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" /> Clear
      </button>
      <button type="button" aria-pressed={shade} onClick={() => setShade((on) => !on)} className={`${SECONDARY_BUTTON_CLASS} ${shade ? '!border-[#39ff88] !text-[#39ff88]' : ''}`} data-testid="queens-shade">
        Attacked squares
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
      board={<CoordinateBoard orientation="white" theme={appearance.boardTheme} size={size} marks={marks} pieces={pieces} named toggles onSquareClick={phase === 'playing' && !(solved && !known) ? tap : undefined} />}
      panel={
        phase === 'finished' ? (
          <RunEnd
            title="Solved!"
            score={`${here}/${QUEENS_SOLUTIONS[size]}`}
            scoreTestId="queens-found"
            label={`solutions found on ${size}×${size}`}
            xpKey={`queens-${runRef.current}`}
            path={PATH}
            onAgain={left > 0 ? () => start(size) : bigger ? () => start(bigger) : undefined}
            againLabel={left > 0 ? 'Find another one' : 'Bigger board'}
            back={left > 0 && bigger ? { label: 'Bigger board', onClick: () => start(bigger) } : { label: 'Settings', onClick: () => setPhase('setup') }}
            share={{
              text: `I solved the ${size} queens puzzle: ${here} of ${QUEENS_SOLUTIONS[size]} solutions found. Can you beat it? https://www.chesstacticsguide.com${PATH}`,
              card: {
                kicker: '8 Queens',
                title: 'Solved!',
                big: `${here}/${QUEENS_SOLUTIONS[size]}`,
                bigLabel: `solutions found on ${size}×${size}`,
                stats: [
                  { label: 'Time', value: formatDuration(ms) },
                  { label: 'Level', value: String(levelFor(loadXp().total).level) },
                ],
                footer: 'Can you beat it?',
              },
            }}
          >
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Time" value={formatDuration(ms)} />
              <StatTile label="Left to find" value={String(left)} tone="good" />
            </div>
          </RunEnd>
        ) : phase === 'playing' ? (
          <div className={CARD_CLASS} data-testid="queens-run">
            <RunHead xpKey={`queens-${runRef.current}`} onEnd={() => setPhase('setup')} endLabel="End run" />
            <p className="flex items-baseline gap-2 text-sm font-semibold text-white/65">
              <span className="flex items-baseline gap-2 tabular-nums" dir="ltr">
                <strong className="text-5xl font-bold leading-none text-white" data-testid="queens-count">{queens.length}</strong>
                <span>/ {size}</span>
              </span>
              <span>queens on the board</span>
            </p>
            <p className={`min-h-[52px] text-lg font-bold leading-snug ${clash.size > 0 ? 'text-[#ff9a9a]' : solved && !known ? 'text-[#39ff88]' : known ? 'text-amber-200' : 'text-white'}`} role="status" data-testid="queens-status">
              {status}
            </p>
            {wide && tools}
            <p className="text-sm font-medium leading-snug text-white/75">Tap a queen to take it off the board.</p>
          </div>
        ) : (
          <div className={CARD_CLASS} data-testid="queens-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">8 Queens</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">Place the queens so that none of them attacks another. Start with 4 and work up to 8.</p>
            </div>
            <div className="grid grid-cols-5 gap-1 bg-[#0d0d0d] p-1.5 rounded-xl border border-white/10" role="group" aria-label="Queens" data-testid="queens-sizes">
              {QUEENS_SIZES.map((n) => (
                <button key={n} type="button" aria-pressed={size === n} onClick={() => setSize(n)} className={`${segmentClass(size === n)} flex flex-col items-center gap-0.5 !px-0`}>
                  <span>{n}</span>
                  <span className="text-xs font-semibold" dir="ltr">{`${foundOn(n, found)}/${QUEENS_SOLUTIONS[n]}`}</span>
                </button>
              ))}
            </div>
            <p className="text-sm font-semibold text-white/75">The small number is how many solutions you have found.</p>
            <button type="button" onClick={() => start(size)} className={PRIMARY_BUTTON_CLASS} data-testid="queens-start">
              Start
            </button>
          </div>
        )
      }
    />
  );
}
