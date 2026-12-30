// Loose Pieces: a position from a real game, and the player presses every piece nobody defends. When all of them are found the next position
// comes; a press on a defended piece costs time. One minute. The rules are in utils/loosePieces.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import CoordinateBoard, { type SquareMark } from '../components/CoordinateBoard';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, StatTile } from '../components/panelUi';
import { PhoneTask } from '../components/PhoneBar';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { recordActivity } from '../utils/activity';
import { errorText } from '../utils/errorText';
import { fetchLoose, loadLooseBest, LOOSE_PENALTY, LOOSE_SECONDS, LOOSE_XP, loosePosition, saveLooseBest, type LoosePosition } from '../utils/loosePieces';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp, levelFor, loadXp } from '../utils/xp';

type Phase = 'setup' | 'loading' | 'playing' | 'finished';

const PATH = '/loose-pieces';
/** All found: the position stays for a moment. The clock stands still meanwhile. */
const NEXT_MS = 450;
const WRONG_MS = 700;
const EXAMPLE = loosePosition('r2q1rk1/ppp2ppp/2n5/3bb3/6n1/2N2N2/PPP1BPPP/R1BQ1RK1 w - - 0 1');

export default function LoosePiecesPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const syncVersion = useSyncVersion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<LoosePosition[]>([]);
  const [at, setAt] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [slip, setSlip] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [leftMs, setLeftMs] = useState(LOOSE_SECONDS * 1000);
  const [result, setResult] = useState<{ best: number; isNewBest: boolean } | null>(null);
  const runRef = useRef(0);
  const more = useRef(false);

  useEffect(() => setPageTitle('Loose Pieces: Find the Undefended Pieces | Chess Tactics Guide'), []);
  const best = useMemo(() => loadLooseBest(), [phase, syncVersion]);
  const position = phase === 'setup' || phase === 'loading' ? EXAMPLE : (run[at] ?? EXAMPLE);
  const done = phase === 'playing' && found.length === position.loose.length;

  const start = async () => {
    setError(null);
    setPhase('loading');
    try {
      const positions = await fetchLoose();
      runRef.current += 1;
      setRun(positions);
      setAt(0);
      setFound([]);
      setSlip(null);
      setScore(0);
      setWrong(0);
      setLeftMs(LOOSE_SECONDS * 1000);
      setResult(null);
      setPhase('playing');
    } catch (err) {
      setError(errorText(err, 'Could not load the positions. Check your connection.'));
      setPhase('setup');
    }
  };

  // The clock, by the time that really went by.
  useEffect(() => {
    if (phase !== 'playing' || done) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const gone = now - last;
      last = now;
      setLeftMs((left) => Math.max(0, left - gone));
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, done]);

  useEffect(() => {
    if (phase !== 'playing' || leftMs > 0) return;
    setResult(saveLooseBest(score));
    recordActivity({ mode: 'loose', ms: LOOSE_SECONDS * 1000, correct: score, wrong, puzzles: 0 });
    setPhase('finished');
    playMoveSound('success');
  }, [phase, leftMs, score, wrong]);

  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => {
      setFound([]);
      setSlip(null);
      setAt((n) => n + 1);
    }, NEXT_MS);
    return () => window.clearTimeout(id);
  }, [done]);

  // Somebody very quick needs more positions than one batch has.
  useEffect(() => {
    if (phase !== 'playing' || at < run.length - 5 || more.current) return;
    more.current = true;
    void fetchLoose()
      .then((next) => setRun((now) => [...now, ...next]))
      .catch(() => {})
      .finally(() => (more.current = false));
  }, [phase, at, run.length]);

  useEffect(() => {
    if (!slip) return;
    const id = window.setTimeout(() => setSlip(null), WRONG_MS);
    return () => window.clearTimeout(id);
  }, [slip]);

  const tap = (square: string) => {
    const piece = position.pieces[square];
    // An empty square, a king or a pawn is no answer, so it costs nothing.
    if (!piece || piece[1] === 'K' || piece[1] === 'P' || found.includes(square) || done) return;
    if (position.loose.includes(square)) {
      setFound([...found, square]);
      setScore((n) => n + 1);
      setSlip(null);
      addXp(LOOSE_XP);
      playMoveSound('capture');
      return;
    }
    setSlip(square);
    setWrong((n) => n + 1);
    setLeftMs((left) => Math.max(0, left - LOOSE_PENALTY * 1000));
    playMoveSound('error');
  };

  const pieces = Object.fromEntries(Object.entries(position.pieces).map(([square, piece]) => [square, `/pieces/${appearance.pieceSet}/${piece}.svg`]));
  const marks: Partial<Record<string, SquareMark>> = {};
  if (phase === 'finished') for (const square of position.loose) marks[square] = 'missed';
  if (phase === 'setup' || phase === 'loading') for (const square of EXAMPLE.loose) marks[square] = 'correct';
  else for (const square of found) marks[square] = 'correct';
  if (slip) marks[slip] = 'wrong';

  const seconds = Math.ceil(leftMs / 1000);
  const status = slip ? `Defended: ${LOOSE_PENALTY} seconds lost.` : 'Tap every piece nobody defends.';
  const count = `${found.length}/${position.loose.length}`;

  return (
    <TrainerLayout
      setupFirst={phase === 'setup' || phase === 'loading'}
      playing={phase === 'playing'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={phase === 'setup' ? <PageFaq path={PATH} collapsible /> : undefined}
      phoneBar={phase === 'playing' ? <PhoneTask text={status} right={`${seconds} s`} steady /> : undefined}
      belowBoard={
        phase === 'playing' && !wide ? (
          <div className="flex items-center justify-between gap-3 px-1 text-sm font-semibold text-white/75 tabular-nums">
            <span>{`Found here: ${count}`}</span>
            <span>{`Points: ${score}`}</span>
          </div>
        ) : undefined
      }
      board={<CoordinateBoard orientation="white" theme={appearance.boardTheme} marks={marks} pieces={pieces} named onSquareClick={phase === 'playing' ? tap : undefined} />}
      panel={
        phase === 'finished' && result ? (
          <RunEnd
            title="Time!"
            score={score}
            scoreTestId="loose-score"
            label={score === 1 ? 'loose piece found' : 'loose pieces found'}
            isNewBest={result.isNewBest}
            toBeat={{ mine: score, best: result.best }}
            xpKey={`loose-${runRef.current}`}
            path={PATH}
            onAgain={() => void start()}
            back={{ label: 'Back', onClick: () => setPhase('setup') }}
            share={
              score > 0
                ? {
                    text: `I found ${score} loose pieces in a minute. Can you beat it? https://www.chesstacticsguide.com${PATH}`,
                    card: {
                      kicker: 'Loose Pieces',
                      title: result.isNewBest ? 'New best!' : 'Time!',
                      big: String(score),
                      bigLabel: score === 1 ? 'loose piece found' : 'loose pieces found',
                      stats: [
                        { label: 'Best', value: String(result.best) },
                        { label: 'Level', value: String(levelFor(loadXp().total).level) },
                      ],
                      footer: 'Can you beat it?',
                    },
                  }
                : undefined
            }
          >
            <div className="grid grid-cols-3 gap-2.5">
              <StatTile label="Positions" value={String(at)} />
              <StatTile label="Wrong" value={String(wrong)} tone="bad" />
              <StatTile label="Best" value={String(result.best)} tone="good" />
            </div>
          </RunEnd>
        ) : phase === 'playing' ? (
          <div className={CARD_CLASS} data-testid="loose-run">
            <RunHead xpKey={`loose-${runRef.current}`} onEnd={() => setPhase('setup')} endLabel="End run (not saved)" />
            <div className="flex items-end justify-between gap-3">
              <span className={`text-5xl font-bold leading-none tabular-nums ${seconds <= 10 ? 'text-[#ff7a7a]' : 'text-white'}`} dir="ltr" data-testid="loose-clock">{`${seconds} s`}</span>
              <span className="text-sm font-semibold text-white/75">
                <span>Points</span> <strong className="text-2xl font-bold text-[#39ff88] tabular-nums" data-testid="loose-points">{score}</strong>
              </span>
            </div>
            <p className={`min-h-[52px] text-lg font-bold leading-snug ${slip ? 'text-[#ff9a9a]' : 'text-white'}`} role="status" data-testid="loose-status">
              {status}
            </p>
            <div className="flex flex-col gap-2">
              <p className="flex items-baseline justify-between text-sm font-semibold text-white/75">
                <span>Found in this position</span>
                <strong className="text-lg font-bold text-[#39ff88] tabular-nums" dir="ltr">{count}</strong>
              </p>
              <div className="h-2 rounded-full bg-[#0d0d0d] overflow-hidden" aria-hidden="true">
                <div className="h-full bg-[#39ff88]" style={{ width: `${(found.length / position.loose.length) * 100}%` }} />
              </div>
            </div>
          </div>
        ) : (
          <div className={CARD_CLASS} data-testid="loose-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Loose Pieces</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">Find every piece that no piece of its own side defends, White and Black. The green ones here are loose.</p>
              <p className="mt-1 text-sm font-medium text-white/75 leading-relaxed">You have one minute. Kings and pawns do not count, and a defended piece costs 3 seconds.</p>
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-[#ffd2cc]">
                {error}
              </p>
            )}
            {best > 0 && <p className="text-sm font-semibold text-white/75 tabular-nums">{`Your best: ${best}`}</p>}
            <button type="button" onClick={() => void start()} disabled={phase === 'loading'} className={PRIMARY_BUTTON_CLASS} data-testid="loose-start">
              {phase === 'loading' ? 'Loading…' : 'Start'}
            </button>
          </div>
        )
      }
    />
  );
}
