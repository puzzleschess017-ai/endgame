import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Chess } from 'chess.js';
import type { Key } from 'chessground/types';
import { CheckCircle2, ExternalLink, Lock, RefreshCw, Search, Swords, UserRoundSearch, XCircle } from 'lucide-react';
import ChessboardPanel from '../components/ChessboardPanel';
import GuestTrialEnd from '../components/GuestTrialEnd';
import PageFaq from '../components/PageFaq';
import { PhoneTask } from '../components/PhoneBar';
import { MISSED_LABEL, missedKind } from '../utils/missedKind';
import PremiumOffer from '../components/PremiumOffer';
import { LockMark, LOCKED_CLASS, UnlockNotice, useLocks } from '../components/locks';
import {
  COMPACT_CARD_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  SEGMENT_FRAME_CLASS,
  SettingRow,
  StatTile,
  segmentClass,
} from '../components/panelUi';
import TrainerLayout from '../components/TrainerLayout';
import { authHeaders, useAuth } from '../auth';
import { UciEngine, EngineMissingError } from '../engine/client';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import { useAppearance } from '../hooks/useAppearance';
import { useSyncVersion } from '../sync';
import type { CycleCountOption, Puzzle } from '../types';
import { ACCESS, ALL_GAMES_COUNTS, checkGamesCount, type GamesCount } from '../utils/access';
import { markTrainingStart, recordActivity, recordSolvedPuzzle, takeTrainingTime } from '../utils/activity';
import { applyUciMove, loadSessionFromStorage, saveSessionToStorage } from '../utils/chessHelpers';
import { scanGame, type Evaluate } from '../utils/gameScan';
import { takeGamesStart } from '../utils/gamesStart';
import { goTo } from '../utils/goTo';
import {
  addGame,
  byImpact,
  EMPTY_STORE,
  expectedChances,
  gameKey,
  isUsername,
  lineText,
  loadOwnGames,
  newestGame,
  pickFree,
  reportTrend,
  saveOwnGames,
  weeklyReport,
  withPlayer,
  type GameSite,
  type OwnGame,
  type OwnGamesStore,
  type OwnPuzzle,
} from '../utils/ownGames';
import { OWN_CYCLES, OWN_SET_MAX, OWN_SET_MIN, ownSession } from '../utils/ownTraining';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';

const SITES: GameSite[] = ['lichess', 'chesscom'];
const SITE_LABEL: Record<GameSite, string> = { lichess: 'Lichess', chesscom: 'Chess.com' };

/** With Premium the page looks for new games by itself, at most once an hour. */
const RECHECK_MS = 60 * 60_000;
/** While many games are searched, what was found is written down now and then, not after every game. */
const SAVE_EVERY_MS = 8_000;

const INPUT_CLASS =
  'w-full min-w-0 rounded-xl bg-[#101b2f] border border-white/20 px-3 py-2.5 text-base font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#39ff88]';

const ICON_BUTTON_CLASS =
  'w-9 h-9 rounded-xl bg-[#101b2f] border border-white/20 hover:border-white text-white flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';

type Phase = 'form' | 'list' | 'training' | 'result';

interface SearchState {
  site: GameSite;
  /** 0 while the games are being loaded. */
  games: number;
  game: number;
  /** How much of this game is done, 0-1. */
  part: number;
}

function missedLabel(p: OwnPuzzle): string {
  if (p.kind === 'mate') return `Missed mate in ${p.mateIn}`;
  // What kind of winning move it was (a fork, a capture…), so the list says more than "a tactic".
  return MISSED_LABEL[missedKind(p.fen, p.moves[0] ?? '', p.line[0] ?? p.moves[1] ?? '')];
}

/** The task while solving. */
function taskOf(p: OwnPuzzle): string {
  return p.kind === 'mate' ? `You missed a mate in ${p.mateIn} here. Find it.` : 'There was a winning move here. Find it.';
}

