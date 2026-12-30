// /endgame-trainer: the endgames of the theory played out against Stockfish at full strength. Win them, or hold the draw
// (src/utils/endgameTrainer.ts). It starts with all of them as small boards (components/EndgameGallery.tsx); the one that is chosen
// is in the address (?endgame=lucena), so the Back button of the browser leads to the small boards again. The basic checkmates and
// one endgame of every other chapter are free, the others are part of Premium: they have a lock. A guest may win one, then a free
// account opens the rest of the free ones. Every endgame has five positions with the same idea; "5 in a row" plays them one after
// the other against the clock, and one mistake ends it. A solved endgame comes back after a day, three days, a week and so on. What is
// done is marked in the browser and on the account.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowRight, BookOpen, Check, Lightbulb, RotateCcw, Timer, Undo2 } from 'lucide-react';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import EndgameGallery from '../components/EndgameGallery';
import { BackButton } from '../components/gallery';
import { useLocks } from '../components/locks';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import GuestTrialEnd from '../components/GuestTrialEnd';
import PremiumOffer, { PremiumOfferLink } from '../components/PremiumOffer';
import TrainerLayout from '../components/TrainerLayout';
import { useAuth } from '../auth';
import { ChessBot, type Thought } from '../engine/bot';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { endgameNeeds, FREE_ENDGAMES } from '../utils/access';
import { markTrainingStart, recordSolvedPuzzle } from '../utils/activity';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { formatClock } from '../utils/clock';
import {
  ENDGAME_LIST, ENDGAME_HINT_XP, ENDGAME_XP, HOLD_MOVES, POSITIONS, ROW_HOLD_MOVES, endgameState, isDue, loadEndgames, loadReview, loadTimes, positionKey, positionsOf, positionToPlay, saveEndgame, saveReview, saveTime, solvedPositions,
  type Endgame, type EndgameGroup, type EndgameState,
} from '../utils/endgameTrainer';
import { onStep, stepBack, stepTo, swapStep } from '../utils/pageSteps';
import { setPageTitle } from '../utils/pageTitle';
import { TRAINING_TEXTS } from '../utils/pageText';
import { askTablebase, bestReply, hintMove, inTablebase, verdictOf, verdictOfScore } from '../utils/endgameHelp';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp } from '../utils/xp';

type Promotion = 'q' | 'r' | 'b' | 'n';
const BOT_LEVEL = 8;

/** The endgame of the address, or -1. */
const askedIndex = () => {
  const id = new URLSearchParams(window.location.search).get('endgame');
  return ENDGAME_LIST.findIndex((e) => e.id === id);
};
/** The position of the address ("&position=3"), or null. */
const askedPosition = () => {
  const at = Number(new URLSearchParams(window.location.search).get('position')) - 1;
  return Number.isInteger(at) && at >= 0 && at < POSITIONS ? at : null;
};

/** The time so far, in whole seconds that are over. */
const clockOf = (ms: number) => formatClock(Math.floor(ms / 1000) * 1000);

/** "5 in a row": on, ended by a mistake, or done, with the time and whether it is the best one. */
type Row = { state: 'on' | 'over' } | { state: 'done'; ms: number; best: boolean };

