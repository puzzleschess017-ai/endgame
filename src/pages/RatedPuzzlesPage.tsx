// Rated Puzzles: puzzles at the player's level, one after another, with no clock and no end. Every one moves the puzzle rating
// (utils/rating.ts), and the next ones follow it (utils/ratedFeed.ts). A wrong move ends the puzzle and shows the solution.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, TrendingDown, TrendingUp } from '../components/icons';
import ChessboardPanel from '../components/ChessboardPanel';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, SEGMENT_FRAME_CLASS, segmentClass, StatTile } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { numberMoves, pvToSan } from '../engine/uci';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { usePuzzleSolver } from '../hooks/usePuzzleSolver';
import { useSyncVersion } from '../sync';
import type { Puzzle } from '../types';
import { markTrainingStart, recordRunEnd, recordSolvedPuzzle } from '../utils/activity';
import { errorText } from '../utils/errorText';
import { isMotif, MOTIFS, motifLabel } from '../utils/motifs';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { loadRatedChoice, RATED_LEVELS, RatedFeed, saveRatedChoice, type RatedChoice } from '../utils/ratedFeed';
import { formatRating, isProvisional, loadRating, RATING_START } from '../utils/rating';
import type { ShareCardSpec } from '../utils/shareCard';
import { playMoveSound } from '../utils/sound';
import { levelFor, loadXp } from '../utils/xp';

type Phase = 'setup' | 'loading' | 'running' | 'finished';

const PATH = '/rated-puzzles';
/** After a solved puzzle the new rating is seen for a moment, then the next one comes. After a miss the player goes on when ready. */
const NEXT_AFTER_SOLVED_MS = 1000;

const NO_MORE = 'No more puzzles like this near your rating. Choose another motif or level.';

const signed = (n: number) => `${n > 0 ? '+' : ''}${n}`;

function ratingCard(rating: string, change: number, solved: number): ShareCardSpec {
  return {
    kicker: 'Rated Puzzles',
    title: 'My puzzle rating',
    big: rating,
    bigLabel: 'Puzzle rating',
    stats: [
      { label: 'This session', value: signed(change) },
      { label: 'Solved', value: String(solved) },
      { label: 'Level', value: String(levelFor(loadXp().total).level) },
    ],
    footer: 'What is yours?',
  };
}

/** The whole solution from the player's first move on, with the numbers of the moves. */
function solutionOf(puzzle: Puzzle): string {
  const all = pvToSan(puzzle.fen, puzzle.moves, puzzle.moves.length);
  const fields = puzzle.fen.split(' ');
  // After the opponent's first move: the other side is to play, and after a move of Black the number is one higher.
  const after = [fields[0], fields[1] === 'w' ? 'b' : 'w', '-', '-', '0', String(Number(fields[5]) + (fields[1] === 'b' ? 1 : 0))].join(' ');
  return numberMoves(after, all.slice(1));
}

