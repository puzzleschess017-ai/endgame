// Pawn Memory: pawns show for a moment anywhere on the board, then the player taps every square they stood on. One more pawn on every
// level, until the board is full: 4×4, 6×6 or the whole chessboard. The rules are in utils/pawnMemory.ts.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EyeOff } from 'lucide-react';
import CoordinateBoard, { type SquareMark } from '../components/CoordinateBoard';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, SEGMENT_FRAME_CLASS, segmentClass, SettingRow, StatTile } from '../components/panelUi';
import { PhoneMemorize, PhoneTask } from '../components/PhoneBar';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { recordActivity } from '../utils/activity';
import { setPageTitle } from '../utils/pageTitle';
import { loadMemoryBest, loadMemoryMode, loadMemorySeconds, MEMORY_BOARDS, MEMORY_SECONDS, memoryBoard, pickPawns, saveMemoryBest, saveMemoryMode, saveMemorySeconds, startLevels, type MemoryBoard, type MemoryMode, type MemorySeconds } from '../utils/pawnMemory';
import { readSavedUsername } from '../utils/profile';
import type { ShareCardSpec } from '../utils/shareCard';
import { playMoveSound } from '../utils/sound';
import { addXp, levelFor, loadXp } from '../utils/xp';

/** look: the pawns can be seen. find: the player taps. right / wrong: the answer is shown for a moment, then the next level, or the end, by itself. */
type Phase = 'setup' | 'look' | 'find' | 'right' | 'wrong' | 'finished';

const PATH = '/pawn-memory';
const RIGHT_MS = 900;
const WRONG_MS = 2200;
/** The board before the first run. */
const FIRST_LOOK: Record<MemoryMode, string[]> = {
  easy: ['a2', 'b3', 'c1', 'd3'],
  medium: ['b4', 'c2', 'd5', 'e3', 'a1'],
  hard: ['b6', 'c4', 'd5', 'e3', 'f6', 'g4'],
};

function memoryCard(board: MemoryBoard, cleared: number, best: number, isNewBest: boolean): ShareCardSpec {
  return {
    kicker: 'Pawn Memory',
    title: isNewBest ? 'New best!' : 'Run over',
    big: String(cleared),
    bigLabel: cleared === 1 ? 'pawn remembered' : 'pawns remembered',
    stats: [
      { label: 'Board', value: `${board.size}×${board.size}` },
      { label: 'Best', value: `${best}/${board.levels}` },
      { label: 'Level', value: String(levelFor(loadXp().total).level) },
    ],
    footer: 'Can you beat it?',
  };
}

