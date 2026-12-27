// /endgame-trainer: the endgames of the theory played out against Stockfish at full strength. Win them, or hold the draw
// (src/utils/endgameTrainer.ts). Part of Premium: everybody else sees the list, with locks. The endgames done are marked in
// the browser and on the account.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowLeft, ArrowRight, BookOpen, Check, RotateCcw, Undo2 } from 'lucide-react';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import { LOCKED_CLASS, LockMark, UnlockNotice, useLocks } from '../components/locks';
import { CARD_CLASS, COMPACT_CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, segmentClass } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import PremiumOffer from '../components/PremiumOffer';
import TrainerLayout from '../components/TrainerLayout';
import { useAuth } from '../auth';
import { ChessBot } from '../engine/bot';
import { useAppearance } from '../hooks/useAppearance';
import { useSyncVersion } from '../sync';
import { ACCESS, unlockHint } from '../utils/access';
import { markTrainingStart, recordSolvedPuzzle } from '../utils/activity';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { ENDGAME_LEVELS, ENDGAME_LIST, ENDGAME_XP, HOLD_MOVES, endgameState, loadEndgames, saveEndgame, type EndgameState } from '../utils/endgameTrainer';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp } from '../utils/xp';

type Promotion = 'q' | 'r' | 'b' | 'n';
const BOT_LEVEL = 8;

