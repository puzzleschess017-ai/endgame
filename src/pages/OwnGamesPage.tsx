import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ExternalLink, Search, XCircle } from 'lucide-react';
import ChessboardPanel from '../components/ChessboardPanel';
import {
  CARD_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  SEGMENT_FRAME_CLASS,
  SettingRow,
  StatTile,
  segmentClass,
} from '../components/panelUi';
import TrainerLayout from '../components/TrainerLayout';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import { useAppearance } from '../hooks/useAppearance';
import type { Puzzle } from '../types';
import { readSavedUsername } from '../utils/profile';
import { recordActivity, recordSolvedPuzzle } from '../utils/activity';
import { setPageTitle } from '../utils/pageTitle';
import { UciEngine, EngineMissingError } from '../engine/client';
import {
  findMissed,
  verdictFromLines,
  gamePositions,
  isUsername,
  loadOwnGames,
  saveOwnGames,
  type GameSite,
  type OwnGame,
  type OwnGamesStore,
  type OwnPuzzle,
  type Verdict,
} from '../utils/ownGames';

const INPUT_CLASS =
  'flex-1 min-w-0 rounded-xl bg-[#101b2f] border border-white/20 px-3 py-2.5 text-base font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#39ff88]';

/** How deep the engine looks at each position: enough to see short mates and tactics, fast enough for 20 games. */
const DEPTH = 12;
const COUNTS = [10, 20, 50] as const;

type Phase = 'form' | 'loading' | 'analysing' | 'list' | 'training' | 'result';

const SITE_LABEL: Record<GameSite, string> = { lichess: 'Lichess', chesscom: 'Chess.com' };

/** One search, to the end: the best line's verdict for the side to move. */
function verdictOf(engine: UciEngine, fen: string): Promise<Verdict> {
  return new Promise((resolve) => {
    engine.analyse(fen, DEPTH, (update) => {
      if (!update.done) return;
      resolve(verdictFromLines(update.lines));
    });
  });
}

/** What was missed, short: "Missed mate in 2" or "Missed tactic". */
function missedLabel(p: OwnPuzzle): string {
  return p.kind === 'mate' ? `Missed mate in ${p.mateIn}` : 'Missed tactic';
}

/** The task while solving. */
function taskOf(p: OwnPuzzle): string {
  return p.kind === 'mate' ? `You missed a mate in ${p.mateIn} here. Find it.` : 'There was a winning move here. Find it.';
}

/**
 * Puzzles from your games: your recent games on Lichess or Chess.com, every position searched by the engine in this
 * browser, and the moves where you missed something become puzzles (src/utils/ownGames.ts).
 */
