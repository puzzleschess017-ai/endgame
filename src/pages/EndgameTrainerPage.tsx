// /endgame-trainer: the endgames of the theory played out against Stockfish at full strength. Win them, or hold the draw
// (src/utils/endgameTrainer.ts). It starts with all of them as small boards (components/EndgameGallery.tsx); the one that is chosen
// is in the address (?endgame=lucena), so the Back button of the browser leads to the small boards again. The basic checkmates and
// one endgame of every other chapter are free, the others are part of Premium: they have a lock. A guest may win one, then a free
// account opens the rest of the free ones. The endgames done are marked in the browser and on the account.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowRight, BookOpen, Check, ChevronDown, Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import EndgameGallery, { EndgameName } from '../components/EndgameGallery';
import { BackButton, GalleryPage } from '../components/gallery';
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
import { recordTraining } from '../utils/dailyTraining';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { ENDGAME_LIST, ENDGAME_HINT_XP, ENDGAME_XP, HOLD_MOVES, endgameState, loadEndgames, saveEndgame, type Endgame, type EndgameGroup, type EndgameState } from '../utils/endgameTrainer';
import { onStep, stepBack, stepTo, swapStep } from '../utils/pageSteps';
import { setPageTitle } from '../utils/pageTitle';
import { TRAINING_TEXTS } from '../utils/pageText';
import { askTablebase, hintMove, inTablebase, verdictOf, verdictOfScore } from '../utils/endgameHelp';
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