/** The position of a puzzle as the player had it, for looking at (not playable). */
function positionOf(p: OwnPuzzle) {
  const chess = new Chess(p.fen);
  const uci = p.moves[0];
  applyUciMove(chess, uci);
  const side = chess.turn() === 'w' ? ('white' as const) : ('black' as const);
  return {
    fen: chess.fen(),
    orientation: side,
    turnColor: side,
    dests: new Map<Key, Key[]>(),
    lastMove: [uci.slice(0, 2), uci.slice(2, 4)] as [Key, Key],
    check: chess.inCheck() ? side : (false as const),
    hintArrow: null,
    viewOnly: true,
  };
}

function evaluator(engine: UciEngine): Evaluate {
  return (fen, depth, lines) =>
    new Promise((resolve) => {
      engine.analyse(fen, depth, (update) => update.done && resolve(update.lines), lines);
    });
}

/**
 * Puzzles from your games: your recent games on Lichess and Chess.com, searched by the engine in this browser
 * (src/utils/gameScan.ts). Everybody can see what they missed; solving it needs an account (a few puzzles) or Premium (all,
 * from more games, in Woodpecker cycles, with a weekly report). The limits are in src/utils/access.ts.
 */
export default function OwnGamesPage() {
  useEffect(() => setPageTitle('Chess Puzzles From Your Own Games | Chess Tactics Guide'), []);
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const access = ACCESS[tier].games;
  const locks = useLocks(tier);

  const [store, setStore] = useState<OwnGamesStore | null>(() => loadOwnGames());
  const storeRef = useRef(store);
  storeRef.current = store;
  const known = store?.players.lichess ?? store?.players.chesscom;
  const [site, setSite] = useState<GameSite>(() => (store?.players.chesscom && !store.players.lichess ? 'chesscom' : 'lichess'));
  const [user, setUser] = useState(() => known?.user ?? '');
  const [count, setCount] = useState<GamesCount>(() => access.counts.at(-1)!);
  const [phase, setPhase] = useState<Phase>(() => (store && Object.keys(store.games).length > 0 ? 'list' : 'form'));
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // A plan that ended (or signing out) closes the bigger searches.
  useEffect(() => {
    if (!access.counts.includes(count)) setCount(access.counts.at(-1)!);
  }, [access, count]);

  /** Changes what is kept, starting from what is written down now: the account's copy may have arrived meanwhile. */
  const update = useCallback((change: (store: OwnGamesStore) => OwnGamesStore) => {
    const next = change(loadOwnGames() ?? storeRef.current ?? EMPTY_STORE);
    storeRef.current = next;
    saveOwnGames(next);
    setStore(next);
  }, []);

  // ---- Searching ----

  const [search, setSearch] = useState<SearchState | null>(null);
  const searching = useRef(false);
  const stop = useRef(false);
  const engineRef = useRef<UciEngine | null>(null);
  const saveFound = useRef<() => void>(() => {});
  useEffect(
    () => () => {
      stop.current = true;
      saveFound.current();
      engineRef.current?.dispose();
    },
    [],
  );

  /** Searches the newest games of a player that were not searched yet. False when it could not. */
  const run = useCallback(
    async (where: GameSite, name: string, games: number, options: { newerThan?: number; quiet?: boolean } = {}): Promise<boolean> => {
      if (searching.current) return false;
      searching.current = true;
      stop.current = false;
      setError(null);
      setNote(null);
      setSearch({ site: where, games: 0, game: 0, part: 0 });
      const fail = (message: string) => {
        if (!options.quiet) setError(message);
        return false;
      };
      try {
        let list: OwnGame[];
        try {
          const res = await fetch(`/api/own-games?site=${where}&user=${encodeURIComponent(name)}&max=${games}`, { headers: authHeaders() });
          const data = (await res.json()) as { games?: OwnGame[]; error?: string };
          if (!res.ok || !Array.isArray(data.games)) return fail(data.error || 'The games could not be loaded.');
          list = data.games;
        } catch {
          return fail('The games could not be loaded.');
        }
        if (stop.current) return true;
        if (list.length === 0) return fail('No games found for this player.');
        update((s) => withPlayer(s, where, name));
        if (!options.quiet) setPhase('list');
        const done = storeRef.current?.games ?? {};
        const fresh = list.filter((g) => !done[gameKey(where, g.id)] && g.playedAt > (options.newerThan ?? 0));
        if (fresh.length > 0) {
          engineRef.current ??= new UciEngine(undefined, 3);
          try {
            await engineRef.current.start();
          } catch (err) {
            return fail(err instanceof EngineMissingError ? 'The engine is not available here right now.' : 'The engine could not start.');
          }
          const evaluate = evaluator(engineRef.current);
          let batch: Array<[OwnGame, OwnPuzzle[]]> = [];
          let savedAt = Date.now();
          const save = () => {
            const found = batch;
            batch = [];
            savedAt = Date.now();
            if (found.length > 0) update((s) => found.reduce((all, [g, p]) => addGame(all, g, p), withPlayer(s, where, name)));
          };
          saveFound.current = save;
          let shownAt = 0;
          for (let i = 0; i < fresh.length && !stop.current; i++) {
            const puzzles = await scanGame(
              fresh[i],
              evaluate,
              (at, of) => {
                if (Date.now() - shownAt < 120) return;
                shownAt = Date.now();
                setSearch({ site: where, games: fresh.length, game: i + 1, part: at / of });
              },
              () => stop.current,
            );
            if (!puzzles) break;
            batch.push([fresh[i], puzzles]);
            if (Date.now() - savedAt > SAVE_EVERY_MS) save();
            else setStore((s) => addGame(s ?? EMPTY_STORE, fresh[i], puzzles));
          }
          save();
          saveFound.current = () => {};
        } else if (!options.quiet) {
          setNote('No new games since the last search.');
        }
        update((s) => (s.players[where] ? { ...s, players: { ...s.players, [where]: { ...s.players[where]!, checkedAt: Date.now() } } } : s));
        return true;
      } finally {
        searching.current = false;
        setSearch(null);
      }
    },
    [update],
  );

  /** Looks for games played since the last search, on both sites. */
  const searchNew = useCallback(
    async (games: number, quiet: boolean) => {
      for (const where of SITES) {
        const player = storeRef.current?.players[where];
        if (!player || (quiet && Date.now() - player.checkedAt < RECHECK_MS)) continue;
        // By itself the page only takes games newer than those it knows, never the older ones that were left out.
        await run(where, player.user, games, { newerThan: quiet ? newestGame(storeRef.current!, where) : 0, quiet });
        if (stop.current) return;
      }
    },
    [run],
  );

  // On opening: the name typed on Home is searched at once; with Premium, new games are.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const asked = takeGamesStart();
    if (asked) {
      setSite(asked.site);
      setUser(asked.user);
      void run(asked.site, asked.user, ACCESS.guest.games.counts[0]).then((ok) => !ok && setPhase('form'));
    } else if (access.training && storeRef.current && Object.keys(storeRef.current.games).length > 0) {
      void searchNew(access.counts.at(-1)!, true);
    }
  }, [access, run, searchNew]);

  // The results of the account arrived (another device, or signing in).
  const syncVersion = useSyncVersion();
  useEffect(() => {
    if (searching.current) return;
    const now = loadOwnGames();
    setStore(now);
    if (now && Object.keys(now.games).length > 0) setPhase((p) => (p === 'form' ? 'list' : p));
  }, [syncVersion]);

  // A free account may solve a few: they are picked once the search is over.
  useEffect(() => {
    if (search || !store || !Number.isFinite(access.puzzles) || store.free.length >= access.puzzles || store.puzzles.length <= store.free.length) return;
    update((s) => pickFree(s, access.puzzles));
  }, [search, store, access, update]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = user.trim();
    if (!isUsername(name)) {
      setError(site === 'lichess' ? 'Type your username on Lichess.' : 'Type your username on Chess.com.');
      return;
    }
    void run(site, name, count);
  };

  // ---- What was found ----

  const canSolve = useCallback((p: OwnPuzzle) => access.puzzles === Infinity || (access.puzzles > 0 && (store?.free.includes(p.puzzleId) ?? false)), [access, store]);
  // Everything open: the newest game first. Otherwise those that can be solved, then the rest, the biggest misses first.
  const list = useMemo(() => {
    const all = store?.puzzles ?? [];
    return access.puzzles === Infinity ? all : [...all].sort((a, b) => Number(canSolve(b)) - Number(canSolve(a)) || byImpact(a, b));
  }, [store, access, canSolve]);
  const open = useMemo(() => list.filter((p) => canSolve(p) && !p.solved), [list, canSolve]);
  const locked = list.filter((p) => !canSolve(p)).length;
  const games = Object.keys(store?.games ?? {}).length;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const shown = list.find((p) => p.puzzleId === selectedId) ?? list[0] ?? null;

  // ---- Solving one by one ----

  const [queue, setQueue] = useState<OwnPuzzle[]>([]);
  const [index, setIndex] = useState(0);
  const [outcome, setOutcome] = useState<{ solved: boolean; answer: string | null } | null>(null);
  const [score, setScore] = useState({ solved: 0, missed: 0 });
  const startedAt = useRef(0);

  const finishOne = useCallback(
    (puzzle: Puzzle, solved: boolean, answer: string | null) => {
      if (solved) {
        recordSolvedPuzzle();
        update((s) => ({ ...s, puzzles: s.puzzles.map((p) => (p.puzzleId === puzzle.puzzleId ? { ...p, solved: true } : p)) }));
      }
      setScore((sc) => (solved ? { ...sc, solved: sc.solved + 1 } : { ...sc, missed: sc.missed + 1 }));
      setOutcome({ solved, answer });
      setPhase('result');
    },
    [update],
  );
  const solver = usePuzzleSolver({
    mode: 'streak',
    onSolved: useCallback((p: Puzzle) => finishOne(p, true, null), [finishOne]),
    onFailed: useCallback((p: Puzzle, info: FailedInfo) => finishOne(p, false, info.expectedSan), [finishOne]),
  });

  const start = (puzzles: OwnPuzzle[]) => {
    if (puzzles.length === 0) return;
    startedAt.current = Date.now();
    markTrainingStart();
    setScore({ solved: 0, missed: 0 });
    setQueue(puzzles);
    setIndex(0);
    setOutcome(null);
    setPhase('training');
    solver.loadPuzzle(puzzles[0]);
  };
  const finish = () => {
    if (score.solved + score.missed > 0) recordActivity({ mode: 'streak', ms: takeTrainingTime(), correct: score.solved, wrong: score.missed, puzzles: 0 });
    setSelectedId(null);
    setPhase('list');
  };
  const next = () => {
    if (index + 1 >= queue.length) return finish();
    setIndex(index + 1);
    setOutcome(null);
    setPhase('training');
    solver.loadPuzzle(queue[index + 1]);
  };

  // ---- Woodpecker cycles ----

  const [cycles, setCycles] = useState<CycleCountOption>(OWN_CYCLES[1]);
  const [replacing, setReplacing] = useState(false);
  const trainInCycles = () => {
    const running = loadSessionFromStorage();
    if (running && running.status !== 'all_complete' && !replacing) {
      setReplacing(true);
      return;
    }
    saveSessionToStorage(ownSession(list, cycles, typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())));
    goTo('/woodpecker');
  };

  const current = queue[index];
  const playing = phase === 'training' || phase === 'result';
  const setSize = Math.min(list.length, OWN_SET_MAX);
  const board = playing || !shown || phase === 'form' ? solver.boardProps : { ...solver.boardProps, ...positionOf(shown) };

  return (
    <TrainerLayout
      setupFirst={!playing}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={phase === 'training' && current ? <PhoneTask side={solver.playerColor} text={taskOf(current)} right={`${index + 1}/${queue.length}`} /> : undefined}
      footer={phase === 'form' && !search ? <PageFaq path="/games" collapsible /> : undefined}
      board={<ChessboardPanel {...board} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />}
      panel={
        <div className={COMPACT_CARD_CLASS} data-testid="own-games">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white tracking-tight">What you missed in your games</h2>
              {phase !== 'form' && store && <Players store={store} />}
            </div>
            {phase === 'list' && !search && (
              <div className="flex gap-2 shrink-0">
                {games > 0 && tier !== 'guest' && (
                  <button
                    type="button"
                    onClick={() => void searchNew(access.counts.at(-1)!, false)}
                    title="Search newer games"
                    aria-label="Search newer games"
                    data-testid="own-newer"
                    className={ICON_BUTTON_CLASS}
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button type="button" onClick={() => setPhase('form')} title="Search other games" aria-label="Search other games" data-testid="own-change" className={ICON_BUTTON_CLASS}>
                  <UserRoundSearch className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {phase === 'form' && !search && (
            <form className="flex flex-col gap-3" onSubmit={submit}>
              <p className="text-sm font-medium text-white/75 leading-relaxed">
                Type your username. The engine goes through your newest games and shows the mates and winning moves you missed.
              </p>
              <SettingRow label="Site">
                <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`}>
                  {SITES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={site === s}
                      data-testid={`site-${s}`}
                      onClick={() => {
                        setSite(s);
                        setUser(store?.players[s]?.user ?? (user === store?.players[site]?.user ? '' : user));
                        setError(null);
                      }}
                      className={segmentClass(site === s, true, true)}
                    >
                      {SITE_LABEL[s]}
                    </button>
                  ))}
                </div>
              </SettingRow>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold text-white">{site === 'lichess' ? 'Your username on Lichess' : 'Your username on Chess.com'}</span>
                <input
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder={site === 'lichess' ? 'e.g. thibault' : 'e.g. hikaru'}
                  data-testid="own-user"
                  className={INPUT_CLASS}
                />
              </label>
              <SettingRow label="Games">
                <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`}>
                  {ALL_GAMES_COUNTS.map((n) => {
                    const check = checkGamesCount(tier, n);
                    const needs = check.ok ? null : check.needs;
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={count === n}
                        data-testid={`own-count-${n}`}
                        onClick={locks.choose(`A search of ${n} games`, needs, () => setCount(n))}
                        className={`${segmentClass(count === n, true, true)} ${locks.isLocked(needs) ? LOCKED_CLASS : ''}`}
                      >
                        {`Last ${n}`}
                        {locks.isLocked(needs) && <LockMark small />}
                      </button>
                    );
                  })}
                </div>
              </SettingRow>
              <UnlockNotice notice={locks.notice} />
              {error && (
                <p role="alert" data-testid="own-error" className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}
              <button type="submit" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="own-analyse">
                <Search className="w-4 h-4" aria-hidden="true" /> Show what I missed
              </button>
              {games > 0 ? (
                <button type="button" onClick={() => setPhase('list')} className={SECONDARY_BUTTON_CLASS}>
                  Back to what was found
                </button>
              ) : (
                <p className="text-xs font-medium text-white/55">
                  {tier === 'guest' ? 'Free and without an account. ' : ''}The search runs in your browser: about half a minute for 10 games.
                </p>
              )}
            </form>
          )}

          {search && <Progress search={search} found={list.length} onStop={() => (stop.current = true)} />}

          {phase === 'list' && store && (
            <>
              {!search && games > 0 && (
                <p className="text-base font-bold text-white leading-snug" role="status" data-testid="own-summary">
                  {list.length === 0
                    ? `Nothing missed in ${games} games. Well played!`
                    : list.length === 1
                      ? `You missed 1 chance in ${games} games.`
                      : `You missed ${list.length} chances in ${games} games.`}
                </p>
              )}
              {!search && note && <p className="text-[13px] font-semibold text-white/65">{note}</p>}
              {!search && error && (
                <p role="alert" className="text-sm font-medium text-[#ffd2cc]">
                  {error}
                </p>
              )}
              {access.training && !search && <Report store={store} />}
              {list.length > 0 && (
                <ul className={`flex flex-col gap-1.5 overflow-y-auto pr-1 -mr-1 ${tier === 'guest' ? 'max-h-[190px]' : note ? 'max-h-[116px]' : 'max-h-[150px]'}`} data-testid="own-list">
                  {list.map((p) => (
                    <Row key={p.puzzleId} puzzle={p} open={canSolve(p)} selected={shown?.puzzleId === p.puzzleId} onSelect={() => setSelectedId(p.puzzleId)} onSolve={() => start([p])} />
                  ))}
                </ul>
              )}

              {!search && tier === 'guest' && list.length > 0 && (
                <GuestTrialEnd
                  path="/games"
                  text={
                    list.length > ACCESS.free.games.puzzles
                      ? `Can you find them now? A free account opens the ${ACCESS.free.games.puzzles} best ones and keeps your games.`
                      : 'Can you find them now? A free account opens them and keeps your games.'
                  }
                />
              )}

              {!search && tier === 'free' && (
                <>
                  {open.length > 0 && (
                    <button type="button" onClick={() => start(open)} className={PRIMARY_BUTTON_CLASS} data-testid="own-train">
                      {open.length === 1 ? 'Solve your free puzzle' : `Solve your ${open.length} free puzzles`}
                    </button>
                  )}
                  <PremiumOffer from="games" text={offerText(store, locked)} />
                </>
              )}

              {access.training && list.length > 0 && (
                <>
                  {!search && list.length >= OWN_SET_MIN && (
                    <>
                      {!replacing ? (
                        <SettingRow label="Cycles">
                          <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`}>
                            {OWN_CYCLES.map((n) => (
                              <button key={n} type="button" aria-pressed={cycles === n} onClick={() => setCycles(n)} className={segmentClass(cycles === n, true, true)}>
                                {n}
                              </button>
                            ))}
                          </div>
                        </SettingRow>
                      ) : (
                        <p role="status" className="text-[13px] font-semibold text-amber-200 leading-snug" data-testid="own-replace">
                          You have a Woodpecker set in progress. This set takes its place.
                        </p>
                      )}
                      <button type="button" onClick={trainInCycles} className={PRIMARY_BUTTON_CLASS} data-testid="own-cycles">
                        {replacing ? 'Replace it and start' : `Train these ${setSize} in cycles`}
                      </button>
                    </>
                  )}
                  {replacing && (
                    <button type="button" onClick={() => setReplacing(false)} className={SECONDARY_BUTTON_CLASS}>
                      Keep the set in progress
                    </button>
                  )}
                  {!replacing && open.length > 0 && (
                    <button type="button" onClick={() => start(open)} className={!search && list.length >= OWN_SET_MIN ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS} data-testid="own-train">
                      {`Solve one by one (${open.length} to solve)`}
                    </button>
                  )}
                </>
              )}
            </>
          )}

          {playing && current && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2.5">
                <StatTile label="Puzzle" value={`${index + 1} / ${queue.length}`} />
                <StatTile label="Solved" value={String(score.solved)} tone="good" />
                <StatTile label="Missed" value={String(score.missed)} />
              </div>
              <p className="text-[13px] font-semibold text-white/60">
                <span>{`Move ${current.moveNumber} against`}</span> <span className="notranslate text-white/85">{current.opponent}</span>
              </p>
              {phase === 'training' && (
                <p className="text-base font-bold text-white" aria-live="polite">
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
                  {current.line.length > 1 && (
                    <p className="text-sm font-medium text-white/85">
                      <span className="text-white/60">Best line:</span> <span className="notranslate font-semibold" data-testid="own-line">{lineText(current)}</span>
                    </p>
                  )}
                  <button type="button" onClick={next} className={PRIMARY_BUTTON_CLASS} data-testid="own-next">
                    {index + 1 < queue.length ? 'Next puzzle' : 'Finish'}
                  </button>
                  <a href={current.gameUrl} target="_blank" rel="noopener noreferrer" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 no-underline`}>
                    Open the game <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}
              {phase === 'training' && (
                <button type="button" onClick={finish} className={SECONDARY_BUTTON_CLASS}>
                  Back to the list
                </button>
              )}
            </div>
          )}
        </div>
      }
    />
  );
}

/** What Premium would add for this player, with their own numbers. */
function offerText(store: OwnGamesStore, locked: number): string {
  const most = Math.max(...ACCESS.premium.games.counts);
  const expected = expectedChances(store, most);
  if (locked > 0 && expected !== null && expected > store.puzzles.length) {
    return `Premium opens the other ${locked} and searches your last ${most} games: about ${expected} chances, trained in cycles until you see them at once.`;
  }
  if (locked > 0) return `Premium opens the other ${locked}, searches your last ${most} games and trains what you missed in cycles until you see it at once.`;
  return `Premium searches your last ${most} games and trains what you missed in cycles until you see it at once.`;
}

/** Whose games these are: "thibault (Lichess) · hikaru (Chess.com)". */
function Players({ store }: { store: OwnGamesStore }) {
  const players = SITES.flatMap((s) => (store.players[s] ? [{ site: s, user: store.players[s]!.user }] : []));
  return (
    <p className="text-[13px] font-semibold text-white/60 truncate notranslate" data-testid="own-players">
      {players.map((p) => `${p.user} (${SITE_LABEL[p.site]})`).join(' · ')}
    </p>
  );
}

function Progress({ search, found, onStop }: { search: SearchState; found: number; onStop: () => void }) {
  const share = search.games > 0 ? (search.game - 1 + search.part) / search.games : 0;
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-[#101b2f] border border-white/10 px-3.5 py-3" role="status" data-testid="own-progress">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-white">{search.games === 0 ? 'Looking for your latest games…' : `Game ${search.game} of ${search.games}`}</span>
        <button type="button" onClick={onStop} className="text-[13px] font-semibold text-white/70 hover:text-white underline underline-offset-4 cursor-pointer" data-testid="own-stop">
          Stop here
        </button>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
        <div className="h-full bg-[#39ff88] transition-[width] duration-200" style={{ width: `${Math.round(share * 100)}%` }} />
      </div>
      <p className="text-[13px] font-medium text-white/70">{`Found so far: ${found}`}</p>
    </div>
  );
}

/** One missed chance. Pressing it shows the position; one that may be solved starts at once. */
function Row({ puzzle: p, open, selected, onSelect, onSolve }: { puzzle: OwnPuzzle; open: boolean; selected: boolean; onSelect: () => void; onSolve: () => void }) {
  const Icon = p.solved ? CheckCircle2 : open ? Swords : Lock;
  return (
    <li>
      <button
        type="button"
        onClick={open ? onSolve : onSelect}
        aria-pressed={selected}
        data-testid="own-row"
        data-open={open || undefined}
        className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-1.5 text-left text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
          selected && !open ? 'bg-[#1b2a46] border-white/30' : 'bg-[#101b2f] border-white/10 hover:border-white/40'
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${p.solved || open ? 'text-[#39ff88]' : 'text-white/45'}`} aria-hidden="true" />
        <span className={`font-bold whitespace-nowrap ${open ? 'text-white' : 'text-white/75'}`}>{missedLabel(p)}</span>
        {p.kind === 'tactic' && <span className="font-bold tabular-nums text-[#39ff88]">{`+${(p.gain / 100).toFixed(1)}`}</span>}
        <span className="ml-auto min-w-0 truncate text-xs font-semibold text-white/50 notranslate">{p.opponent}</span>
      </button>
    </li>
  );
}

/** Premium: this week against last week, and the last eight weeks as bars (chances missed per game). */
function Report({ store }: { store: OwnGamesStore }) {
  const weeks = weeklyReport(store, Date.now());
  if (weeks.every((w) => w.games === 0)) return null;
  const [last, now] = weeks.slice(-2);
  const trend = reportTrend([last, now]);
  const rates = weeks.map((w) => (w.games > 0 ? w.missed / w.games : 0));
  const top = Math.max(...rates, 0.01);
  return (
    <section aria-label="Weekly report" data-testid="own-report" className="flex items-end justify-between gap-4 rounded-xl bg-[#101b2f] border border-white/10 px-3.5 py-2.5">
      <div className="min-w-0 flex flex-col">
        <p className="text-sm font-bold text-white">{`This week: ${now.missed} missed in ${now.games} games`}</p>
        <p className="text-[13px] font-medium text-white/60">{`Last week: ${last.missed} missed in ${last.games} games`}</p>
        {trend !== null && trend !== 0 && (
          <p className={`text-[13px] font-bold ${trend < 0 ? 'text-[#39ff88]' : 'text-[#ff7a7a]'}`}>{trend < 0 ? `${-trend}% fewer per game` : `${trend}% more per game`}</p>
        )}
      </div>
      <div className="flex items-end gap-1 h-10 shrink-0" aria-hidden="true">
        {weeks.map((w, i) => (
          <span key={w.start} className={`w-2 rounded-sm ${i === weeks.length - 1 ? 'bg-[#39ff88]' : 'bg-white/30'}`} style={{ height: `${w.games > 0 ? Math.max(12, (rates[i] / top) * 100) : 5}%` }} />
        ))}
      </div>
    </section>
  );
}