export default function OwnGamesPage() {
  useEffect(() => setPageTitle('Puzzles From Your Games | Chess Tactics Guide'), []);
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const [store, setStore] = useState<OwnGamesStore | null>(() => loadOwnGames());
  const [site, setSite] = useState<GameSite>(() => store?.site ?? 'lichess');
  const [user, setUser] = useState(() => store?.user ?? '');
  const [count, setCount] = useState<(typeof COUNTS)[number]>(10);
  const [phase, setPhase] = useState<Phase>(() => (store && store.puzzles.length > 0 ? 'list' : 'form'));
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({ game: 0, games: 0, ply: 0, plies: 0, found: 0 });
  const cancelRef = useRef(false);
  const engineRef = useRef<UciEngine | null>(null);
  useEffect(() => () => engineRef.current?.dispose(), []);

  // Training
  const [queue, setQueue] = useState<OwnPuzzle[]>([]);
  const [index, setIndex] = useState(0);
  const [outcome, setOutcome] = useState<{ solved: boolean; answer: string | null } | null>(null);
  const [score, setScore] = useState({ solved: 0, missed: 0 });
  const startedAt = useRef(0);

  const open = useMemo(() => (store?.puzzles ?? []).filter((p) => !p.solved), [store]);

  const analyse = async () => {
    const name = user.trim();
    if (!isUsername(name)) {
      setError(site === 'lichess' ? 'Type your username on Lichess.' : 'Type your username on Chess.com.');
      return;
    }
    setError(null);
    setPhase('loading');
    cancelRef.current = false;
    let games: OwnGame[];
    try {
      const res = await fetch(`/api/own-games?site=${site}&user=${encodeURIComponent(name)}&max=${count}`);
      const data = (await res.json()) as { games?: OwnGame[]; error?: string };
      if (!res.ok || !Array.isArray(data.games)) throw new Error(data.error || 'The games could not be loaded.');
      games = data.games;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The games could not be loaded.');
      setPhase('form');
      return;
    }
    const same = store && store.site === site && store.user.toLowerCase() === name.toLowerCase();
    const base: OwnGamesStore = same ? store : { site, user: name, analysed: [], puzzles: [] };
    const fresh = games.filter((g) => !base.analysed.includes(g.id));
    if (fresh.length === 0) {
      setStore(base);
      saveOwnGames(base);
      setError(games.length === 0 ? 'No games found for this player.' : null);
      setPhase(base.puzzles.length > 0 ? 'list' : 'form');
      if (games.length > 0 && base.puzzles.length === 0) setError('No new games since the last search.');
      return;
    }

    if (!engineRef.current) engineRef.current = new UciEngine(undefined, 3);
    try {
      await engineRef.current.start();
    } catch (err) {
      setError(err instanceof EngineMissingError ? 'The engine is not available here right now.' : 'The engine could not start.');
      setPhase('form');
      return;
    }
    setPhase('analysing');
    let current = base;
    let found = 0;
    for (let g = 0; g < fresh.length; g++) {
      if (cancelRef.current) break;
      const game = fresh[g];
      const positions = gamePositions(game.moves);
      const verdicts: Verdict[] = [];
      for (let i = 0; i < positions.length; i++) {
        if (cancelRef.current) break;
        setProgress({ game: g + 1, games: fresh.length, ply: i + 1, plies: positions.length, found });
        verdicts.push(await verdictOf(engineRef.current, positions[i].fen));
      }
      if (cancelRef.current) break;
      const puzzles = findMissed(game, positions, verdicts, null);
      found += puzzles.length;
      current = { ...current, analysed: [...current.analysed, game.id], puzzles: [...puzzles, ...current.puzzles].slice(0, 300) };
      setStore(current);
      saveOwnGames(current);
    }
    setProgress((p) => ({ ...p, found }));
    setPhase('list');
  };

  const finishOne = useCallback((puzzle: Puzzle, solved: boolean, answer: string | null) => {
    if (solved) {
      recordSolvedPuzzle();
      setStore((s) => {
        if (!s) return s;
        const next = { ...s, puzzles: s.puzzles.map((p) => (p.puzzleId === puzzle.puzzleId ? { ...p, solved: true } : p)) };
        saveOwnGames(next);
        return next;
      });
    }
    setScore((sc) => (solved ? { ...sc, solved: sc.solved + 1 } : { ...sc, missed: sc.missed + 1 }));
    setOutcome({ solved, answer });
    setPhase('result');
  }, []);
  const solver = usePuzzleSolver({
    mode: 'streak',
    onSolved: useCallback((p: Puzzle) => finishOne(p, true, null), [finishOne]),
    onFailed: useCallback((p: Puzzle, info: FailedInfo) => finishOne(p, false, info.expectedSan), [finishOne]),
  });

  const train = () => {
    if (open.length === 0) return;
    startedAt.current = Date.now();
    setScore({ solved: 0, missed: 0 });
    setQueue(open);
    setIndex(0);
    setOutcome(null);
    setPhase('training');
    solver.loadPuzzle(open[0]);
  };
  const next = () => {
    if (index + 1 < queue.length) {
      setIndex(index + 1);
      setOutcome(null);
      setPhase('training');
      solver.loadPuzzle(queue[index + 1]);
      return;
    }
    recordActivity({ mode: 'streak', ms: Date.now() - startedAt.current, correct: score.solved, wrong: score.missed, puzzles: 0 });
    setPhase('list');
  };

  const current = queue[index];
  const playing = phase === 'training' || phase === 'result';

  return (
    <TrainerLayout
      setupFirst={!playing}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      board={<ChessboardPanel {...solver.boardProps} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />}
      panel={
        <div className={CARD_CLASS} data-testid="own-games">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Puzzles from your games</h2>
            <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
              The engine goes through your recent games and finds the chances you missed: a mate in 1, 2 or 3, or a winning tactic (a fork, a
              pin, a free piece) that you did not play. Each one becomes a puzzle.
            </p>
          </div>

          {(phase === 'form' || phase === 'loading') && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void analyse();
              }}
            >
              <SettingRow label="Site">
                <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`}>
                  {(['lichess', 'chesscom'] as GameSite[]).map((s) => (
                    <button key={s} type="button" aria-pressed={site === s} data-testid={`site-${s}`} onClick={() => setSite(s)} className={segmentClass(site === s, true, true)}>
                      {SITE_LABEL[s]}
                    </button>
                  ))}
                </div>
              </SettingRow>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-white">{site === 'lichess' ? 'Your username on Lichess' : 'Your username on Chess.com'}</span>
                <input
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  autoComplete="username"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="e.g. DrNykterstein"
                  data-testid="own-user"
                  className={INPUT_CLASS}
                />
              </label>
              <SettingRow label="Last games">
                <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`}>
                  {COUNTS.map((n) => (
                    <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)} className={segmentClass(count === n, true, true)}>
                      {String(n)}
                    </button>
                  ))}
                </div>
              </SettingRow>
              {count === 50 && <p className="text-sm font-medium text-white/60">50 games take about 10 minutes. You can stop at any time; what is found so far is kept.</p>}
              {error && (
                <p role="alert" className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}
              <button type="submit" disabled={phase === 'loading'} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="own-analyse">
                <Search className="w-4 h-4" aria-hidden="true" />
                {phase === 'loading' ? 'Loading your games…' : 'Find my missed chances'}
              </button>
              <p className="text-xs font-medium text-white/55">The search runs in this browser and takes about a minute for 10 games.</p>
              {store && store.puzzles.length > 0 && (
                <button type="button" onClick={() => setPhase('list')} className={SECONDARY_BUTTON_CLASS}>
                  See the puzzles found
                </button>
              )}
            </form>
          )}

          {phase === 'analysing' && (
            <div className="flex flex-col gap-3" role="status" data-testid="own-progress">
              <p className="text-sm font-semibold text-white">{`Game ${progress.game} of ${progress.games}, move ${progress.ply} of ${progress.plies}`}</p>
              <div className="h-2 rounded-full bg-[#101b2f] overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-[#39ff88] transition-[width] duration-200"
                  style={{ width: `${progress.games ? Math.round((((progress.game - 1) + progress.ply / Math.max(1, progress.plies)) / progress.games) * 100) : 0}%` }}
                />
              </div>
              <p className="text-sm font-medium text-white/70">{`Puzzles found so far: ${progress.found}`}</p>
              <button type="button" onClick={() => (cancelRef.current = true)} className={SECONDARY_BUTTON_CLASS}>
                Stop here
              </button>
            </div>
          )}

          {phase === 'list' && store && (
            <div className="flex flex-col gap-3" data-testid="own-list">
              <div className="grid grid-cols-2 gap-2.5">
                <StatTile label="To solve" value={String(open.length)} tone={open.length > 0 ? 'good' : undefined} />
                <StatTile label="Games searched" value={String(store.analysed.length)} />
              </div>
              {open.length > 0 ? (
                <button type="button" onClick={train} className={PRIMARY_BUTTON_CLASS} data-testid="own-train">
                  {`Train ${open.length === 1 ? 'this puzzle' : `these ${open.length} puzzles`}`}
                </button>
              ) : (
                <p className="text-sm font-medium text-white/70">No open puzzles. Search your newest games for more.</p>
              )}
              <ul className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto">
                {store.puzzles.slice(0, 30).map((p) => (
                  <li key={p.puzzleId} className="flex items-center justify-between gap-3 rounded-lg bg-[#101b2f] border border-white/10 px-3 py-2 text-sm">
                    <span className="text-white/85">
                      {p.solved ? <CheckCircle2 className="inline w-4 h-4 mr-1.5 -mt-0.5 text-[#39ff88]" aria-hidden="true" /> : null}
                      {missedLabel(p)}
                      {p.kind === 'tactic' && <span className="ml-2 font-bold tabular-nums text-[#39ff88]">{`+${(p.gain / 100).toFixed(1)}`}</span>}
                    </span>
                    <a href={p.gameUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1 text-white/60 hover:text-white">
                      Game <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => setPhase('form')} className={SECONDARY_BUTTON_CLASS}>
                Search newer games
              </button>
            </div>
          )}

          {playing && current && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2.5">
                <StatTile label="Puzzle" value={`${index + 1} / ${queue.length}`} />
                <StatTile label="Solved" value={String(score.solved)} tone="good" />
                <StatTile label="Missed" value={String(score.missed)} />
              </div>
              {phase === 'training' && (
                <p className="text-center text-sm font-semibold text-white/80" aria-live="polite">
                  {taskOf(current)}
                </p>
              )}
              {phase === 'result' && outcome && (
                <div className="flex flex-col gap-2.5" role="status" data-testid="own-result">
                  {outcome.solved ? (
                    <p className="flex items-center gap-2 font-bold text-[#39ff88]">
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> That is the move.
                    </p>
                  ) : (
                    <p className="flex items-center gap-2 font-bold text-rose-300">
                      <XCircle className="w-5 h-5" aria-hidden="true" />
                      {outcome.answer ? `Not this time: the move was ${outcome.answer}.` : 'Not this time.'}
                    </p>
                  )}
                  <p className="text-sm font-medium text-white/70">{`In the game you played ${current.played}.`}</p>
                  <a href={current.gameUrl} target="_blank" rel="noopener noreferrer" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 no-underline`}>
                    Open the game <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button type="button" onClick={next} className={PRIMARY_BUTTON_CLASS} data-testid="own-next">
                    {index + 1 < queue.length ? 'Next puzzle' : 'Finish'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      }
    />
  );
}