export default function RatedPuzzlesPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const wide = useMediaQuery('(min-width: 1024px)');
  useSyncVersion();

  const [phase, setPhase] = useState<Phase>('setup');
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  /** How the puzzle on the board ended, and what it did to the rating; null while it is played. */
  const [outcome, setOutcome] = useState<{ solved: boolean; change: number } | null>(null);
  const [counts, setCounts] = useState({ solved: 0, wrong: 0 });
  const [error, setError] = useState<string | null>(null);
  const [choice, setChoice] = useState<RatedChoice>(loadRatedChoice);

  const phaseRef = useRef<Phase>('setup');
  const sessionRef = useRef(0);
  const feedRef = useRef<RatedFeed | null>(null);
  const beforeRef = useRef(0);
  const startRatingRef = useRef(0);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | undefined>(undefined);
  const areaRef = useRef<HTMLDivElement | null>(null);

  const go = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  useEffect(() => {
    setPageTitle('Rated Chess Puzzles: Find Your Puzzle Rating | Chess Tactics Guide');
  }, []);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Read at every render: the solver saves the new rating before it calls back, and the counts then change.
  const rating = loadRating();
  const shownRating = formatRating(rating);

  const settle = (solved: boolean) => {
    if (phaseRef.current !== 'running') return;
    const change = Math.round(loadRating().rating) - beforeRef.current;
    setOutcome({ solved, change });
    setCounts((c) => ({ solved: c.solved + (solved ? 1 : 0), wrong: c.wrong + (solved ? 0 : 1) }));
    if (!solved) return;
    recordSolvedPuzzle();
    const session = sessionRef.current;
    timerRef.current = window.setTimeout(() => {
      if (session === sessionRef.current) void showNextRef.current();
    }, NEXT_AFTER_SOLVED_MS);
  };
  const solver = usePuzzleSolver({ mode: 'rated', rated: true, onSolved: () => settle(true), onFailed: () => settle(false) });

  const show = (next: Puzzle) => {
    beforeRef.current = Math.round(loadRating().rating);
    setPuzzle(next);
    setOutcome(null);
    solver.loadPuzzle(next);
  };
  const showNext = async () => {
    window.clearTimeout(timerRef.current);
    const session = sessionRef.current;
    setError(null);
    try {
      const next = await feedRef.current!.next();
      if (session !== sessionRef.current) return;
      if (next) show(next);
      else setError(NO_MORE);
    } catch (err) {
      if (session === sessionRef.current) setError(errorText(err, 'Could not load the next puzzle.'));
    }
  };
  const showNextRef = useRef(showNext);
  showNextRef.current = showNext;

  const choose = (next: RatedChoice) => {
    setChoice(next);
    setError(null);
    saveRatedChoice(next);
  };

  const start = async () => {
    if (phaseRef.current === 'loading') return;
    const session = ++sessionRef.current;
    const known = new Set(loadRating().ids);
    const feed = new RatedFeed({ rating: () => loadRating().rating, isRated: (id) => known.has(id), choice });
    feedRef.current = feed;
    setCounts({ solved: 0, wrong: 0 });
    setOutcome(null);
    setPuzzle(null);
    setError(null);
    solver.reset();
    go('loading');
    let first: Puzzle | null = null;
    let problem: string | null = null;
    try {
      first = await feed.next();
      if (!first) problem = NO_MORE;
    } catch (err) {
      problem = errorText(err, 'Could not load puzzles. Check your connection.');
    }
    if (session !== sessionRef.current) return;
    if (!first) {
      setError(problem);
      go('setup');
      return;
    }
    startRatingRef.current = Math.round(loadRating().rating);
    startedAtRef.current = Date.now();
    markTrainingStart();
    go('running');
    show(first);
  };

  const finish = useCallback(() => {
    window.clearTimeout(timerRef.current);
    sessionRef.current += 1;
    solver.lock();
    if (counts.solved + counts.wrong === 0) {
      solver.reset();
      setPuzzle(null);
      go('setup');
      return;
    }
    // The solved puzzles were counted one by one; the end adds the session.
    recordRunEnd('rated', counts.wrong);
    go('finished');
    playMoveSound('success');
  }, [counts, solver]);

  // After a miss the keyboard goes on with "Next puzzle".
  useEffect(() => {
    if (outcome && !outcome.solved) areaRef.current?.querySelector<HTMLElement>('[data-next]')?.focus({ preventScroll: true });
  }, [outcome]);

  const side = solver.playerColor;
  const task = outcome ? (outcome.solved ? 'Correct!' : 'Wrong move') : puzzle ? `Find the best move for ${side === 'white' ? 'White' : 'Black'}` : 'Loading the next puzzle…';
  const change = Math.round(rating.rating) - startRatingRef.current;
  const xpKey = `rated-${startedAtRef.current}`;

  const changePill = outcome && outcome.change !== 0 && (
    <span className={`inline-flex items-center gap-1 text-xl font-bold leading-none tabular-nums ${outcome.change > 0 ? 'text-[#39ff88]' : 'text-[#ff7a7a]'}`} data-testid="rated-change">
      {outcome.change > 0 ? <TrendingUp className="w-5 h-5" aria-hidden="true" /> : <TrendingDown className="w-5 h-5" aria-hidden="true" />}
      {signed(outcome.change)}
    </span>
  );

  const below = error ? (
    <div role="alert" className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5 flex flex-col gap-2">
      <span>{error}</span>
      {error === NO_MORE ? (
        <button type="button" onClick={finish} className={SECONDARY_BUTTON_CLASS}>
          Finish
        </button>
      ) : (
        <button type="button" onClick={() => void showNext()} className={SECONDARY_BUTTON_CLASS}>
          Try again
        </button>
      )}
    </div>
  ) : outcome && !outcome.solved && puzzle ? (
    <div className="flex flex-col gap-3" data-testid="rated-solution">
      <p className="text-sm font-medium leading-snug text-white/75">
        <span>The solution:</span>{' '}
        <span className="font-semibold text-white" translate="no" dir="ltr">
          {solutionOf(puzzle)}
        </span>
      </p>
      <button type="button" onClick={() => void showNext()} data-next data-testid="rated-next" className={`${PRIMARY_BUTTON_CLASS} !py-3 flex items-center justify-center gap-2`}>
        Next puzzle <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  ) : null;

  return (
    <TrainerLayout
      setupFirst={phase === 'setup'}
      playing={phase === 'running'}
      footer={phase === 'setup' ? <PageFaq path={PATH} collapsible /> : undefined}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={
        phase === 'running' ? (
          <PhoneTask
            side={puzzle ? side : undefined}
            text={task}
            right={
              <span className="inline-flex items-center gap-2">
                {outcome && outcome.change !== 0 && <span className={`text-base ${outcome.change > 0 ? '' : 'text-[#ff7a7a]'}`}>{signed(outcome.change)}</span>}
                <span className="text-violet-200">{shownRating}</span>
              </span>
            }
          />
        ) : undefined
      }
      belowBoard={
        phase === 'running' && !wide ? (
          <div ref={areaRef} className="min-h-[112px]">
            {below}
          </div>
        ) : undefined
      }
      board={<ChessboardPanel {...solver.boardProps} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />}
      panel={
        phase === 'finished' ? (
          <RunEnd
            title="Session over"
            score={shownRating}
            scoreTestId="rated-final"
            label="Your puzzle rating"
            xpKey={xpKey}
            path={PATH}
            onAgain={() => {
              solver.reset();
              setPuzzle(null);
              go('setup');
            }}
            againLabel="More puzzles"
            share={{ text: `My puzzle rating is ${Math.round(rating.rating)}. What is yours? https://www.chesstacticsguide.com${PATH}`, card: ratingCard(shownRating, change, counts.solved) }}
          >
            <div className="grid grid-cols-3 gap-2.5">
              <StatTile label="This session" value={signed(change)} tone={change < 0 ? 'bad' : 'good'} />
              <StatTile label="Solved" value={String(counts.solved)} />
              <StatTile label="Wrong" value={String(counts.wrong)} />
            </div>
          </RunEnd>
        ) : phase === 'running' ? (
          <div className={CARD_CLASS} data-testid="rated-run">
            <RunHead xpKey={xpKey} onEnd={finish} endLabel="Finish" />
            <div>
              <p className="text-sm font-semibold text-violet-200/90">Your puzzle rating</p>
              <p className="mt-1 flex items-end gap-3">
                <span className="text-5xl font-bold tracking-tight tabular-nums text-white leading-none" data-testid="rated-now">
                  {shownRating}
                </span>
                {changePill}
              </p>
              {choice.motif && <p className="mt-2 text-sm font-semibold text-white/65">{motifLabel(choice.motif)}</p>}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <StatTile label="Solved" value={String(counts.solved)} tone="good" />
              <StatTile label="Wrong" value={String(counts.wrong)} tone="bad" />
              <StatTile label="Puzzle rating" value={puzzle ? String(puzzle.rating) : '–'} />
            </div>
            {wide && (
              <>
                <p className={`flex items-center gap-2 text-[17px] font-bold ${outcome ? (outcome.solved ? 'text-[#39ff88]' : 'text-[#ff7a7a]') : 'text-white'}`} aria-live="polite" data-testid="status">
                  {puzzle && !outcome && <SideDisc side={side} />}
                  <span>{task}</span>
                </p>
                <div ref={areaRef} className="min-h-[96px]">
                  {below}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className={CARD_CLASS} data-testid="rated-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Rated Puzzles</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
                Puzzles at your level, one after another. Solve one and your rating goes up, miss one and it goes down.
              </p>
            </div>
            {rating.games > 0 && (
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-violet-200/90">Your puzzle rating</p>
                  <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums text-white leading-none" data-testid="rated-now">
                    {shownRating}
                  </p>
                </div>
                <a href="/statistics" className="text-sm font-semibold text-white/65 hover:text-white underline underline-offset-4">
                  See the chart
                </a>
              </div>
            )}
            <ul className="flex flex-col gap-1.5 text-sm font-medium text-white/80">
              {(rating.games === 0 || isProvisional(rating)) && <li>{`Everybody starts at ${RATING_START}. After about ten puzzles you see how strong you are.`}</li>}
              <li>No clock: take your time. One wrong move ends the puzzle.</li>
            </ul>
            {/* The first column is as wide as the longer word ("Schwierigkeit"). */}
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2.5 text-[13px] font-semibold text-white">
              <span>Difficulty</span>
              <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`} role="group" aria-label="Difficulty">
                {RATED_LEVELS.map((l) => (
                  <button key={l.value} type="button" aria-pressed={choice.level === l.value} data-testid={`rated-${l.value}`} onClick={() => choose({ ...choice, level: l.value })} className={`${segmentClass(choice.level === l.value, true)} !px-0.5`}>
                    {l.label}
                  </button>
                ))}
              </div>
              <span>Motif</span>
              <select
                aria-label="Motif"
                data-testid="rated-motif"
                value={choice.motif ?? ''}
                onChange={(e) => choose({ level: choice.level, ...(isMotif(e.target.value) ? { motif: e.target.value } : {}) })}
                className="w-full min-h-[44px] rounded-xl bg-[#0d0d0d] border border-white/10 px-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-[#39ff88] cursor-pointer"
              >
                <option value="">Every motif</option>
                {MOTIFS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            {error && (
              <div role="alert" className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5">
                {error}
              </div>
            )}
            <button type="button" onClick={() => void start()} disabled={phase === 'loading'} className={PRIMARY_BUTTON_CLASS} data-testid="rated-start">
              {phase === 'loading' ? 'Loading puzzles…' : 'Start'}
            </button>
          </div>
        )
      }
    />
  );
}
