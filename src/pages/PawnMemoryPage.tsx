// Pawn Memory: pawns show for a moment anywhere on the board, then the player taps every square they stood on. One more pawn on every
// level, up to the whole board. The rules are in utils/pawnMemory.ts.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EyeOff } from 'lucide-react';
import CoordinateBoard, { type SquareMark } from '../components/CoordinateBoard';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, segmentClass, StatTile } from '../components/panelUi';
import { PhoneMemorize, PhoneTask } from '../components/PhoneBar';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { recordActivity } from '../utils/activity';
import { setPageTitle } from '../utils/pageTitle';
import { loadMemoryBest, lookMs, MEMORY_LEVELS, MEMORY_LIVES, MEMORY_XP, pickPawns, saveMemoryBest, startLevels } from '../utils/pawnMemory';
import { readSavedUsername } from '../utils/profile';
import type { ShareCardSpec } from '../utils/shareCard';
import { playMoveSound } from '../utils/sound';
import { addXp, levelFor, loadXp } from '../utils/xp';

/** look: the pawns can be seen. find: the player taps. right / wrong: the answer is shown for a moment, then it goes on by itself. */
type Phase = 'setup' | 'look' | 'find' | 'right' | 'wrong' | 'finished';

const PATH = '/pawn-memory';
const RIGHT_MS = 900;
const WRONG_MS = 2200;
/** The board before the first run. */
const FIRST_LOOK = ['b6', 'c4', 'd5', 'e3', 'f6', 'g4'];