export default function EndgameTrainerPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const locks = useLocks(tier);
  const syncVersion = useSyncVersion();
  const [version, setVersion] = useState(0);
  const done = useMemo(() => loadEndgames(), [syncVersion, version]);
  const isDone = (id: string) => done[id] === 'solved';
  const needs = (item: Endgame) => endgameNeeds(item.id, isDone);
  const isShut = (item: Endgame) => locks.isLocked(needs(item));
  /** The endgame to go to among these: the first open one that is not done yet. */
  const pick = (items: Endgame[]) => ENDGAME_LIST.indexOf(items.find((e) => !isShut(e) && !isDone(e.id)) ?? items.find((e) => !isShut(e)) ?? items[0]);
  /** The endgame a lesson sends the player to, or -1. */
  const [asked] = useState(askedIndex);
  const [index, setIndex] = useState(() => (asked >= 0 ? asked : pick(ENDGAME_LIST)));
  const endgame = ENDGAME_LIST[index];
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
  const game = useRef(new Chess(endgame.fen));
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

  /** `held`: the moves of the player that count for holding out, and whether the position is lost all the same. */
  const settle = useCallback((held = 0, lost = false) => {
    const next = endgameState(game.current, endgame, held, lost);
    setState(next);
    setTick((t) => t + 1);
    if (next === 'done') {
      playMoveSound('success');
      if (saveEndgame(endgame.id)) {
        recordSolvedPuzzle(Date.now(), 'endgame');
        addXp(hinted ? ENDGAME_HINT_XP : ENDGAME_XP);
      } else {
        // Won once more: no puzzle solved, but the endgame of the day is done.
        recordTraining('endgame', 1);
      }
      setVersion((v) => v + 1);
    }
    return next;
  }, [endgame, hinted]);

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
      if (!playOn && moves.current > 0) {
        let verdict;
        if (inTablebase(fen)) {
          const result = await askTablebase(fen);
          verdict = result && verdictOf(endgame.goal, result.outcome);
        } else {
          verdict = verdictOfScore(endgame.goal, (await thought)?.score ?? null);
        }
        if (id !== request.current) return;
        if (verdict === 'kept') goneAt.current = null;
        else if (verdict && goneAt.current === null) {
          goneAt.current = moves.current;
          playMoveSound('error');
          return setWarning(verdict);
        }
        if (settle(moves.current, verdict === 'lost') !== 'playing') return;
      }
      const uci = (await thought)?.move;
      if (id !== request.current || !uci) return;
      const move = game.current.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      playMoveSound(move.san.includes('+') ? 'check' : move.captured ? 'capture' : 'move');
      settle(0, goneAt.current !== null);
    } catch {
      if (id === request.current) {
        answer.current = null;
        setError(true);
      }
    } finally {
      if (id === request.current) setThinking(false);
    }
  }, [settle, think, endgame]);

  /** Whatever was on its way or shown for the position that was on the board is over. */
  const clear = () => {
    request.current += 1;
    bot.current!.cancel();
    answer.current = null;
    setState('playing');
    setThinking(false);
    setError(false);
    setWarning(null);
    setPending(null);
    setHint(null);
    setTick((t) => t + 1);
  };

  /** Puts an endgame on the board and starts it. */
  const start = (at: number) => {
    run.current += 1;
    clear();
    game.current = new Chess(ENDGAME_LIST[at].fen);
    moves.current = 0;
    goneAt.current = null;
    setHinted(false);
    locks.clear();
    setIndex(at);
    setStarted(true);
    markTrainingStart();
  };
  const open = (at: number) => {
    const query = `endgame=${ENDGAME_LIST[at].id}`;
    if (started) swapStep(query);
    else stepTo(query, '');
    start(at);
  };
  /** Back to the small boards. */
  const leave = () => {
    clear();
    setChapter(endgame.group);
    setStarted(false);
  };
  /** What the address says, after Back or Forward. */
  const follow = useRef(() => {});
  follow.current = () => {
    const at = askedIndex();
    if (at < 0) leave();
    else start(at);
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

  const play = (from: Key, to: Key, promotion?: Promotion) => {
    const move = game.current.move({ from: from as Square, to: to as Square, promotion });
    playMoveSound(move.san.includes('+') ? 'check' : move.captured ? 'capture' : 'move');
    moves.current += 1;
    setPending(null);
    setHint(null);
    settle();
  };

  const takeBack = () => {
    if (thinking || moves.current === 0) return;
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
  const last = game.current.history({ verbose: true }).at(-1);
  const goal = endgame.goal === 'win' ? (endgame.player === 'white' ? 'Win with White' : 'Win with Black') : endgame.player === 'white' ? 'Hold the draw with White' : 'Hold the draw with Black';
  const status = state === 'done' ? (endgame.goal === 'win' ? (chess.isCheckmate() ? 'Checkmate! Well done.' : 'A new queen. Well done!') : 'You held the draw. Well done!') : state === 'failed' ? (chess.isCheckmate() ? 'Checkmate. Try again.' : endgame.goal === 'win' ? 'That is only a draw. Try again.' : 'You held out, but the position is lost. Try again.') : thinking ? 'The computer is thinking…' : 'Your move';
  const gone = endgame.goal === 'win' ? 'This move gives away the win.' : 'This move gives away the draw.';
  // Nothing played yet: there is nothing to start again.
  const untouched = moves.current === 0 && !thinking;
  const wide = useMediaQuery('(min-width: 1024px)');
  // On a phone the warning may end below the edge of the screen: bring all of it into view.
  const warningBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (warning && !wide) warningBox.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [warning, wide]);
  const smallButton = `${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:opacity-40 max-lg:!px-1.5 max-lg:gap-1.5 max-lg:text-[13px] max-lg:leading-tight min-w-0 max-lg:hyphens-auto max-[360px]:!px-1 max-[360px]:text-xs`;
  const premium = tier === 'premium';
  // Without Premium the next one is the next open one that is not done yet, in whichever chapter it is.
  const next = premium ? ENDGAME_LIST[index + 1] : [...ENDGAME_LIST.slice(index + 1), ...ENDGAME_LIST.slice(0, index)].find((e) => !isShut(e) && !isDone(e.id));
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
      {state === 'done' && next ? (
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
        <button type="button" onClick={() => open(index)} className={PRIMARY_BUTTON_CLASS} data-way-on data-testid="endgame-try-again">
          Try again
        </button>
      ) : error ? (
        <button type="button" onClick={() => void reply()} className={PRIMARY_BUTTON_CLASS}>
          Try again
        </button>
      ) : null}
      <div className="grid grid-cols-3 gap-2 lg:grid-cols-2">
        <button type="button" onClick={() => void showHint()} disabled={!playable || hint !== null} title="Shows a good move" className={`${smallButton} !text-amber-200 lg:col-span-2`} data-testid="endgame-hint">
          <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" /> Hint
        </button>
        <button type="button" onClick={takeBack} disabled={thinking || moves.current === 0 || state === 'done'} className={smallButton} data-testid="endgame-take-back">
          <Undo2 className="w-4 h-4 shrink-0 max-sm:hidden" aria-hidden="true" /> Take back
        </button>
        <button type="button" onClick={() => open(index)} disabled={untouched} className={smallButton} data-testid="endgame-again">
          <RotateCcw className="w-4 h-4 shrink-0 max-sm:hidden" aria-hidden="true" /> Start again
        </button>
      </div>
    </div>
  );

  const count = ENDGAME_LIST.filter((e) => isDone(e.id)).length;

  return (
    <TrainerLayout
      username={username}
      setupFirst={!started}
      // The number of the start: "Start again" is there while playing too.
      playing={started && state === 'playing' && run.current}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      phoneBar={started ? <PhoneTask side={endgame.player} text={warning ? gone : state === 'playing' ? goal : status} right={endgame.goal === 'draw' && state === 'playing' ? `${moves.current}/${HOLD_MOVES}` : undefined} /> : undefined}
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
          <GalleryPage path="/endgame-trainer">
            <EndgameGallery
              title={TRAINING_TEXTS['/endgame-trainer'].h1}
              chapter={chapter}
              onChapter={(id) => {
                locks.clear();
                setChapter(id);
              }}
              isDone={isDone}
              needs={needs}
              locks={locks}
              onPick={(item) => open(ENDGAME_LIST.indexOf(item))}
              current={opened || run.current > 0 ? endgame : undefined}
              offer={premium ? null : <PremiumOffer wide guests from="endgames" text={`The ${ENDGAME_LIST.filter((e) => e.group === 'basic' && e.goal === 'win').length} basic checkmates are free, and one endgame in every other chapter. Premium opens all ${ENDGAME_LIST.length}.`} />}
            />
          </GalleryPage>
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
              <span className="min-w-0 break-words text-balance"><EndgameName item={endgame} /></span>
              {isDone(endgame.id) && <Check className="w-6 h-6 shrink-0 text-[#39ff88]" strokeWidth={3} aria-label="Done" />}
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-3 rounded-xl border border-[#39ff88]/50 bg-[#39ff88]/10 px-4 py-3 text-lg font-bold leading-tight text-white" data-testid="endgame-goal">
              <SideDisc side={endgame.player} />
              <span>{goal}</span>
            </p>
            <p className="text-base font-medium leading-relaxed text-white/85">{endgame.tip}</p>
            {endgame.why && (
              <details key={endgame.id} className="group rounded-xl border border-white/12 bg-white/[0.03] px-4 py-2.5" data-testid="endgame-why">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-bold text-white [&::-webkit-details-marker]:hidden">
                  Why is that so?
                  <ChevronDown className="w-4 h-4 shrink-0 text-white/65 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-2 text-[15px] font-medium leading-relaxed text-white/80">{endgame.why}</p>
              </details>
            )}
            {endgame.goal === 'draw' && <p className="text-sm font-medium text-white/65">{`Hold out for ${HOLD_MOVES} moves and the draw is yours.`}</p>}
          </div>

          {!warning && (
            <p role="status" data-testid="endgame-status" className={`text-base font-bold ${state === 'done' ? 'text-[#39ff88]' : state === 'failed' ? 'text-[#ff9a9a]' : 'text-white/85'}`}>
              {error ? 'The engine could not be downloaded. Check your connection and try again.' : status}
            </p>
          )}
          {wide && controls}
          {hinted && !isDone(endgame.id) && <p className="text-[13px] font-medium text-white/60">{`With the hint: ${ENDGAME_HINT_XP} XP.`}</p>}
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