export default function PawnMemoryPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const syncVersion = useSyncVersion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<MemoryMode>(loadMemoryMode);
  const board = memoryBoard(mode);
  const [seconds, setSeconds] = useState<MemorySeconds>(loadMemorySeconds);
  const [from, setFrom] = useState(1);
  const [level, setLevel] = useState(1);
  const [pawns, setPawns] = useState<Set<string>>(() => new Set());
  const [found, setFound] = useState<Set<string>>(() => new Set());
  const [slip, setSlip] = useState<string | null>(null);
  const [leftMs, setLeftMs] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [result, setResult] = useState<{ best: number; isNewBest: boolean } | null>(null);
  /** The best level before this run: it is saved level by level, so at the end it says nothing about the run. */
  const bestBefore = useRef(0);
  const runRef = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => setPageTitle('Chess Memory Test: Remember the Pawns | Chess Tactics Guide'), []);

  const best = useMemo(() => loadMemoryBest(board), [board, phase, syncVersion]);
  const starts = useMemo(() => startLevels(best, board.levels), [best, board]);

  // The pawns are pictures: loaded before the first level, whose pawn stands on the board for little more than a second.
  const pawn = `/pieces/${appearance.pieceSet}/wP.svg`;
  useEffect(() => {
    new Image().src = pawn;
  }, [pawn]);

  const show = useCallback((next: number) => {
    setLevel(next);
    setPawns(pickPawns(next, board.size));
    setFound(new Set());
    setSlip(null);
    setLeftMs(seconds * 1000);
    setPhase('look');
  }, [board, seconds]);

  const start = useCallback((at: number) => {
    runRef.current += 1;
    startedAt.current = Date.now();
    bestBefore.current = loadMemoryBest(board);
    setCleared(0);
    setResult(null);
    show(at);
  }, [show, board]);

  const finish = useCallback((last: number) => {
    setResult({ best: loadMemoryBest(board), isNewBest: last > bestBefore.current });
    recordActivity({ mode: 'memory', ms: Math.min(Date.now() - startedAt.current, 60 * 60_000), correct: 0, wrong: 0 });
    setPhase('finished');
    playMoveSound('success');
  }, [board]);

  const hide = useCallback(() => setPhase('find'), []);

  // The time to look, by the clock: a slow page does not make it longer.
  useEffect(() => {
    if (phase !== 'look') return;
    const end = performance.now() + seconds * 1000;
    const id = window.setInterval(() => {
      const left = end - performance.now();
      if (left <= 0) hide();
      else setLeftMs(left);
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, seconds, pawns, hide]);

  // After an answer it goes on by itself.
  useEffect(() => {
    if (phase !== 'right' && phase !== 'wrong') return;
    const id = window.setTimeout(
      () => {
        if (phase === 'right') return level >= board.levels ? finish(level) : show(level + 1);
        return finish(cleared);
      },
      phase === 'right' ? RIGHT_MS : WRONG_MS,
    );
    return () => window.clearTimeout(id);
  }, [phase, level, cleared, board, show, finish]);

  const choose = (next: MemoryMode) => {
    setMode(next);
    setFrom(1);
    saveMemoryMode(next);
  };

  const tap = (square: string) => {
    if (phase !== 'find' || found.has(square)) return;
    if (!pawns.has(square)) {
      setSlip(square);
      setPhase('wrong');
      playMoveSound('error');
      return;
    }
    const next = new Set(found).add(square);
    setFound(next);
    if (next.size < pawns.size) {
      playMoveSound('move');
      return;
    }
    setCleared(level);
    // Saved at once: a run that is left before its end keeps its best level.
    saveMemoryBest(board, level);
    addXp(board.xp);
    setPhase('right');
    playMoveSound('success');
  };

  const running = phase === 'look' || phase === 'find' || phase === 'right' || phase === 'wrong';
  const answering = phase === 'find' || phase === 'right' || phase === 'wrong';

  const pieces: Partial<Record<string, string>> = {};
  const marks: Partial<Record<string, SquareMark>> = {};
  for (const square of phase === 'setup' ? FIRST_LOOK[mode] : phase === 'find' || phase === 'right' ? found : pawns) pieces[square] = pawn;
  if (answering || phase === 'finished') for (const square of found) marks[square] = 'correct';
  if (phase === 'wrong' || phase === 'finished') for (const square of pawns) if (!found.has(square)) marks[square] = 'missed';
  if (slip && (phase === 'wrong' || phase === 'finished')) marks[slip] = 'wrong';

  const status =
    phase === 'look'
      ? 'Remember the pawns'
      : phase === 'find'
        ? 'Tap where the pawns stood'
        : phase === 'right'
          ? 'All found!'
          : 'No pawn stood there.';

  const count = `${found.size}/${pawns.size}`;

  return (
    <TrainerLayout
      setupFirst={phase === 'setup'}
      playing={running}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={phase === 'setup' ? <PageFaq path={PATH} collapsible /> : undefined}
      phoneBar={
        phase === 'look' ? (
          <PhoneMemorize seconds={Math.ceil(leftMs / 1000)} onReady={hide} text="Remember the pawns" />
        ) : running ? (
          <PhoneTask text={status} right={count} steady />
        ) : undefined
      }
      belowBoard={
        running && !wide ? (
          <div className="flex items-center justify-between gap-3 px-1 text-sm font-semibold text-white/65">
            <span>
              <span>Level</span> <span className="tabular-nums" dir="ltr"><strong className="text-lg font-bold text-white">{level}</strong> / {board.levels}</span>
            </span>
          </div>
        ) : undefined
      }
      board={<CoordinateBoard orientation="white" theme={appearance.boardTheme} marks={marks} pieces={pieces} size={board.size} named onSquareClick={phase === 'find' ? tap : undefined} />}
      panel={
        phase === 'finished' && result ? (
          <RunEnd
            title={cleared >= board.levels ? 'The whole board!' : 'Run over'}
            score={cleared}
            scoreTestId="memory-score"
            label={cleared === 1 ? 'pawn remembered' : 'pawns remembered'}
            isNewBest={result.isNewBest}
            xpKey={`memory-${runRef.current}`}
            path={PATH}
            onAgain={() => start(starts.includes(from) ? from : 1)}
            back={{ label: 'Settings', onClick: () => setPhase('setup') }}
            share={
              cleared > 0
                ? {
                    text: `I remembered ${cleared} ${cleared === 1 ? 'pawn' : 'pawns'} on the ${board.size}×${board.size} board in Pawn Memory. Can you beat it? https://www.chesstacticsguide.com${PATH}`,
                    card: memoryCard(board, cleared, result.best, result.isNewBest),
                  }
                : undefined
            }
          >
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Ended at level" value={String(level)} />
              <StatTile label="Best" value={`${result.best}/${board.levels}`} tone="good" />
            </div>
          </RunEnd>
        ) : running ? (
          <div className={CARD_CLASS} data-testid="memory-run">
            <RunHead xpKey={`memory-${runRef.current}`} onEnd={() => setPhase('setup')} endLabel="End run" />
            <div>
              <p className="flex items-baseline gap-2 text-sm font-semibold text-white/65">
                <span>Level</span>
                <span className="flex items-baseline gap-2 tabular-nums" dir="ltr">
                  <strong className="text-5xl font-bold leading-none text-white" data-testid="memory-level">{level}</strong>
                  <span>/ {board.levels}</span>
                </span>
              </p>
              </div>
            <p className={`min-h-[52px] text-lg font-bold leading-snug ${phase === 'wrong' ? 'text-[#ff9a9a]' : phase === 'right' ? 'text-[#39ff88]' : 'text-white'}`} role="status" data-testid="memory-status">
              {status}
            </p>
            <div className="flex flex-col gap-2">
              <p className="flex items-baseline justify-between text-sm font-semibold text-white/65">
                <span>{phase === 'look' ? 'Time left' : 'Found'}</span>
                <strong className="text-lg font-bold text-[#39ff88] tabular-nums" dir="ltr" data-testid="memory-count">{phase === 'look' ? Math.ceil(leftMs / 1000) : count}</strong>
              </p>
              <div className="h-2 rounded-full bg-[#0d0d0d] overflow-hidden" aria-hidden="true">
                <div className="h-full bg-[#39ff88]" style={{ width: `${phase === 'look' ? (leftMs / (seconds * 1000)) * 100 : (found.size / pawns.size) * 100}%` }} />
              </div>
            </div>
            <button type="button" onClick={hide} disabled={phase !== 'look'} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:invisible`} data-testid="memory-ready">
              <EyeOff className="w-4 h-4" aria-hidden="true" /> I&apos;m ready
            </button>
          </div>
        ) : (
          <div className={CARD_CLASS} data-testid="memory-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Pawn Memory</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
                The pawns show for a moment, then they are gone. Tap every square they stood on.
              </p>
              <p className="mt-1 text-sm font-medium text-white/75 leading-relaxed">One wrong square ends the run.</p>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-[#0d0d0d] p-1.5 rounded-xl border border-white/10" role="group" aria-label="Difficulty" data-testid="memory-modes">
              {MEMORY_BOARDS.map((option) => (
                <button key={option.id} type="button" aria-pressed={mode === option.id} onClick={() => choose(option.id)} className={`${segmentClass(mode === option.id)} flex flex-col items-center gap-0.5`}>
                  <span>{option.label}</span>
                  <span className="text-xs font-semibold" dir="ltr">{`${option.size}×${option.size}`}</span>
                </button>
              ))}
            </div>
            <SettingRow label="Time to memorize">
              <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`} role="group" aria-label="Time to memorize" data-testid="memory-seconds">
                {MEMORY_SECONDS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={seconds === value}
                    onClick={() => {
                      setSeconds(value);
                      saveMemorySeconds(value);
                    }}
                    className={segmentClass(seconds === value, true)}
                  >
                    {`${value} seconds`}
                  </button>
                ))}
              </div>
            </SettingRow>
            {starts.length > 1 && (
              <SettingRow label="Start at level">
                <div className={`flex ${SEGMENT_FRAME_CLASS}`} role="group" aria-label="Start at level" data-testid="memory-starts">
                  {starts.map((value) => (
                    <button key={value} type="button" aria-pressed={from === value} onClick={() => setFrom(value)} className={`${segmentClass(from === value, true)} flex-1 min-w-0 !px-0`}>
                      {value}
                    </button>
                  ))}
                </div>
              </SettingRow>
            )}
            {best > 0 && <p className="text-sm font-semibold text-white/75 tabular-nums">{`Your best: ${best}`}</p>}
            <button type="button" onClick={() => start(starts.includes(from) ? from : 1)} className={PRIMARY_BUTTON_CLASS} data-testid="memory-start">
              Start
            </button>
          </div>
        )
      }
    />
  );
}