function memoryCard(cleared: number, best: number, isNewBest: boolean): ShareCardSpec {
  return {
    kicker: 'Pawn Memory',
    title: isNewBest ? 'New best!' : 'Run over',
    big: String(cleared),
    bigLabel: cleared === 1 ? 'pawn remembered' : 'pawns remembered',
    stats: [
      { label: 'Best', value: `${best}/${MEMORY_LEVELS}` },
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
  const [from, setFrom] = useState(1);
  const [level, setLevel] = useState(1);
  const [pawns, setPawns] = useState<Set<string>>(() => new Set(FIRST_LOOK));
  const [found, setFound] = useState<Set<string>>(() => new Set());
  const [slip, setSlip] = useState<string | null>(null);
  const [lives, setLives] = useState(MEMORY_LIVES);
  const [leftMs, setLeftMs] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [result, setResult] = useState<{ best: number; isNewBest: boolean } | null>(null);
  /** The best level before this run: it is saved level by level, so at the end it says nothing about the run. */
  const bestBefore = useRef(0);
  const runRef = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => setPageTitle('Chess Memory Test: Remember the Pawns | Chess Tactics Guide'), []);

  const best = useMemo(() => loadMemoryBest(), [phase, syncVersion]);
  const starts = useMemo(() => startLevels(best), [best]);

  // The pawns are pictures: loaded before the first level, whose pawn stands on the board for little more than a second.
  const pawn = `/pieces/${appearance.pieceSet}/wP.svg`;
  useEffect(() => {
    new Image().src = pawn;
  }, [pawn]);

  const show = useCallback((next: number) => {
    setLevel(next);
    setPawns(pickPawns(next));
    setFound(new Set());
    setSlip(null);
    setLeftMs(lookMs(next));
    setPhase('look');
  }, []);

  const start = useCallback((at: number) => {
    runRef.current += 1;
    startedAt.current = Date.now();
    bestBefore.current = loadMemoryBest();
    setLives(MEMORY_LIVES);
    setCleared(0);
    setResult(null);
    show(at);
  }, [show]);

  const finish = useCallback((last: number) => {
    setResult({ best: loadMemoryBest(), isNewBest: last > bestBefore.current });
    recordActivity({ mode: 'memory', ms: Math.min(Date.now() - startedAt.current, 60 * 60_000), correct: 0, wrong: 0 });
    setPhase('finished');
    playMoveSound('success');
  }, []);

  const hide = useCallback(() => setPhase('find'), []);

  // The time to look, by the clock: a slow page does not make it longer.
  useEffect(() => {
    if (phase !== 'look') return;
    const end = performance.now() + lookMs(level);
    const id = window.setInterval(() => {
      const left = end - performance.now();
      if (left <= 0) hide();
      else setLeftMs(left);
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, level, pawns, hide]);

  // After an answer it goes on by itself.
  useEffect(() => {
    if (phase !== 'right' && phase !== 'wrong') return;
    const id = window.setTimeout(
      () => {
        if (phase === 'right') return level >= MEMORY_LEVELS ? finish(level) : show(level + 1);
        return lives <= 0 ? finish(cleared) : show(level);
      },
      phase === 'right' ? RIGHT_MS : WRONG_MS,
    );
    return () => window.clearTimeout(id);
  }, [phase, level, lives, cleared, show, finish]);

  const tap = (square: string) => {
    if (phase !== 'find' || found.has(square)) return;
    if (!pawns.has(square)) {
      setSlip(square);
      setLives(lives - 1);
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
    saveMemoryBest(level);
    addXp(MEMORY_XP);
    setPhase('right');
    playMoveSound('success');
  };

  const running = phase === 'look' || phase === 'find' || phase === 'right' || phase === 'wrong';
  const answering = phase === 'find' || phase === 'right' || phase === 'wrong';

  const pieces: Partial<Record<string, string>> = {};
  const marks: Partial<Record<string, SquareMark>> = {};
  for (const square of phase === 'find' || phase === 'right' ? found : pawns) pieces[square] = pawn;
  if (answering) for (const square of found) marks[square] = 'correct';
  if (phase === 'wrong') for (const square of pawns) if (!found.has(square)) marks[square] = 'missed';
  if (slip) marks[slip] = 'wrong';

  const status =
    phase === 'look'
      ? 'Remember the pawns'
      : phase === 'find'
        ? 'Tap where the pawns stood'
        : phase === 'right'
          ? 'All found!'
          : lives > 0
            ? 'No pawn stood there. The level starts again.'
            : 'No pawn stood there.';

  const hearts = (
    <span className="flex items-center gap-1 text-2xl leading-none" role="img" aria-label={`${lives} of ${MEMORY_LIVES} lives left`} data-testid="lives">
      {Array.from({ length: MEMORY_LIVES }, (_, i) => (
        <span key={i} aria-hidden="true" className={i < lives ? 'text-[#ff5c7a]' : 'text-white/20'}>
          {i < lives ? '♥' : '♡'}
        </span>
      ))}
    </span>
  );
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
              <span>Level</span> <strong className="text-lg font-bold text-white tabular-nums">{level}</strong>
            </span>
            {hearts}
          </div>
        ) : undefined
      }
      board={<CoordinateBoard orientation="white" theme={appearance.boardTheme} marks={marks} pieces={pieces} named onSquareClick={phase === 'find' ? tap : undefined} />}
      panel={
        phase === 'finished' && result ? (
          <RunEnd
            title={cleared >= MEMORY_LEVELS ? 'The whole board!' : 'Run over'}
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
                    text: `I remembered ${cleared} ${cleared === 1 ? 'pawn' : 'pawns'} in Pawn Memory. Can you beat it? https://www.chesstacticsguide.com${PATH}`,
                    card: memoryCard(cleared, result.best, result.isNewBest),
                  }
                : undefined
            }
          >
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Ended at level" value={String(level)} />
              <StatTile label="Best" value={`${result.best}/${MEMORY_LEVELS}`} tone="good" />
            </div>
          </RunEnd>
        ) : running ? (
          <div className={CARD_CLASS} data-testid="memory-run">
            <RunHead xpKey={`memory-${runRef.current}`} onEnd={() => setPhase('setup')} endLabel="End run" />
            <div className="flex items-end justify-between gap-3">
              <p className="flex items-baseline gap-2 text-sm font-semibold text-white/65">
                <span>Level</span>
                <span className="flex items-baseline gap-2 tabular-nums" dir="ltr">
                  <strong className="text-5xl font-bold leading-none text-white" data-testid="memory-level">{level}</strong>
                  <span>/ {MEMORY_LEVELS}</span>
                </span>
              </p>
              {hearts}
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
                <div className="h-full bg-[#39ff88]" style={{ width: `${phase === 'look' ? (leftMs / lookMs(level)) * 100 : (found.size / pawns.size) * 100}%` }} />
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
            </div>
            <ul className="flex flex-col gap-1.5 text-sm font-medium text-white/80">
              <li>One pawn on level 1, one more on every level, up to the whole board.</li>
              <li>{`You have ${MEMORY_LIVES} lives. A wrong square costs one.`}</li>
            </ul>
            {starts.length > 1 && (
              <div className="space-y-2">
                <span className="text-sm font-semibold text-white">Start at level</span>
                <div className="flex gap-1 bg-[#0d0d0d] p-1.5 rounded-xl border border-white/10" data-testid="memory-starts">
                  {starts.map((value) => (
                    <button key={value} type="button" aria-pressed={from === value} onClick={() => setFrom(value)} className={`${segmentClass(from === value)} flex-1 min-w-0 !px-0`}>
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <p className="text-sm font-semibold text-white/75 tabular-nums">{best > 0 ? `Your best: ${best}` : 'No record yet.'}</p>
            <button type="button" onClick={() => start(starts.includes(from) ? from : 1)} className={PRIMARY_BUTTON_CLASS} data-testid="memory-start">
              Start
            </button>
          </div>
        )
      }
    />
  );
}
