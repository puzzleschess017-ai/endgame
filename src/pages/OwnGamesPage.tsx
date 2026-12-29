import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Chess } from 'chess.js';
import type { Key } from 'chessground/types';
import { CheckCircle2, ChevronDown, ChevronRight, ExternalLink, Lock, Search, XCircle } from 'lucide-react';
import ChessboardPanel from '../components/ChessboardPanel';
import GuestTrialEnd from '../components/GuestTrialEnd';
import PageFaq from '../components/PageFaq';
import { PhoneTask } from '../components/PhoneBar';
import { MISSED_LABEL, missedKind } from '../utils/missedKind';
import { TACTIC_KINDS, type TacticKind } from '../utils/tactic';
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
import { dateLocale } from '../i18n';
import { UciEngine, EngineMissingError, watchEngineDownload } from '../engine/client';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import { useAppearance } from '../hooks/useAppearance';
import { useSyncVersion } from '../sync';
import type { CycleCountOption, Puzzle } from '../types';
import { ACCESS, ALL_GAMES_COUNTS, checkGamesCount, type GamesCount } from '../utils/access';
import { markTrainingStart, recordRunEnd, recordSolvedPuzzle } from '../utils/activity';
import { applyUciMove, loadSessionFromStorage, saveSessionToStorage } from '../utils/chessHelpers';
import { recheckPuzzle, scanGame, type Evaluate, type Scanned } from '../utils/gameScan';
import { takeGamesStart } from '../utils/gamesStart';
import { goTo } from '../utils/goTo';
import {
  addGame,
  blundersIn,
  byImpact,
  chances,
  EMPTY_STORE,
  expectedChances,
  gameKey,
  hasOldGames,
  isSearched,
  isUsername,
  lineText,
  loadOwnGames,
  newestGame,
  nextPart,
  onlySite,
  PER_GAME,
  removePlayer,
  REPORT_LEAST,
  RULES,
  reportTrend,
  saveOwnGames,
  saveShownSite,
  searchOpensAt,
  shownSite,
  weeklyReport,
  withChecks,
  withoutOldGames,
  withPlayer,
  type Check,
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
/** A free account is offered its next search a day after the last look at its games, not right after it. */
const OFFER_SEARCH_MS = 24 * 60 * 60_000;
/** While many games are searched, what was found is written down now and then, not after every game. */
const SAVE_EVERY_MS = 8_000;

const LOOKING = 'Looking for your latest games…';
const NOTHING_NEW = 'No new games since the last search.';

const INPUT_CLASS =
  'w-full min-w-0 rounded-xl bg-[#0d0d0d] border border-white/20 px-3 py-2.5 text-base font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#39ff88]';

const LINK_CLASS =
  'text-[13px] font-semibold text-white/70 hover:text-white underline underline-offset-4 cursor-pointer disabled:opacity-60 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-[#39ff88]';

type Phase = 'form' | 'list' | 'training' | 'result';

interface SearchState {
  site: GameSite;
  /** 0 while the games are being loaded. */
  games: number;
  game: number;
  /** How much of this game is done, 0-1. */
  part: number;
  /** How much of the engine has arrived (0-1), while it is being downloaded. */
  engine?: number;
  /** The page looks for new games by itself: what was found before stays on the screen, ready to be solved. */
  quiet: boolean;
}

/** How a search ended: how many games it went through, null when it was stopped before that was known, false when it failed. */
type Searched = number | null | false;

const TACTIC_LABEL: Record<TacticKind, { name: string; missed: string }> = {
  mate: { name: 'Mate', missed: 'Missed mate' },
  fork: { name: 'Fork', missed: 'Missed fork' },
  pin: { name: 'Pin', missed: 'Missed pin' },
  piece: { name: 'Piece', missed: 'Missed a piece' },
  exchange: { name: 'Exchange', missed: 'Missed the exchange' },
};

const tacticKind = (p: OwnPuzzle): TacticKind => (p.kind === 'mate' ? 'mate' : (p.tactic ?? 'piece'));

/** What it was: a mate, a fork, a capture… Said only when it is solved: before that it would tell the player what to look for. */
function missedLabel(p: OwnPuzzle): string {
  if (p.kind === 'mate') return `Missed mate in ${p.mateIn}`;
  if (p.tactic) return TACTIC_LABEL[p.tactic].missed;
  return MISSED_LABEL[missedKind(p.fen, p.moves[0] ?? '', p.line[0] ?? p.moves[1] ?? '')];
}

/** A score for the player, as every chess site writes it: "+4.8". */
function pawns(score: number): string {
  const value = (score / 100).toFixed(1);
  return score > 0 ? `+${value}` : value.replace('-', '−');
}

/** The task while solving, the same for a mate and for any other winning move, as in a real game. */
function taskOf(side: 'white' | 'black'): string {
  return `Find the best move for ${side === 'white' ? 'White' : 'Black'}`;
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
 * (src/utils/gameScan.ts). Everybody can see the positions; solving them needs an account, which searches 10 games once a
 * week. Premium searches more games, whenever the player likes, trains them in Woodpecker cycles and has a weekly report.
 * The limits are in src/utils/access.ts.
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
  /** The player whose games are shown: one at a time, never the games of two mixed together. */
  const [who, setWho] = useState<GameSite>(() => shownSite(store));
  const whoRef = useRef(who);
  const show = useCallback((where: GameSite) => {
    whoRef.current = where;
    setWho(where);
    saveShownSite(where);
  }, []);
  /** The games of that player only. */
  const view = useMemo(() => (store ? onlySite(store, who) : null), [store, who]);
  const [site, setSite] = useState<GameSite>(who);
  const [user, setUser] = useState(() => store?.players[who]?.user ?? '');
  const [count, setCount] = useState<GamesCount>(() => access.counts.at(-1)!);
  const [phase, setPhase] = useState<Phase>(() => (view && Object.keys(view.games).length > 0 ? 'list' : 'form'));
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
  /** A search the player asked for: its progress stands in the place of the results. */
  const busy = search !== null && !search.quiet;
  /** New games the page is going through by itself. */
  const newGames = search?.quiet && search.games > 0 ? search : null;
  /** The search that is on: whether the page started it by itself, and when it is over. */
  const running = useRef<{ quiet: boolean; over: Promise<void> } | null>(null);
  const stop = useRef(false);
  /** The page was left. */
  const left = useRef(false);
  const loading = useRef<AbortController | null>(null);
  const engineRef = useRef<UciEngine | null>(null);
  const saveFound = useRef<() => void>(() => {});
  const stopSearch = useCallback(() => {
    stop.current = true;
    loading.current?.abort();
  }, []);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      stopSearch();
      saveFound.current();
      engineRef.current?.dispose();
    };
  }, [stopSearch]);

  /** Searches the newest games of a player that were not searched yet; with `newerThan` only those played after it. */
  const run = useCallback(
    async (where: GameSite, name: string, games: number, options: { newerThan?: number; quiet?: boolean } = {}): Promise<Searched> => {
      const { newerThan = 0, quiet = false } = options;
      // A search the player asks for takes the place of one the page started by itself.
      while (running.current) {
        if (quiet || !running.current.quiet) return false;
        stopSearch();
        await running.current.over;
      }
      let over = () => {};
      running.current = { quiet, over: new Promise((resolve) => (over = resolve)) };
      stop.current = false;
      setSearch({ site: where, games: 0, game: 0, part: 0, quiet });
      const fail = (message: string) => {
        if (!quiet) setError(message);
        return false as const;
      };
      let searched = 0;
      const controller = new AbortController();
      loading.current = controller;
      const stopped = new Promise<void>((resolve) => controller.signal.addEventListener('abort', () => resolve(), { once: true }));
      const load = async (max: number, until: number): Promise<OwnGame[]> => {
        const from = newerThan > 0 ? `&since=${newerThan}` : '';
        const to = until > 0 ? `&until=${until}` : '';
        let data: { games?: OwnGame[]; error?: string };
        let ok: boolean;
        try {
          const res = await fetch(`/api/own-games?site=${where}&user=${encodeURIComponent(name)}&max=${max}${from}${to}`, { headers: authHeaders(), signal: controller.signal });
          ok = res.ok;
          data = (await res.json()) as typeof data;
        } catch {
          throw new Error('The games could not be loaded.');
        }
        if (!ok || !Array.isArray(data.games)) throw new Error(data.error || 'The games could not be loaded.');
        return data.games;
      };
      try {
        // A big search comes in parts: while the first games are searched, the next ones are on their way.
        let coming: Promise<OwnGame[]> | null = load(newerThan > 0 ? games : nextPart(where, games, 0, -1), 0);
        /** The games that arrived, and how many of them were searched before. */
        let got = 0;
        let known = 0;
        let batch: Array<[OwnGame, Scanned]> = [];
        let savedAt = Date.now();
        const save = () => {
          const found = batch;
          batch = [];
          savedAt = Date.now();
          if (found.length > 0) update((s) => found.reduce((all, [g, p]) => addGame(all, g, p.puzzles, p.blunders), withPlayer(s, where, name)));
        };
        saveFound.current = save;
        let failed: string | null = null;
        for (let part = 0; coming && !stop.current; part++) {
          let list: OwnGame[];
          try {
            list = await coming;
          } catch (err) {
            // Without the first games there is nothing to show; without a later part there is still what was found.
            if (part === 0) return stop.current ? null : fail((err as Error).message);
            failed = (err as Error).message;
            break;
          }
          if (stop.current) break;
          if (part === 0) {
            if (list.length === 0 && newerThan === 0) return fail('No games found for this player.');
            if (!quiet) {
              update((s) => withPlayer(s, where, name));
              show(where);
              setPhase('list');
            }
          }
          got += list.length;
          const nextSize = newerThan > 0 ? 0 : nextPart(where, games, got, list.length);
          coming = nextSize ? load(nextSize, Math.min(...list.map((g) => g.playedAt)) - 1) : null;
          // Its error is read above, when its turn comes.
          coming?.catch(() => {});
          const fresh = list.filter((g) => !isSearched(storeRef.current, where, g.id) && g.playedAt > newerThan);
          // From the last game it knows onwards: a search that ends early leaves no game out, the next one goes on from there.
          if (newerThan > 0) fresh.sort((a, b) => a.playedAt - b.playedAt);
          known += list.length - fresh.length;
          if (fresh.length === 0) continue;
          engineRef.current ??= new UciEngine(undefined, 3);
          // The engine is downloaded once; on a slow connection that takes a while, so the page says how far it is.
          const unwatch = watchEngineDownload((loaded) => {
            if (!stop.current) setSearch({ site: where, games: 0, game: 0, part: 0, quiet, engine: loaded });
          });
          try {
            // "Stop here" does not wait for the download, which goes on for the next search.
            await Promise.race([engineRef.current.start(), stopped]);
          } catch (err) {
            if (stop.current) return null;
            return fail(err instanceof EngineMissingError ? 'The engine is not available here right now.' : 'The engine could not be downloaded. Check your connection and try again.');
          } finally {
            unwatch();
          }
          if (stop.current) break;
          const evaluate = evaluator(engineRef.current);
          // How many there will be in all: those here, and those still to come. The ones searched before count as done: a search of
          // 100 games goes from 11 to 100 when 10 are known, not from 1 to 90.
          const total = coming ? games : got;
          let shownAt = 0;
          for (let i = 0; i < fresh.length && !stop.current; i++) {
            const at = known + searched + 1;
            const result = await scanGame(
              fresh[i],
              evaluate,
              (move, of) => {
                if (Date.now() - shownAt < 120) return;
                shownAt = Date.now();
                setSearch({ site: where, games: total, game: at, part: move / of, quiet });
              },
              () => stop.current,
            );
            if (!result) break;
            batch.push([fresh[i], result]);
            searched += 1;
            if (Date.now() - savedAt > SAVE_EVERY_MS) save();
            else setStore((s) => addGame(s ?? EMPTY_STORE, fresh[i], result.puzzles, result.blunders));
          }
        }
        save();
        saveFound.current = () => {};
        if (!failed && !stop.current && newerThan === 0) update((s) => withoutOldGames(s, where));
        if (failed && !stop.current) fail(failed);
        // Someone who left in the middle finds the rest searched on the next visit, not an hour later (and a free account has
        // not used up its search of the week). A search that found no new game does not count as one either.
        if (!left.current) {
          const now = Date.now();
          const counts = access.everyDays > 0 && searched > 0;
          update((s) =>
            s.players[where]
              ? { ...s, players: { ...s.players, [where]: { ...s.players[where]!, checkedAt: now } }, ...(counts ? { freeSearchAt: now } : {}) }
              : s,
          );
        }
        return searched;
      } finally {
        running.current = null;
        setSearch(null);
        over();
      }
    },
    [access, update, stopSearch, show],
  );

  /** The games of a player whose name was typed. False when they could not be searched. */
  const searchPlayer = useCallback(
    async (where: GameSite, name: string, games: number): Promise<boolean> => {
      setError(null);
      setNote(null);
      const searched = await run(where, name, games);
      if (searched === 0) setNote(NOTHING_NEW);
      return searched !== false;
    },
    [run],
  );

  /** Looks for games of the player shown, played since the last search; `asked`: the button for it was pressed. */
  const searchNew = useCallback(
    async (games: number, asked: boolean) => {
      if (asked) {
        setError(null);
        setNote(null);
      }
      const where = whoRef.current;
      const now = storeRef.current;
      const player = now?.players[where];
      if (!now || !player || (!asked && !hasOldGames(now, where) && Date.now() - player.checkedAt < RECHECK_MS)) return;
      // By itself the page only takes games newer than those it knows, never the older ones that were left out. The button
      // goes back to those too, unless as many games as one search takes are known already.
      const known = Object.keys(now.games).filter((key) => key.startsWith(gameKey(where, ''))).length;
      const result = await run(where, player.user, games, { newerThan: !asked || known >= games ? newestGame(now, where) : 0, quiet: !asked });
      if (asked && result === 0 && !stop.current) setNote(NOTHING_NEW);
    },
    [run],
  );

  // On opening: the name typed on Home is searched at once; with Premium, new games are.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const asked = takeGamesStart();
    if (asked && searchOpensAt(storeRef.current, access.everyDays, Date.now()) === 0) {
      setSite(asked.site);
      setUser(asked.user);
      void searchPlayer(asked.site, asked.user, ACCESS.guest.games.counts[0]).then((ok) => !ok && setPhase('form'));
    } else if (access.training && storeRef.current && Object.keys(storeRef.current.games).length > 0) {
      void searchNew(access.counts.at(-1)!, false);
    }
  }, [access, searchPlayer, searchNew]);

  // The results of the account arrived (another device, or signing in).
  const syncVersion = useSyncVersion();
  useEffect(() => {
    if (running.current) return;
    const now = loadOwnGames();
    const where = shownSite(now);
    whoRef.current = where;
    setStore(now);
    setWho(where);
    if (now && Object.keys(onlySite(now, where).games).length > 0) setPhase((p) => (p === 'form' ? 'list' : p));
  }, [syncVersion]);

  // ---- Another player, or none ----

  const [removing, setRemoving] = useState(false);
  const [part, setPart] = useState<'solved' | 'cycles' | 'report' | null>(null);
  const closeAll = () => {
    setRemoving(false);
    setPart(null);
    setReplacing(false);
    setNote(null);
    setError(null);
    setSelectedId(null);
  };
  /** What goes on for the player shown until now stops; what it found is kept. */
  const pause = async () => {
    if (!running.current) return;
    stopSearch();
    await running.current.over;
  };
  const switchTo = async (where: GameSite) => {
    if (where === who) return;
    await pause();
    closeAll();
    show(where);
    if (access.training) void searchNew(access.counts.at(-1)!, false);
  };
  const removeShown = async () => {
    await pause();
    closeAll();
    const where = who;
    update((s) => removePlayer(s, where, Date.now()));
    const other = SITES.find((s) => s !== where && storeRef.current?.players[s]);
    if (other) return show(other);
    setUser('');
    setPhase('form');
  };
  const openForm = () => {
    closeAll();
    setPhase('form');
  };

  // Puzzles found by the rules of before are looked at once more, while nothing else is going on.
  const [checking, setChecking] = useState<{ done: number; of: number } | null>(null);
  const recheck = useCallback(async () => {
    const todo = storeRef.current ? chances(storeRef.current).filter((p) => (p.checked ?? 0) < RULES) : [];
    if (todo.length === 0 || running.current) return;
    let over = () => {};
    running.current = { quiet: true, over: new Promise((resolve) => (over = resolve)) };
    stop.current = false;
    let checks = new Map<string, Check>();
    const save = () => {
      const now = checks;
      checks = new Map();
      if (now.size > 0) update((s) => withChecks(s, now));
    };
    saveFound.current = save;
    try {
      engineRef.current ??= new UciEngine(undefined, 3);
      await engineRef.current.start();
      const evaluate = evaluator(engineRef.current);
      let savedAt = Date.now();
      for (let i = 0; i < todo.length && !stop.current; i++) {
        setChecking({ done: i + 1, of: todo.length });
        const stays = await recheckPuzzle(todo[i], evaluate);
        if (stop.current) break;
        checks.set(todo[i].puzzleId, stays);
        if (Date.now() - savedAt > SAVE_EVERY_MS) {
          save();
          savedAt = Date.now();
        }
      }
      if (!left.current) save();
    } catch {
      // no engine here: they stay as they are
    } finally {
      saveFound.current = () => {};
      running.current = null;
      setChecking(null);
      over();
    }
  }, [update]);
  const waiting = store !== null && search === null && checking === null && chances(store).some((p) => (p.checked ?? 0) < RULES);
  const triedRecheck = useRef(-1);
  useEffect(() => {
    if (!waiting || triedRecheck.current === syncVersion) return;
    // A moment later, so that the search for new games goes first.
    const timer = window.setTimeout(() => {
      if (running.current) return;
      triedRecheck.current = syncVersion;
      void recheck();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [waiting, recheck, syncVersion]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = user.trim();
    if (!isUsername(name)) {
      setError(site === 'lichess' ? 'Type your username on Lichess.' : 'Type your username on Chess.com.');
      return;
    }
    void searchPlayer(site, name, count);
  };

  // ---- What was found ----

  // The newest game first; for a guest, who can only look, the biggest misses first.
  const list = useMemo(() => {
    const found = view ? chances(view) : [];
    return access.solve ? found : found.sort(byImpact);
  }, [view, access]);
  const unsolved = useMemo(() => (access.solve ? list.filter((p) => !p.solved) : []), [list, access]);
  /** Only the puzzles of one tactic, when the player chose one. */
  const [only, setOnly] = useState<TacticKind | null>(null);
  const kinds = TACTIC_KINDS.map((kind) => ({ kind, count: unsolved.filter((p) => tacticKind(p) === kind).length })).filter((k) => k.count > 0);
  const chosen = only && kinds.some((k) => k.kind === only) ? only : null;
  const open = useMemo(() => (chosen ? unsolved.filter((p) => tacticKind(p) === chosen) : unsolved), [unsolved, chosen]);
  const solvedOnes = useMemo(() => (access.solve ? list.filter((p) => p.solved) : []), [list, access]);
  const games = Object.keys(view?.games ?? {}).length;
  /** All the blunders, of which the puzzles are only the biggest. */
  const counted = useMemo(() => (view ? blundersIn(view) : null), [view]);
  /** A free account searches once a week: when the next search opens, 0 when it may search now. */
  const opensAt = searchOpensAt(store, access.everyDays, Date.now());
  const lastLook = store?.players[who]?.checkedAt ?? 0;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // While the page goes through new games by itself the board keeps its position, and does not change with every chance found.
  const firstId = useRef<string | null>(null);
  if (!newGames) firstId.current = (open[0] ?? list[0])?.puzzleId ?? null;
  const shown = list.find((p) => p.puzzleId === selectedId) ?? list.find((p) => p.puzzleId === firstId.current) ?? list[0] ?? null;

  // ---- Solving one by one ----

  const [queue, setQueue] = useState<OwnPuzzle[]>([]);
  const [index, setIndex] = useState(0);
  const [outcome, setOutcome] = useState<{ solved: boolean; answer: string | null } | null>(null);
  const [score, setScore] = useState({ solved: 0, missed: 0 });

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
    markTrainingStart();
    setScore({ solved: 0, missed: 0 });
    setQueue(puzzles);
    setIndex(0);
    setOutcome(null);
    setPhase('training');
    solver.loadPuzzle(puzzles[0]);
  };
  const finish = () => {
    if (score.solved + score.missed > 0) recordRunEnd('streak', score.missed);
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

  /** The player of that site who would lose the place to the name in the form (each site keeps one). */
  const before = store?.players[site]?.user;
  const taken = before && isUsername(user.trim()) && user.trim().toLowerCase() !== before.toLowerCase() ? before : null;
  const current = queue[index];
  const playing = phase === 'training' || phase === 'result';
  const setSize = Math.min(list.length, OWN_SET_MAX);
  const board = playing || !shown || phase === 'form' ? solver.boardProps : { ...solver.boardProps, ...positionOf(shown) };

  return (
    <TrainerLayout
      setupFirst={!playing}
      playing={phase === 'training'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={
        // It stays after the answer, so the board does not jump up and down between two puzzles.
        !playing || !current ? undefined : phase === 'result' && outcome ? (
          <PhoneTask text={outcome.solved ? 'That is the move.' : 'Not this time.'} right={`${index + 1}/${queue.length}`} />
        ) : (
          <PhoneTask side={solver.playerColor} text={taskOf(solver.playerColor)} right={`${index + 1}/${queue.length}`} />
        )
      }
      footer={phase === 'form' && !busy ? <PageFaq path="/games" collapsible /> : undefined}
      board={<ChessboardPanel {...board} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />}
      panel={
        <div className={COMPACT_CARD_CLASS} data-testid="own-games">
          {/* On a phone the panel is under the board: while solving, the result and "Next puzzle" come first there. */}
          <div className={playing ? 'max-lg:sr-only' : 'flex flex-col gap-2'}>
            <h2 className="text-lg font-bold text-white tracking-tight">What you missed in your games</h2>
            {phase === 'list' && store && <Players store={store} who={who} onChoose={(where) => void switchTo(where)} />}
          </div>

          {phase === 'form' && !busy && (
            <form className="flex flex-col gap-3" onSubmit={submit}>
              <p className="text-sm font-medium text-white/75 leading-relaxed">
                Type your username. The engine goes through your newest games, counts your blunders and turns the tactics you missed into puzzles.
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
              {taken && (
                <p className="text-[13px] font-semibold text-amber-200 leading-snug" data-testid="own-takes-place">
                  <span className="notranslate">{`${taken} (${SITE_LABEL[site]})`}</span>: <span>this player and the puzzles will be replaced.</span>
                </p>
              )}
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
                  {tier === 'guest' ? 'You see what you missed without an account; to solve it, create a free one. ' : ''}The search runs in your browser: about half a minute for 10 games.
                </p>
              )}
            </form>
          )}

          {search && busy && <Progress search={search} found={list.length} onStop={stopSearch} />}

          {phase === 'list' && store && (
            <>
              {!busy && games > 0 && (
                <div className="flex flex-col gap-0.5" role="status" data-testid="own-summary">
                  <p className="text-base font-bold text-white leading-snug">
                    {counted && counted.blunders > 0
                      ? `Blunders: ${counted.blunders} in ${counted.games} games.`
                      : list.length === 0
                        ? `Nothing missed in ${games} games. Well played!`
                        : list.length === 1
                          ? `You missed 1 chance in ${games} games.`
                          : `You missed ${list.length} chances in ${games} games.`}
                  </p>
                  {counted && counted.blunders > 0 && (
                    <p className="text-[13px] font-semibold text-white/65 leading-snug">
                      <span>{`Missed tactics to solve: ${list.length}, at most ${PER_GAME} a game.`}</span>{' '}
                      {/* Why so many blunders make so few puzzles. */}
                      {list.length > 0 && counted.blunders > list.length && (
                        <span className="font-medium">In the other blunders there was no tactic to find: you left something hanging, or a quiet move was better.</span>
                      )}
                    </p>
                  )}
                </div>
              )}
              {newGames ? <NewGames search={newGames} onStop={stopSearch} /> : !busy && note && <p className="text-[13px] font-semibold text-white/65">{note}</p>}
              {checking && !busy && (
                <p className="text-[13px] font-semibold text-white/65 tabular-nums" data-testid="own-checking">
                  {`Checking the puzzles once more: ${checking.done} of ${checking.of}`}
                </p>
              )}
              {!busy && opensAt > 0 && (
                <p className="text-[13px] font-semibold text-white/65" data-testid="own-next-search">
                  <span>Next free search:</span>{' '}
                  <span className="notranslate text-white">{new Date(opensAt).toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                </p>
              )}
              {!busy && error && (
                <p role="alert" className="text-sm font-medium text-[#ffd2cc]">
                  {error}
                </p>
              )}
              {!busy && kinds.length > 1 && (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tactics" data-testid="own-kinds">
                  {kinds.map(({ kind, count: n }) => (
                    <button
                      key={kind}
                      type="button"
                      aria-pressed={chosen === kind}
                      onClick={() => setOnly(chosen === kind ? null : kind)}
                      data-testid={`own-kind-${kind}`}
                      className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-full border px-3 text-[13px] font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
                        chosen === kind ? 'bg-[#39ff88] border-[#39ff88] text-black' : 'bg-[#0d0d0d] border-white/15 text-white/85 hover:border-white/45'
                      }`}
                    >
                      <span>{TACTIC_LABEL[kind].name}</span> <span className="tabular-nums opacity-70">{n}</span>
                    </button>
                  ))}
                </div>
              )}
              {/* One big button, and the puzzles under it. Everything else waits in the lines below. */}
              {!busy && access.training && open.length > 0 && (
                <button type="button" onClick={() => start(open)} className={PRIMARY_BUTTON_CLASS} data-testid="own-train">
                  {open.length === 1 ? 'Solve 1 puzzle' : `Solve ${open.length} puzzles`}
                </button>
              )}
              {!busy && tier === 'free' && open.length > 0 && (
                <button type="button" onClick={() => start(open)} className={PRIMARY_BUTTON_CLASS} data-testid="own-train">
                  {open.length === 1 ? 'Solve your free puzzle' : `Solve your ${open.length} free puzzles`}
                </button>
              )}
              {!busy && list.length > 0 && access.solve && unsolved.length === 0 && (
                <p className="flex items-center gap-2 text-sm font-bold text-[#39ff88]" data-testid="own-all-solved">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> You solved them all.
                </p>
              )}
              {(access.solve ? open : list).length > 0 && (
                <Rows
                  puzzles={access.solve ? open : list}
                  className={tier === 'guest' ? 'max-h-[190px]' : 'max-h-[186px]'}
                  testId="own-list"
                  open={access.solve}
                  shownId={shown?.puzzleId}
                  onSelect={setSelectedId}
                  onSolve={(p) => start([p])}
                />
              )}

              {!busy && tier === 'guest' && list.length > 0 && (
                <GuestTrialEnd path="/games" text="Can you find them now? A free account opens them and keeps your games." />
              )}

              {!busy && tier === 'free' && (
                <>
                  {opensAt === 0 && (Date.now() - lastLook > OFFER_SEARCH_MS || hasOldGames(view ?? store)) && (
                    <button
                      type="button"
                      onClick={() => void searchNew(access.counts.at(-1)!, true)}
                      className={open.length > 0 ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS}
                      data-testid="own-search-again"
                    >
                      {`Search your last ${access.counts.at(-1)!} games`}
                    </button>
                  )}
                  <PremiumOffer from="games" text={offerText(view ?? store)} />
                </>
              )}

              {!busy && games > 0 && (
                <div className="flex flex-col divide-y divide-white/10 border-y border-white/10">
                  {solvedOnes.length > 0 && (
                    <More id="solved" title={`Solved: ${solvedOnes.length}`} part={part} onPart={setPart}>
                      <Rows puzzles={solvedOnes} className="max-h-[150px]" testId="own-solved" open shownId={shown?.puzzleId} onSelect={setSelectedId} onSolve={(p) => start([p])} />
                    </More>
                  )}
                  {access.training && list.length >= OWN_SET_MIN && (
                    <More id="cycles" title="Repeat them all, faster each time" part={part} onPart={setPart}>
                      <p className="text-[13px] font-medium text-white/70 leading-snug">This is the Woodpecker method: the same puzzles in several cycles, solved ones too.</p>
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
                      <button type="button" onClick={trainInCycles} className={SECONDARY_BUTTON_CLASS} data-testid="own-cycles">
                        {replacing ? 'Replace it and start' : `Train these ${setSize} in cycles`}
                      </button>
                      {replacing && (
                        <button type="button" onClick={() => setReplacing(false)} className={LINK_CLASS}>
                          Keep the set in progress
                        </button>
                      )}
                    </More>
                  )}
                  {access.training && view && (
                    <More id="report" title="Weekly report" part={part} onPart={setPart}>
                      <Report store={view} />
                    </More>
                  )}
                </div>
              )}

              {!busy && games > 0 && !removing && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2" data-testid="own-links">
                  {tier !== 'guest' && opensAt === 0 && (
                    <button type="button" onClick={() => void searchNew(access.counts.at(-1)!, true)} disabled={search !== null} data-testid="own-newer" className={LINK_CLASS}>
                      {search ? LOOKING : 'Look for new games'}
                    </button>
                  )}
                  {opensAt === 0 && (
                    <button type="button" onClick={openForm} data-testid="own-change" className={LINK_CLASS}>
                      Another player
                    </button>
                  )}
                  <button type="button" onClick={() => setRemoving(true)} data-testid="own-remove" className={LINK_CLASS}>
                    Remove this player
                  </button>
                </div>
              )}
              {!busy && removing && (
                <div className="flex flex-col gap-2.5 rounded-xl border border-white/15 bg-[#0d0d0d] p-3.5" role="alertdialog" aria-label="Remove this player" data-testid="own-remove-ask">
                  <p className="text-sm font-semibold text-white leading-snug">
                    <span className="notranslate">{store.players[who]?.user}</span>: <span>remove this player and the puzzles from these games? This cannot be undone.</span>
                  </p>
                  <div className="flex gap-2.5">
                    <button type="button" onClick={() => void removeShown()} className={SECONDARY_BUTTON_CLASS} data-testid="own-remove-yes">
                      Remove
                    </button>
                    <button type="button" onClick={() => setRemoving(false)} className={SECONDARY_BUTTON_CLASS}>
                      Keep
                    </button>
                  </div>
                </div>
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
                  {taskOf(solver.playerColor)}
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
                  {current.kind === 'tactic' && current.left !== undefined && (
                    // Both scores: seen alone, the right move only keeps what was there, and the miss does not show.
                    <div className="grid grid-cols-2 gap-2.5" data-testid="own-scores">
                      <StatTile label="After the right move" value={pawns(current.gain)} tone="good" />
                      <StatTile label="After your move" value={pawns(current.left)} tone="bad" />
                    </div>
                  )}
                  {current.line.length > 1 && (
                    <p className="text-sm font-medium text-white/85">
                      <span className="text-white/60">Best line:</span> <span className="notranslate font-semibold" data-testid="own-line">{lineText(current)}</span>
                    </p>
                  )}
                  <button type="button" onClick={next} className={PRIMARY_BUTTON_CLASS} data-way-on data-testid="own-next">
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
function offerText(store: OwnGamesStore): string {
  const most = Math.max(...ACCESS.premium.games.counts);
  const expected = expectedChances(store, most);
  if (expected !== null && expected > chances(store).length) {
    return `Premium searches your last ${most} games, any day you like: about ${expected} chances, trained in cycles until you see them at once.`;
  }
  return `Premium searches your last ${most} games and trains what you missed in cycles until you see it at once.`;
}

/** Whose games these are. With a player on both sites it is a choice: one at a time. */
function Players({ store, who, onChoose }: { store: OwnGamesStore; who: GameSite; onChoose: (site: GameSite) => void }) {
  const players = SITES.flatMap((s) => (store.players[s] ? [{ site: s, user: store.players[s]!.user }] : []));
  if (players.length < 2) {
    return (
      <p className="text-[13px] font-semibold text-white/60 truncate notranslate" data-testid="own-players">
        {players.map((p) => `${p.user} (${SITE_LABEL[p.site]})`)}
      </p>
    );
  }
  return (
    <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`} role="group" aria-label="Player" data-testid="own-players">
      {players.map((p) => (
        <button key={p.site} type="button" aria-pressed={p.site === who} onClick={() => onChoose(p.site)} data-testid={`own-player-${p.site}`} className={`${segmentClass(p.site === who, true, true)} min-w-0 !h-auto py-1.5 flex flex-col items-center leading-tight notranslate`}>
          <span className="max-w-full truncate">{p.user}</span>
          <span className="text-[11px] font-semibold opacity-75">{SITE_LABEL[p.site]}</span>
        </button>
      ))}
    </div>
  );
}

/** A line that opens: what is not needed every time. One is open at a time. */
function More<T extends string>({ id, title, part, onPart, children }: { id: T; title: string; part: string | null; onPart: (part: T | null) => void; children: ReactNode }) {
  const isOpen = part === id;
  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => onPart(isOpen ? null : id)}
        data-testid={`own-more-${id}`}
        className="w-full flex items-center justify-between gap-3 py-2.5 text-left text-sm font-semibold text-white/85 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      >
        {title}
        <ChevronDown className={`w-4 h-4 shrink-0 text-white/60 ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {isOpen && <div className="flex flex-col gap-2.5 pb-3">{children}</div>}
    </div>
  );
}

interface RowsProps {
  puzzles: OwnPuzzle[];
  className: string;
  testId: string;
  open: boolean;
  shownId?: string;
  onSelect: (id: string) => void;
  onSolve: (p: OwnPuzzle) => void;
}

function Rows({ puzzles, className, testId, open, shownId, onSelect, onSolve }: RowsProps) {
  return (
    <ul className={`flex flex-col gap-1.5 overflow-y-auto pr-1 -mr-1 ${className}`} data-testid={testId}>
      {puzzles.map((p) => (
        <Row key={p.puzzleId} puzzle={p} open={open} selected={shownId === p.puzzleId} onSelect={() => onSelect(p.puzzleId)} onSolve={() => onSolve(p)} />
      ))}
    </ul>
  );
}

/** After this long without a game the page says why. */
const SLOW_MS = 9_000;

function Progress({ search, found, onStop }: { search: SearchState; found: number; onStop: () => void }) {
  const downloading = search.engine !== undefined;
  const loading = search.games === 0;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!loading || downloading) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [loading, downloading]);
  const share = downloading ? search.engine! : loading ? 0 : (search.game - 1 + search.part) / search.games;
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-[#0d0d0d] border border-white/10 px-3.5 py-3" role="status" data-testid="own-progress">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5 text-sm font-bold text-white">
          {loading && <span className="w-3.5 h-3.5 shrink-0 rounded-full border-2 border-white/25 border-t-[#39ff88] animate-spin" aria-hidden="true" />}
          {downloading ? `Downloading the engine: ${Math.round(search.engine! * 100)}%` : loading ? LOOKING : `Game ${search.game} of ${search.games}`}
        </span>
        <button type="button" onClick={onStop} className="text-[13px] font-semibold text-white/70 hover:text-white underline underline-offset-4 cursor-pointer" data-testid="own-stop">
          Stop here
        </button>
      </div>
      {downloading ? (
        <>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
            <div className="h-full bg-[#39ff88] transition-[width] duration-200" style={{ width: `${Math.round(share * 100)}%` }} />
          </div>
          <p className="text-[13px] font-medium text-white/70" data-testid="own-engine-download">
            Only the first time. After that the search starts at once.
          </p>
        </>
      ) : loading ? (
        slow && (
          <p className="text-[13px] font-medium text-white/70" data-testid="own-slow">
            {search.site === 'lichess' ? 'Lichess is slow right now. This can take up to a minute.' : 'Chess.com is slow right now. This can take up to a minute.'}
          </p>
        )
      ) : (
        <>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
            <div className="h-full bg-[#39ff88] transition-[width] duration-200" style={{ width: `${Math.round(share * 100)}%` }} />
          </div>
          <p className="text-[13px] font-medium text-white/70">{`Found so far: ${found}`}</p>
        </>
      )}
    </div>
  );
}

/** New games searched by the page itself: one line in the place of the note, everything else stays as it was. */
function NewGames({ search, onStop }: { search: SearchState; onStop: () => void }) {
  return (
    <div className="flex items-center gap-2 text-[13px] font-semibold text-white/65" data-testid="own-new-games">
      <span className="w-3 h-3 shrink-0 rounded-full border-2 border-white/25 border-t-[#39ff88] animate-spin" aria-hidden="true" />
      <span className="flex-1 min-w-0 truncate">{`Searching your new games: ${search.game} of ${search.games}`}</span>
      <button type="button" onClick={onStop} className="shrink-0 hover:text-white underline underline-offset-4 cursor-pointer" data-testid="own-stop">
        Stop here
      </button>
    </div>
  );
}

/** One missed chance: the move and the game, and what it was once it is solved. Pressing it shows the position; one that may be solved starts at once. */
function Row({ puzzle: p, open, selected, onSelect, onSolve }: { puzzle: OwnPuzzle; open: boolean; selected: boolean; onSelect: () => void; onSolve: () => void }) {
  const Icon = p.solved ? CheckCircle2 : open ? null : Lock;
  return (
    <li>
      <button
        type="button"
        onClick={open ? onSolve : onSelect}
        aria-pressed={selected}
        data-testid="own-row"
        data-open={open || undefined}
        className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-1.5 text-left text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
          selected && !open ? 'bg-[#222222] border-white/30' : 'bg-[#0d0d0d] border-white/10 hover:border-white/40'
        }`}
      >
        {Icon && <Icon className={`w-4 h-4 shrink-0 ${p.solved ? 'text-[#39ff88]' : 'text-white/45'}`} aria-hidden="true" />}
        {p.solved ? (
          <>
            <span className="font-bold whitespace-nowrap text-white">{missedLabel(p)}</span>
            {p.kind === 'tactic' && <span className="font-bold tabular-nums text-[#39ff88]">{pawns(p.gain)}</span>}
            <span className="ml-auto min-w-0 truncate text-xs font-semibold text-white/50 notranslate">{p.opponent}</span>
          </>
        ) : (
          <>
            <span className={`font-bold whitespace-nowrap ${open ? 'text-white' : 'text-white/75'}`}>{`Move ${p.moveNumber} against`}</span>
            <span className={`min-w-0 truncate font-semibold notranslate ${open ? 'text-white/75' : 'text-white/60'}`}>{p.opponent}</span>
            {open && <ChevronRight className="ml-auto w-4 h-4 shrink-0 text-white/50" aria-hidden="true" />}
          </>
        )}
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
  // A week with one or two games says nothing: one bad game there would make every other week look like nothing.
  const rates = weeks.map((w) => (w.games >= REPORT_LEAST ? w.missed / w.games : 0));
  const top = Math.max(...rates, 0.01);
  return (
    <section aria-label="Weekly report" data-testid="own-report" className="flex items-end justify-between gap-4 rounded-xl bg-[#0d0d0d] border border-white/10 px-3.5 py-2.5">
      <div className="min-w-0 flex flex-col">
        <p className="text-sm font-bold text-white">{`This week: ${now.missed} missed in ${now.games} games`}</p>
        <p className="text-[13px] font-medium text-white/60">{`Last week: ${last.missed} missed in ${last.games} games`}</p>
        {trend !== null && trend !== 0 && (
          <p className={`text-[13px] font-bold ${trend < 0 ? 'text-[#39ff88]' : 'text-[#ff7a7a]'}`}>{trend < 0 ? `${-trend}% fewer per game` : `${trend}% more per game`}</p>
        )}
      </div>
      <div className="flex items-end gap-1 h-10 shrink-0" aria-hidden="true">
        {weeks.map((w, i) => (
          <span key={w.start} className={`w-2 rounded-sm ${i === weeks.length - 1 ? 'bg-[#39ff88]' : 'bg-white/30'}`} style={{ height: `${w.games >= REPORT_LEAST ? Math.max(12, (rates[i] / top) * 100) : 5}%` }} />
        ))}
      </div>
    </section>
  );
}
