// /endgame-trainer: the endgames of the theory played out against Stockfish at full strength. Win them, or hold the draw
// (src/utils/endgameTrainer.ts). One endgame of every chapter is free, the others are part of Premium: they stand in the list with a
// lock. A guest may win one, then a free account opens the rest of the free ones. The endgames done are marked in the browser and on
// the account.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Lightbulb, Lock, RotateCcw, Undo2 } from 'lucide-react';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import { UnlockNotice, useLocks } from '../components/locks';
import { CARD_CLASS, COMPACT_CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import GuestTrialEnd from '../components/GuestTrialEnd';
import PremiumOffer, { PremiumOfferLink } from '../components/PremiumOffer';
import TrainerLayout from '../components/TrainerLayout';
import { useAuth } from '../auth';
import { ChessBot, type Thought } from '../engine/bot';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useBoardHeight } from '../hooks/useBoardHeight';
import { useSyncVersion } from '../sync';
import { endgameNeeds, FREE_ENDGAMES, unlockHint } from '../utils/access';
import { markTrainingStart, recordSolvedPuzzle } from '../utils/activity';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { ENDGAME_GROUPS, ENDGAME_LIST, ENDGAME_HINT_XP, ENDGAME_XP, HOLD_MOVES, endgameState, loadEndgames, saveEndgame, type Endgame, type EndgameGroup, type EndgameState } from '../utils/endgameTrainer';
import { setPageTitle } from '../utils/pageTitle';
import { askTablebase, hintMove, inTablebase, verdictOf, verdictOfScore } from '../utils/endgameHelp';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp } from '../utils/xp';

type Promotion = 'q' | 'r' | 'b' | 'n';
const BOT_LEVEL = 8;