export default function EndgameTrainerPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const locks = useLocks(tier);
  const locked = !ACCESS[tier].endgames;
  const syncVersion = useSyncVersion();
  const [version, setVersion] = useState(0);
  const done = useMemo(() => loadEndgames(), [syncVersion, version]);
  const [index, setIndex] = useState(() => {
    const saved = loadEndgames();
    return Math.max(0, ENDGAME_LIST.findIndex((e) => saved[e.id] !== 'solved'));
  });
  const endgame = ENDGAME_LIST[index];
  /** The level whose endgames are in the list. */
  const level = endgame.level;
  const [opened, setStarted] = useState(false);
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
  const run = useRef(0);
  const bot = useRef<ChessBot | null>(null);
  if (!bot.current) bot.current = new ChessBot();
  useEffect(() => {
    const engine = bot.current;
    return () => engine?.dispose();
  }, []);
  useEffect(() => setPageTitle('Chess Endgame Trainer: Play Against Stockfish | Chess Tactics Guide'), []);

  const settle = useCallback(() => {
    const next = endgameState(game.current, endgame, moves.current);
    setState(next);
    setTick((t) => t + 1);
    if (next === 'done') {
      playMoveSound('success');
      if (saveEndgame(endgame.id)) {
        recordSolvedPuzzle();
        addXp(ENDGAME_XP);
      }
      setVersion((v) => v + 1);
    }
    return next;
  }, [endgame]);

  const reply = useCallback(async () => {
    const id = run.current;
    setThinking(true);
    setError(false);
    try {
      const uci = await bot.current!.move(game.current.fen(), BOT_LEVEL);
      if (id !== run.current || !uci) return;
      const move = game.current.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      playMoveSound(move.san.includes('+') ? 'check' : move.captured ? 'capture' : 'move');
      settle();
    } catch {
      if (id === run.current) setError(true);
    } finally {
      if (id === run.current) setThinking(false);
    }
  }, [settle]);

  /** Puts an endgame on the board; `play`: and starts it. */
  const open = (at: number, play: boolean) => {
    run.current += 1;
    bot.current!.cancel();
    game.current = new Chess(ENDGAME_LIST[at].fen);
    moves.current = 0;
    setIndex(at);
    setStarted(play);
    setState('playing');
    setThinking(false);
    setError(false);
    setPending(null);
    setTick((t) => t + 1);
    if (play) markTrainingStart();
  };
  // Where the computer has the first move, it plays it once the endgame has started.
  const computerToMove = started && state === 'playing' && !thinking && !error && game.current.turn() !== endgame.player[0];
  useEffect(() => {
    if (computerToMove) void reply();
  }, [computerToMove, reply]);

  const play = (from: Key, to: Key, promotion?: Promotion) => {
    const move = game.current.move({ from: from as Square, to: to as Square, promotion });
    playMoveSound(move.san.includes('+') ? 'check' : move.captured ? 'capture' : 'move');
    moves.current += 1;
    setPending(null);
    settle();
  };

  const takeBack = () => {
    if (thinking || moves.current === 0) return;
    game.current.undo();
    if (game.current.turn() !== endgame.player[0]) game.current.undo();
    moves.current -= 1;
    setState('playing');
    setTick((t) => t + 1);
  };

  const fen = game.current.fen();
  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn() === 'w' ? 'white' : 'black';
  const playable = started && state === 'playing' && !thinking && turn === endgame.player;
  const dests = useMemo(() => (playable ? getLegalDests(chess) : new Map<Key, Key[]>()), [chess, playable]);
  const last = game.current.history({ verbose: true }).at(-1);
  const goal = endgame.goal === 'win' ? (endgame.player === 'white' ? 'Win with White' : 'Win with Black') : endgame.player === 'white' ? 'Hold the draw with White' : 'Hold the draw with Black';
  const status = state === 'done' ? (endgame.goal === 'win' ? 'Checkmate! Well done.' : 'You held the draw. Well done!') : state === 'failed' ? (chess.isCheckmate() ? 'Checkmate. Try again.' : 'That is only a draw. Try again.') : thinking ? 'The computer is thinking…' : 'Your move';
  // Nothing played yet: there is nothing to start again.
  const untouched = moves.current === 0 && !thinking;
  const count = ENDGAME_LIST.filter((e) => done[e.id] === 'solved').length;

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
      phoneBar={started ? <PhoneTask side={endgame.player} text={state === 'playing' ? goal : status} right={endgame.goal === 'draw' && state === 'playing' ? `${moves.current}/${HOLD_MOVES}` : undefined} /> : undefined}
      board={
        <ChessboardPanel
          fen={fen}
          orientation={endgame.player}
          turnColor={turn}
          dests={dests}
          lastMove={last ? [last.from as Key, last.to as Key] : undefined}
          check={chess.inCheck() ? turn : false}
          hintArrow={null}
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
      panel={
        !started ? (
          <section className={COMPACT_CARD_CLASS} aria-label="Endgame Trainer" data-testid="endgame-trainer">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white tracking-tight">Endgame Trainer</h2>
                {counter}
              </div>
              {!locked && <p className="mt-1 text-sm font-medium text-white/70 leading-snug">Pick an endgame and play it against Stockfish.</p>}
            </div>
            {locked && (
              <PremiumOffer guests from="endgames" text={`The Endgame Trainer is part of Premium: ${ENDGAME_LIST.length} endgames in four levels, to win or hold against Stockfish.`} />
            )}
            <div className="flex flex-col gap-3" data-testid="endgame-list">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#0d0d0d] p-1" role="group" aria-label="Level">
                {ENDGAME_LEVELS.map((name, at) => {
                  const items = ENDGAME_LIST.filter((e) => e.level === at + 1);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={level === at + 1}
                      // The board shows the first one of the level that is not done yet.
                      onClick={() => open(ENDGAME_LIST.indexOf(items.find((e) => done[e.id] !== 'solved') ?? items[0]), false)}
                      data-testid={`endgame-level-${at + 1}`}
                      className={`${segmentClass(level === at + 1, true)} !flex items-center justify-between gap-2 !px-2.5`}
                    >
                      <span className="fit-text min-w-0 flex-1 overflow-hidden whitespace-nowrap text-left rtl:text-right">{name}</span>
                      <span className="text-xs tabular-nums opacity-70">{`${items.filter((e) => done[e.id] === 'solved').length}/${items.length}`}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {ENDGAME_LIST.map((item, at) =>
                  item.level !== level ? null : (
                    <button
                      key={item.id}
                      type="button"
                      aria-disabled={locked || undefined}
                      title={locked ? unlockHint(tier, 'premium') : undefined}
                      onClick={locks.choose('The Endgame Trainer', 'premium', () => open(at, true))}
                      data-testid={`endgame-${item.id}`}
                      className={`flex min-h-[52px] items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0d0d0d] px-2.5 py-2 text-left hover:border-[#39ff88] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${locked ? LOCKED_CLASS : ''}`}
                    >
                      <span className="min-w-0 flex flex-col gap-0.5">
                        <span className="text-[13px] font-semibold leading-tight text-white [overflow-wrap:anywhere]">{item.title}</span>
                        <span className="text-[11px] font-medium leading-tight text-white/60">{item.goal === 'win' ? 'Win' : 'Hold the draw'}</span>
                      </span>
                      {done[item.id] === 'solved' && (
                        <span className="w-5 h-5 shrink-0 rounded-full flex items-center justify-center bg-[#39ff88] text-[#0a0a0a]">
                          <Check className="w-3 h-3" strokeWidth={3} aria-label="Done" />
                        </span>
                      )}
                      {locked && <LockMark />}
                    </button>
                  ),
                )}
              </div>
            </div>
            <UnlockNotice notice={locks.notice} />
          </section>
        ) : (
          <section className={CARD_CLASS} aria-label="Endgame Trainer" data-testid="endgame-trainer">
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <button type="button" onClick={() => open(index, false)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-[#39ff88] cursor-pointer" data-testid="endgame-back">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All endgames
                </button>
                {counter}
              </div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-white tracking-tight">
                {endgame.title}
                {done[endgame.id] === 'solved' && <Check className="w-5 h-5 text-[#39ff88]" strokeWidth={3} aria-label="Done" />}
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

            <p role="status" data-testid="endgame-status" className={`text-base font-bold ${state === 'done' ? 'text-[#39ff88]' : state === 'failed' ? 'text-[#ff9a9a]' : 'text-white/85'}`}>
              {error ? 'The engine could not be downloaded. Check your connection and try again.' : status}
            </p>

            {state === 'done' && index < ENDGAME_LIST.length - 1 ? (
              <button type="button" onClick={() => open(index + 1, true)} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-way-on data-testid="endgame-next">
                Next endgame <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : state === 'failed' ? (
              <button type="button" onClick={() => open(index, true)} className={PRIMARY_BUTTON_CLASS} data-way-on data-testid="endgame-try-again">
                Try again
              </button>
            ) : error ? (
              <button type="button" onClick={() => void reply()} className={PRIMARY_BUTTON_CLASS}>
                Try again
              </button>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={takeBack} disabled={thinking || moves.current === 0 || state === 'done'} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:opacity-40`}>
                <Undo2 className="w-4 h-4" aria-hidden="true" /> Take back
              </button>
              <button type="button" onClick={() => open(index, true)} disabled={untouched} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:opacity-40`} data-testid="endgame-again">
                <RotateCcw className="w-4 h-4" aria-hidden="true" /> Start again
              </button>
            </div>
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