export default function EndgameTrainerPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const locks = useLocks(tier);
  const syncVersion = useSyncVersion();
  const [version, setVersion] = useState(0);
  const done = useMemo(() => loadEndgames(), [syncVersion, version]);
  const review = useMemo(() => loadReview(), [syncVersion, version]);
  const times = useMemo(() => loadTimes(), [syncVersion, version]);
  const isDone = (id: string) => solvedPositions(done, id).includes(true);
  const needs = (item: Endgame) => endgameNeeds(item.id, isDone);
  const isShut = (item: Endgame) => locks.isLocked(needs(item));
  /** The endgame to go to among these: the first open one that is not done yet. */
  const pick = (items: Endgame[]) => ENDGAME_LIST.indexOf(items.find((e) => !isShut(e) && !isDone(e.id)) ?? items.find((e) => !isShut(e)) ?? items[0]);
  /** The endgame a lesson sends the player to, or -1. */
  const [asked] = useState(askedIndex);
  const [index, setIndex] = useState(() => (asked >= 0 ? asked : pick(ENDGAME_LIST)));
  const endgame = ENDGAME_LIST[index];
  const [position, setPosition] = useState(() => askedPosition() ?? positionToPlay(done, review, endgame.id));
  const startFen = positionsOf(endgame)[position];
  const [row, setRow] = useState<Row | null>(null);
  const locked = isShut(endgame);
  const [chapter, setChapter] = useState<EndgameGroup>(endgame.group);
  // Sent by a lesson: it starts at once.
  const [opened, setStarted] = useState(asked >= 0);
  // Signing out in the middle of an endgame goes back to the small boards.
  const started = opened && !locked;
  const [state, setState] = useState<EndgameState>('playing');
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState(false);
  const [pending, setPending] = useState<PendingPromotion | null>(null);
  // The game with its moves (a repetition is a draw), and a number that says it has changed.
  const game = useRef(new Chess(startFen));
  const [tick, setTick] = useState(0);
  const moves = useRef(0);
  const run = useRef(asked >= 0 ? 1 : 0);
  /** Goes up with everything that makes an answer still on its way useless: a new start, a move taken back. */
  const request = useRef(0);
  /** The last move threw the goal away: the player takes it back or plays on. */
  const [warning, setWarning] = useState<'draw' | 'lost' | null>(null);
  /** The goal is gone since this move of the player (played on after the warning), so the next move is no news. */
  const goneAt = useRef<number | null>(null);
  /** The answer of the computer to the move of the player, found while that move is checked. */
  const answer = useRef<Promise<Thought | null> | null>(null);
  /** The best answer the tablebase knows for the position on the board: the longest way to lose, or the quickest to win. */
  const known = useRef<string | null>(null);
  /** A move has thrown the goal away in this run, also when it was taken back. */
  const slipped = useRef(false);
  /** The fewest moves the mate takes from the start, once the player has given it. */
  const [fastest, setFastest] = useState<number | null>(null);
  /** The time of the player in "5 in a row": what is counted already, and since when it is their turn. */
  const spent = useRef(0);
  const since = useRef<number | null>(null);
  const [shown, setShown] = useState(0);
  const onward = useRef(0);
  const [hint, setHint] = useState<[Key, Key] | null>(null);
  const [hinted, setHinted] = useState(false);
  const bot = useRef<ChessBot | null>(null);
  if (!bot.current) bot.current = new ChessBot();
  useEffect(() => {
    const engine = bot.current;
    return () => engine?.dispose();
  }, []);
  const sent = asked >= 0 && !isShut(ENDGAME_LIST[asked]);
  // Sent to a locked one: its board says so, as after a tap.
  const sayLocked = useRef(() => {});
  sayLocked.current = asked >= 0 ? locks.choose(ENDGAME_LIST[asked].title, needs(ENDGAME_LIST[asked]), () => {}) : () => {};
  useEffect(() => {
    if (sent) markTrainingStart();
    else sayLocked.current();
  }, [sent]);
  useEffect(() => setPageTitle('Chess Endgame Trainer: Play Against Stockfish | Chess Tactics Guide'), []);

  // With too many pieces for the tablebase the score of the engine decides, so it gets its full time: at depth 18, which it reaches
  // in no time, it takes the win of "distant-opposition" for a draw.
  const think = useCallback((fen: string) => bot.current!.think(fen, BOT_LEVEL, !inTablebase(fen)), []);

  const inRow = row?.state === 'on';
  /** The next position of "5 in a row". */
  const goOn = useRef(() => {});

  /** `held`: the moves of the player that count for holding out, and whether the position is lost all the same. */
  const settle = useCallback((held = 0, lost = false) => {
    const next = endgameState(game.current, endgame, held, lost, inRow ? ROW_HOLD_MOVES : HOLD_MOVES);
    setState(next);
    setTick((t) => t + 1);
    if (next === 'done') {
      playMoveSound('success');
      if (saveEndgame(positionKey(endgame.id, position))) {
        recordSolvedPuzzle();
        addXp(hinted ? ENDGAME_HINT_XP : ENDGAME_XP);
      }
      const last = position === POSITIONS - 1;
      if (!inRow || last) saveReview(endgame.id, !hinted && !slipped.current, new Date());
      if (inRow && last) {
        const ms = spent.current + (since.current === null ? 0 : performance.now() - since.current);
        setRow({ state: 'done', ms, best: saveTime(endgame.id, ms) });
      } else if (inRow) {
        onward.current = window.setTimeout(() => goOn.current(), 900);
      } else if (endgame.goal === 'win') {
        const id = request.current;
        void askTablebase(startFen).then((result) => id === request.current && result?.matein && setFastest(result.matein));
      }
      setVersion((v) => v + 1);
    } else if (next === 'failed' && inRow) {
      setRow({ state: 'over' });
    }
    return next;
  }, [endgame, hinted, inRow, position, startFen]);

  /** Checks the move the player has just made and answers it. `playOn`: the check is done, the player wants to go on. */
  const reply = useCallback(async (playOn = false) => {
    const id = request.current;
    const fen = game.current.fen();
    setThinking(true);
    setError(false);
    setWarning(null);
    try {
      if (!playOn || !answer.current) answer.current = think(fen);
      const thought = answer.current;
      // It is waited for later; until then a failure is not lost.
      thought.catch(() => undefined);
      if (!playOn) known.current = null;
      if (!playOn && moves.current > 0) {
        let verdict;
        if (inTablebase(fen)) {
          const result = await askTablebase(fen);
          verdict = result && verdictOf(endgame.goal, result.outcome);
          if (id === request.current) known.current = bestReply(result);
        } else {
          verdict = verdictOfScore(endgame.goal, (await thought)?.score ?? null);
        }
        if (id !== request.current) return;
        if (verdict === 'kept') goneAt.current = null;
        else if (verdict && goneAt.current === null) {
          goneAt.current = moves.current;
          slipped.current = true;
          playMoveSound('error');
          if (!inRow) return setWarning(verdict);
          setState('failed');
          return setRow({ state: 'over' });
        }
        if (settle(moves.current, verdict === 'lost') !== 'playing') return;
      }
      const uci = known.current ?? (await thought)?.move;
      if (id !== request.current || !uci) return;
      const move = game.current.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      playMoveSound(move.san.includes('+') ? 'check' : move.captured ? 'capture' : 'move');
      settle();
    } catch {
      if (id === request.current) {
        answer.current = null;
        setError(true);
      }
    } finally {
      if (id === request.current) setThinking(false);
    }
  }, [settle, think, endgame, inRow]);

  /** Whatever was on its way or shown for the position that was on the board is over. */
  const clear = () => {
    request.current += 1;
    window.clearTimeout(onward.current);
    bot.current!.cancel();
    answer.current = null;
    known.current = null;
    setFastest(null);
    setState('playing');
    setThinking(false);
    setError(false);
    setWarning(null);
    setPending(null);
    setHint(null);
    setTick((t) => t + 1);
  };

  /** Puts a position of an endgame on the board and starts it. `inARow`: as a part of "5 in a row"; from the first position on, the clock starts again. */
  const start = (at: number, from = positionToPlay(done, review, ENDGAME_LIST[at].id), inARow = false) => {
    run.current += 1;
    clear();
    game.current = new Chess(positionsOf(ENDGAME_LIST[at])[from]);
    moves.current = 0;
    goneAt.current = null;
    slipped.current = false;
    if (from === 0 || !inARow) {
      spent.current = 0;
      setShown(0);
    }
    setPosition(from);
    setRow(inARow ? { state: 'on' } : null);
    setHinted(false);
    locks.clear();
    setIndex(at);
    setStarted(true);
    markTrainingStart();
  };
  const open = (at: number, from = positionToPlay(done, review, ENDGAME_LIST[at].id), inARow = false) => {
    const query = `endgame=${ENDGAME_LIST[at].id}${from > 0 && !inARow ? `&position=${from + 1}` : ''}`;
    if (started) swapStep(query);
    else stepTo(query, '');
    start(at, from, inARow);
  };
  goOn.current = () => start(index, position + 1, true);
  /** Back to the small boards. */
  const leave = () => {
    clear();
    setRow(null);
    setChapter(endgame.group);
    setStarted(false);
  };
  /** What the address says, after Back or Forward. */
  const follow = useRef(() => {});
  follow.current = () => {
    const at = askedIndex();
    if (at < 0) leave();
    else start(at, askedPosition() ?? 0);
  };
  useEffect(() => onStep(() => follow.current()), []);
  const goBack = () => {
    if (!stepBack('')) leave();
  };
  // From far down among the small boards the big one would open above the screen.
  useLayoutEffect(() => {
    if (started) window.scrollTo(0, 0);
  }, [started]);
  // Where the computer has the first move, it plays it once the endgame has started.
  const computerToMove = started && state === 'playing' && !thinking && !error && !warning && game.current.turn() !== endgame.player[0];
  useEffect(() => {
    if (computerToMove) void reply();
  }, [computerToMove, reply]);
  useEffect(() => () => window.clearTimeout(onward.current), []);

  const play = (from: Key, to: Key, promotion?: Promotion) => {
    const move = game.current.move({ from: from as Square, to: to as Square, promotion });
    playMoveSound(move.san.includes('+') ? 'check' : move.captured ? 'capture' : 'move');
    moves.current += 1;
    setPending(null);
    setHint(null);
    settle();
  };

  const takeBack = () => {
    if (row || thinking || moves.current === 0) return;
    game.current.undo();
    if (game.current.turn() !== endgame.player[0]) game.current.undo();
    moves.current -= 1;
    if (goneAt.current !== null && moves.current < goneAt.current) goneAt.current = null;
    clear();
  };

  const showHint = async () => {
    const id = request.current;
    const fen = game.current.fen();
    setHinted(true);
    const result = inTablebase(fen) ? await askTablebase(fen) : null;
    if (id !== request.current || fen !== game.current.fen()) return;
    const uci = hintMove(result, result?.moves[0]?.outcome === 'win' ? null : ((await think(fen).catch(() => null))?.move ?? null));
    // The player has not waited for it.
    if (uci && id === request.current && fen === game.current.fen()) setHint([uci.slice(0, 2) as Key, uci.slice(2, 4) as Key]);
  };

  const fen = game.current.fen();
  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn() === 'w' ? 'white' : 'black';
  const playable = started && state === 'playing' && !thinking && turn === endgame.player;
  const dests = useMemo(() => (playable ? getLegalDests(chess) : new Map<Key, Key[]>()), [chess, playable]);
  // The clock of "5 in a row" runs only while it is the player's turn.
  const counting = playable && inRow;
  useEffect(() => {
    if (!counting) return;
    const from = performance.now();
    since.current = from;
    const timer = window.setInterval(() => setShown(spent.current + performance.now() - from), 250);
    return () => {
      window.clearInterval(timer);
      spent.current += performance.now() - from;
      since.current = null;
      setShown(spent.current);
    };
  }, [counting]);
  const last = game.current.history({ verbose: true }).at(-1);
  const goal = endgame.goal === 'win' ? (endgame.player === 'white' ? 'Win with White' : 'Win with Black') : endgame.player === 'white' ? 'Hold the draw with White' : 'Hold the draw with Black';
  const status = row?.state === 'over' ? `One mistake ends it. You got ${position} of ${POSITIONS}.` : row?.state === 'done' ? `All ${POSITIONS} in a row! Well done.` : state === 'done' ? (endgame.goal === 'win' ? 'Checkmate! Well done.' : 'You held the draw. Well done!') : state === 'failed' ? (chess.isCheckmate() ? 'Checkmate. Try again.' : endgame.goal === 'win' ? 'That is only a draw. Try again.' : 'You held out, but the position is lost. Try again.') : thinking ? 'The computer is thinking…' : 'Your move';
  const gone = endgame.goal === 'win' ? 'This move gives away the win.' : 'This move gives away the draw.';
  // Nothing played yet: there is nothing to start again.
  const untouched = moves.current === 0 && !thinking;
  const wide = useMediaQuery('(min-width: 1024px)');
  // On a phone the warning may end below the edge of the screen: bring all of it into view.
  const warningBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (warning && !wide) warningBox.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [warning, wide]);
  /** The same position once more; "5 in a row" from the first one. */
  const again = () => (row ? open(index, 0, true) : open(index, position));
  const smallButton = `${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:opacity-40 max-lg:!px-1.5 max-lg:gap-1.5 max-lg:text-[13px] max-lg:leading-tight min-w-0 max-lg:hyphens-auto max-[360px]:!px-1 max-[360px]:text-xs`;
  const premium = tier === 'premium';
  // Without Premium the next one is the next open one that is not done yet, in whichever chapter it is.
  const next = premium ? ENDGAME_LIST[index + 1] : [...ENDGAME_LIST.slice(index + 1), ...ENDGAME_LIST.slice(0, index)].find((e) => !isShut(e) && !isDone(e.id));
  // The way on after a position: the next one of the same endgame that is not solved. A guest has had the trial by then.
  const solved = solvedPositions(done, endgame.id);
  const after = [1, 2, 3, 4].map((step) => (position + step) % POSITIONS).find((at) => !solved[at]);
  const morePositions = state === 'done' && !row && tier !== 'guest' ? after : undefined;
  const best = times[endgame.id];
  const choice = (
    <div className="flex flex-col gap-2" data-testid="endgame-positions">
      {/* Side by side on a big screen, so the buttons under it stay in sight on a low one. */}
      <div className="flex flex-col gap-2 lg:flex-row">
        <div className="grid grow grid-cols-5 gap-2 lg:gap-1.5" role="group" aria-label="Positions">
          {solved.map((ok, at) => (
            <button
              key={at}
              type="button"
              aria-label={`Position ${at + 1}`}
              aria-pressed={at === position}
              onClick={() => open(index, at)}
              data-testid={`endgame-position-${at + 1}`}
              className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-xl lg:min-h-[40px] lg:gap-0.5 lg:rounded-lg border text-base font-bold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88] ${
                at === position ? 'border-white bg-[#262626]' : 'border-white/15 bg-[#0f0f0f] hover:border-white/50'
              } ${ok ? 'text-[#39ff88]' : 'text-white/80'}`}
            >
              {at + 1}
              {ok && <Check className="h-4 w-4 shrink-0" strokeWidth={3.5} aria-label="Done" />}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => open(index, 0, true)} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 whitespace-nowrap lg:!w-auto lg:shrink-0 lg:!min-h-[40px] lg:!py-1.5 lg:!px-3 lg:gap-1.5`} data-testid="endgame-row">
          <Timer className="h-4 w-4 shrink-0" aria-hidden="true" /> {`${POSITIONS} in a row`}
        </button>
      </div>
      {!row && best !== undefined && <p className="text-sm font-semibold text-white/65" data-testid="endgame-best">{`Your best time: ${clockOf(best)}`}</p>}
      {row && (
        <p className="flex items-center justify-between gap-3 text-[15px] font-semibold text-white/80" data-testid="endgame-row-note">
          <span>One mistake ends it.</span>
          <span className="text-xl font-bold tabular-nums text-[#39ff88]" data-testid="endgame-row-clock">{clockOf(row.state === 'done' ? row.ms : shown)}</span>
        </p>
      )}
      {row?.state === 'done' && row.best && <p className="text-sm font-bold text-[#39ff88]">Your best time!</p>}
    </div>
  );
  // The buttons of the endgame: in the panel on a big screen, right under the board on a phone.
  const controls = warning ? (
    <div ref={warningBox} role="alert" className="scroll-mb-3 flex flex-col gap-3 rounded-xl border border-[#ff9a9a]/50 bg-[#ff9a9a]/10 p-4" data-testid="endgame-warning">
      <div className="flex flex-col gap-1">
        <p className="text-base font-bold leading-snug text-white">{gone}</p>
        <p className="text-sm font-medium leading-snug text-white/75">
          {warning === 'draw' ? 'With best play it is only a draw now. Take the move back, or play on and see why.' : 'With best play the position is lost now. Take the move back, or play on and see why.'}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={takeBack} className={`${PRIMARY_BUTTON_CLASS} !px-2 leading-tight max-[360px]:text-sm`} data-testid="endgame-warning-back">
          Take back
        </button>
        <button type="button" onClick={() => void reply(true)} className={`${SECONDARY_BUTTON_CLASS} !px-2 leading-tight`} data-testid="endgame-play-on">
          Play on
        </button>
      </div>
    </div>
  ) : (
    <div className="flex flex-col gap-2 lg:gap-3">
      {inRow ? null : morePositions !== undefined ? (
        <div data-way-on className="flex flex-col gap-2">
          <button type="button" onClick={() => open(index, morePositions)} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="endgame-next-position">
            Next position <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          </button>
          {next && (
            <button type="button" onClick={() => open(ENDGAME_LIST.indexOf(next))} className={SECONDARY_BUTTON_CLASS} data-testid="endgame-next">
              Next endgame
            </button>
          )}
        </div>
      ) : state === 'done' && next ? (
        <div data-way-on>
          <button type="button" onClick={() => open(ENDGAME_LIST.indexOf(next))} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="endgame-next">
            Next endgame <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          </button>
          {tier === 'free' && (
            <p className="mt-2 text-center text-[13px] font-semibold">
              <PremiumOfferLink from="endgames" text={`Premium opens all ${ENDGAME_LIST.length} endgames`} />
            </p>
          )}
        </div>
      ) : state === 'done' && !premium ? (
        // The last of the open ones: the way on is an account, or Premium.
        <div data-way-on>
          {tier === 'guest' ? (
            <GuestTrialEnd path="/endgame-trainer" text={`To go on, create a free account: ${FREE_ENDGAMES.length - 1} more endgames are free, and your progress is saved on every device.`} />
          ) : (
            <PremiumOffer from="endgames" text={`You have finished the free endgames. Premium opens all ${ENDGAME_LIST.length}.`} />
          )}
        </div>
      ) : state === 'failed' ? (
        <button type="button" onClick={again} className={PRIMARY_BUTTON_CLASS} data-way-on data-testid="endgame-try-again">
          Try again
        </button>
      ) : error ? (
        <button type="button" onClick={() => void reply()} className={PRIMARY_BUTTON_CLASS}>
          Try again
        </button>
      ) : null}
      {/* Over, or "5 in a row": there is no hint and nothing to take back. */}
      <div className={state === 'done' || row ? 'grid' : 'grid grid-cols-3 gap-2 lg:grid-cols-2'}>
        {state !== 'done' && !row && (
          <>
            <button type="button" onClick={() => void showHint()} disabled={!playable || hint !== null} title="Shows a good move" className={`${smallButton} !text-amber-200 lg:col-span-2`} data-testid="endgame-hint">
              <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" /> Hint
            </button>
            <button type="button" onClick={takeBack} disabled={thinking || moves.current === 0} className={smallButton} data-testid="endgame-take-back">
              <Undo2 className="w-4 h-4 shrink-0 max-sm:hidden" aria-hidden="true" /> Take back
            </button>
          </>
        )}
        <button type="button" onClick={again} disabled={untouched && !row} className={smallButton} data-testid="endgame-again">
          <RotateCcw className="w-4 h-4 shrink-0 max-sm:hidden" aria-hidden="true" /> Start again
        </button>
      </div>
    </div>
  );

  const count = ENDGAME_LIST.filter((e) => isDone(e.id)).length;
  const today = new Date();
  const due = ENDGAME_LIST.filter((e) => !isShut(e) && isDue(review, e.id, today));

  return (
    <TrainerLayout
      username={username}
      setupFirst={!started}
      // The number of the start: "Start again" is there while playing too.
      playing={started && state === 'playing' && run.current}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={started ? <PhoneTask side={endgame.player} text={warning ? gone : state === 'playing' ? goal : status} right={row ? clockOf(shown) : endgame.goal === 'draw' && state === 'playing' ? `${moves.current}/${HOLD_MOVES}` : undefined} /> : undefined}
      board={
        <ChessboardPanel
          fen={fen}
          orientation={endgame.player}
          turnColor={turn}
          dests={dests}
          lastMove={last ? [last.from as Key, last.to as Key] : undefined}
          check={chess.inCheck() ? turn : false}
          hintArrow={hint}
          viewOnly={!playable}
          syncToken={tick}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
          onUserMove={(from, to) => {
            if (!playable) return setTick((t) => t + 1);
            if (isPromotionMove(chess, from as Square, to as Square)) return setPending({ from, to, color: endgame.player });
            play(from, to);
          }}
          pendingPromotion={pending}
          onSelectPromotion={(piece) => pending && play(pending.from, pending.to, piece)}
          onCancelPromotion={() => {
            setPending(null);
            setTick((t) => t + 1);
          }}
        />
      }
      belowBoard={started && !wide ? controls : undefined}
      instead={
        started ? undefined : (
          <EndgameGallery
            title={TRAINING_TEXTS['/endgame-trainer'].h1}
            chapter={chapter}
            onChapter={(id) => {
              locks.clear();
              setChapter(id);
            }}
            solved={(id) => solvedPositions(done, id).filter(Boolean).length}
            due={due}
            onReview={() => open(ENDGAME_LIST.indexOf(due[0]))}
            needs={needs}
            locks={locks}
            onPick={(item) => open(ENDGAME_LIST.indexOf(item))}
            current={opened || run.current > 0 ? endgame : undefined}
            offer={premium ? null : <PremiumOffer wide guests from="endgames" text={`The ${ENDGAME_LIST.filter((e) => e.group === 'basic').length} basic checkmates are free, and one endgame in every other chapter. Premium opens all ${ENDGAME_LIST.length}.`} />}
          />
        )
      }
      panel={
        <section className={`${CARD_CLASS} lg:!gap-5 lg:!p-6`} aria-label="Endgame Trainer" data-testid="endgame-trainer">
          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <BackButton onClick={goBack} testId="endgame-back">All endgames</BackButton>
              <span className="text-sm font-semibold text-white/60 tabular-nums" data-testid="endgame-count">
                {`${count} of ${ENDGAME_LIST.length} solved`}
              </span>
            </div>
            <h2 className="flex items-center gap-2 text-2xl font-bold leading-tight text-white tracking-tight">
              <span className="min-w-0 break-words text-balance">{endgame.title}</span>
              {isDone(endgame.id) && <Check className="w-6 h-6 shrink-0 text-[#39ff88]" strokeWidth={3} aria-label="Done" />}
            </h2>
          </div>

          {choice}

          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-3 rounded-xl border border-[#39ff88]/50 bg-[#39ff88]/10 px-4 py-3 text-lg font-bold leading-tight text-white" data-testid="endgame-goal">
              <SideDisc side={endgame.player} />
              <span>{goal}</span>
            </p>
            <p className="text-base font-medium leading-relaxed text-white/85">{endgame.tip}</p>
            {endgame.goal === 'draw' && <p className="text-sm font-medium text-white/65">{`Hold out for ${row ? ROW_HOLD_MOVES : HOLD_MOVES} moves and the draw is yours.`}</p>}
          </div>

          {!warning && (
            <p role="status" data-testid="endgame-status" className={`text-base font-bold ${state === 'done' ? 'text-[#39ff88]' : state === 'failed' ? 'text-[#ff9a9a]' : 'text-white/85'}`}>
              {error ? 'The engine could not be downloaded. Check your connection and try again.' : status}
            </p>
          )}
          {state === 'done' && fastest !== null && (
            <p className="text-[15px] font-medium text-white/80" data-testid="endgame-fastest">
              {moves.current <= fastest ? `You needed ${moves.current} moves. It cannot be done faster.` : `You needed ${moves.current} moves. The fastest way takes ${fastest}.`}
            </p>
          )}
          {wide && controls}
          {hinted && !solved[position] && <p className="text-[13px] font-medium text-white/60">{`With the hint: ${ENDGAME_HINT_XP} XP.`}</p>}
          {endgame.lesson && (
            <a href={`/endgames/${endgame.lesson}`} className="inline-flex items-center gap-2 self-start text-[15px] font-bold text-[#39ff88] no-underline hover:underline underline-offset-2">
              <BookOpen className="w-4 h-4" aria-hidden="true" /> Read the lesson
            </a>
          )}
        </section>
      }
    />
  );
}