/** One list in one frame, its rows divided by lines. A list longer than the board scrolls inside the frame. */
const LIST_CLASS = 'relative min-h-0 overflow-y-auto rounded-xl border border-white/10 bg-[#0d0d0d]';
const LIST_STYLE = { scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.25) transparent' } as const;
const showNotice = (box: HTMLDivElement | null) => box?.scrollIntoView({ block: 'nearest' });
const ROW_CLASS = 'flex w-full items-center gap-3 px-3.5 py-2 text-left rtl:text-right hover:bg-white/[0.06] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#39ff88]';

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
  /** The endgame a lesson sends the player to (/endgame-trainer?endgame=lucena), or -1. */
  const [asked] = useState(() => {
    const id = new URLSearchParams(window.location.search).get('endgame');
    return ENDGAME_LIST.findIndex((e) => e.id === id);
  });
  const [index, setIndex] = useState(() => (asked >= 0 ? asked : pick(ENDGAME_LIST)));
  const endgame = ENDGAME_LIST[index];
  const locked = isShut(endgame);
  /** The chapter that is open; null: the list of the chapters. */
  const [chapter, setChapter] = useState<EndgameGroup | null>(asked >= 0 ? ENDGAME_LIST[asked].group : null);
  // Sent by a lesson: it starts at once.
  const [opened, setStarted] = useState(asked >= 0);
  const boardWrap = useRef<HTMLDivElement>(null);
  const boardHeight = useBoardHeight(boardWrap);
  const list = useRef<HTMLUListElement>(null);
  // Signing out in the middle of an endgame goes back to the list.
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
  useEffect(() => {
    if (sent) markTrainingStart();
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
        recordSolvedPuzzle();
        addXp(hinted ? ENDGAME_HINT_XP : ENDGAME_XP);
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
      settle();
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

  /** Puts an endgame on the board; `play`: and starts it. */
  const open = (at: number, play: boolean) => {
    run.current += 1;
    clear();
    game.current = new Chess(ENDGAME_LIST[at].fen);
    moves.current = 0;
    goneAt.current = null;
    setHinted(false);
    locks.clear();
    setIndex(at);
    setChapter(ENDGAME_LIST[at].group);
    setStarted(play);
    if (play) markTrainingStart();
  };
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
  const status = state === 'done' ? (endgame.goal === 'win' ? 'Checkmate! Well done.' : 'You held the draw. Well done!') : state === 'failed' ? (chess.isCheckmate() ? 'Checkmate. Try again.' : endgame.goal === 'win' ? 'That is only a draw. Try again.' : 'You held out, but the position is lost. Try again.') : thinking ? 'The computer is thinking…' : 'Your move';
  const gone = endgame.goal === 'win' ? 'This move gives away the win.' : 'This move gives away the draw.';
  // Back from a game, or into a chapter: the endgame that is on the board is in view in the list.
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[data-current]');
    if (list.current && row) list.current.scrollTop = row.offsetTop - list.current.clientHeight / 2;
  }, [chapter, started, boardHeight]);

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
          <button type="button" onClick={() => open(ENDGAME_LIST.indexOf(next), true)} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="endgame-next">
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
        <button type="button" onClick={() => open(index, true)} className={PRIMARY_BUTTON_CLASS} data-way-on data-testid="endgame-try-again">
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
        <button type="button" onClick={() => open(index, true)} disabled={untouched} className={smallButton} data-testid="endgame-again">
          <RotateCcw className="w-4 h-4 shrink-0 max-sm:hidden" aria-hidden="true" /> Start again
        </button>
      </div>
    </div>
  );

  const count = ENDGAME_LIST.filter((e) => isDone(e.id)).length;

  const score = (group: EndgameGroup) => {
    const items = ENDGAME_LIST.filter((e) => e.group === group);
    return `${items.filter((e) => isDone(e.id)).length}/${items.length}`;
  };
  const isFree = (item: Endgame) => FREE_ENDGAMES.includes(item.id);
  // Without Premium the free one of the chapter stands first.
  const rows = ENDGAME_LIST.filter((e) => e.group === chapter);
  if (!premium) rows.sort((a, b) => Number(isFree(b)) - Number(isFree(a)));
  const offer = !premium && (
    <PremiumOffer guests from="endgames" text={`${FREE_ENDGAMES.length} endgames are free, one in every chapter. Premium opens all ${ENDGAME_LIST.length}.`} />
  );
  const counter = (
    <span className="text-sm font-semibold text-white/60 tabular-nums" data-testid="endgame-count">
      {`${count} of ${ENDGAME_LIST.length} solved`}
    </span>
  );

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
        <div ref={boardWrap}>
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
        </div>
      }
      belowBoard={started && !wide ? controls : undefined}
      panel={
        !started ? (
          <section className={COMPACT_CARD_CLASS} style={boardHeight ? { maxHeight: boardHeight } : undefined} aria-label="Endgame Trainer" data-testid="endgame-trainer">
            {chapter === null ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-white tracking-tight">Endgame Trainer</h2>
                  {counter}
                </div>
                <p className="mt-1 text-sm font-medium text-white/70 leading-snug">Pick an endgame and play it against Stockfish.</p>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => { locks.clear(); setChapter(null); }} aria-label="Back" title="Back" data-testid="endgame-chapters-back" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 text-white hover:border-[#39ff88] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]">
                  <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
                <h2 className="min-w-0 flex-1 break-words hyphens-auto text-xl font-bold leading-tight text-white tracking-tight">{ENDGAME_GROUPS.find((g) => g.id === chapter)!.label}</h2>
                <span className="text-sm font-semibold text-white/60 tabular-nums">{score(chapter)}</span>
              </div>
            )}
            {/* Over the endgames of a chapter, most of them with a lock; under the list of the chapters, where each has something to play. */}
            {chapter !== null && offer}
            {chapter === null ? (
              <ul className={`${LIST_CLASS} divide-y divide-white/10`} style={LIST_STYLE} data-testid="endgame-chapters">
                {ENDGAME_GROUPS.map(({ id, label }) => {
                  const items = ENDGAME_LIST.filter((e) => e.group === id);
                  const solved = items.filter((e) => isDone(e.id)).length;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        // The board shows the first one of the chapter that is not done yet.
                        onClick={() => open(pick(items), false)}
                        data-testid={`endgame-chapter-${id}`}
                        className={`${ROW_CLASS} min-h-[64px]`}
                      >
                        <span className="min-w-0 flex-1 flex flex-col gap-2">
                          <span className="text-[15px] font-bold leading-tight text-white break-words hyphens-auto">{label}</span>
                          <span className="block h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                            <span className="block h-full rounded-full bg-[#39ff88]" style={{ width: `${(solved / items.length) * 100}%` }} />
                          </span>
                        </span>
                        <span className="text-sm font-semibold tabular-nums text-white/60">{score(id)}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-white/60 rtl:rotate-180" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul ref={list} className={`${LIST_CLASS} divide-y divide-white/10`} style={LIST_STYLE} data-testid="endgame-list">
                {rows.map((item) => {
                  const shut = isShut(item);
                  return (
                    <li key={item.id} data-current={item === endgame || undefined}>
                      <button
                        type="button"
                        aria-disabled={shut || undefined}
                        title={shut ? unlockHint(tier, needs(item)) : undefined}
                        onClick={locks.choose(item.title, needs(item), () => open(ENDGAME_LIST.indexOf(item), true))}
                        data-testid={`endgame-${item.id}`}
                        className={`${ROW_CLASS} min-h-[44px]`}
                      >
                        <span className={`min-w-0 flex-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-semibold leading-snug ${shut ? 'text-white/60' : 'text-white'}`}>
                          <span className="min-w-0 break-words">{item.title}</span>
                          {!premium && isFree(item) && <span className="rounded-md bg-[#39ff88]/15 px-1.5 py-0.5 text-xs font-bold leading-tight text-[#39ff88]">Free</span>}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-white/60">{item.goal === 'win' ? 'Win' : 'Draw'}</span>
                        {shut ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-white/60" aria-hidden="true" />
                        ) : isDone(item.id) ? (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#39ff88] text-[#0a0a0a]">
                            <Check className="h-3 w-3" strokeWidth={3} aria-label="Done" />
                          </span>
                        ) : (
                          <span className="h-5 w-5 shrink-0 rounded-full border-2 border-white/20" aria-hidden="true" />
                        )}
                      </button>
                      {/* Right under the endgame that was tapped: under the whole list it is out of sight on a phone. */}
                      {locks.notice?.what === item.title && (
                        <div ref={showNotice} className="px-2 pb-2">
                          <UnlockNotice notice={locks.notice} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {chapter === null && offer}
          </section>
        ) : (
          <section className={CARD_CLASS} aria-label="Endgame Trainer" data-testid="endgame-trainer">
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <button type="button" onClick={() => open(index, false)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-[#39ff88] cursor-pointer" data-testid="endgame-back">
                  <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /> {ENDGAME_GROUPS.find((g) => g.id === endgame.group)!.label}
                </button>
                {counter}
              </div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-white tracking-tight">
                {endgame.title}
                {isDone(endgame.id) && <Check className="w-5 h-5 text-[#39ff88]" strokeWidth={3} aria-label="Done" />}
              </h2>
            </div>

            <div className="flex flex-col gap-2">
              <p className="flex items-center gap-3 rounded-xl border border-[#39ff88]/50 bg-[#39ff88]/10 px-4 py-3 text-lg font-bold leading-tight text-white" data-testid="endgame-goal">
                <SideDisc side={endgame.player} />
                <span>{goal}</span>
              </p>
              <p className="text-sm font-medium leading-snug text-white/75">{endgame.tip}</p>
              {endgame.goal === 'draw' && <p className="text-[13px] font-medium text-white/60">{`Hold out for ${HOLD_MOVES} moves and the draw is yours.`}</p>}
            </div>

            {!warning && (
              <p role="status" data-testid="endgame-status" className={`text-base font-bold ${state === 'done' ? 'text-[#39ff88]' : state === 'failed' ? 'text-[#ff9a9a]' : 'text-white/85'}`}>
                {error ? 'The engine could not be downloaded. Check your connection and try again.' : status}
              </p>
            )}
            {wide && controls}
            {hinted && !isDone(endgame.id) && <p className="text-[13px] font-medium text-white/60">{`With the hint: ${ENDGAME_HINT_XP} XP.`}</p>}
            {endgame.lesson && (
              <a href={`/endgames/${endgame.lesson}`} className="inline-flex items-center gap-2 self-start text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2">
                <BookOpen className="w-4 h-4" aria-hidden="true" /> Read the lesson
              </a>
            )}
          </section>
        )
      }
    />
  );
}
