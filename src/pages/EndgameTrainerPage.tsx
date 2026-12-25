// /endgame-trainer: the endgames of the theory played out against Stockfish at full strength. Win them, or hold the draw
// (src/utils/endgameTrainer.ts). Free for everybody; the endgames done are marked in the browser and on the account.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowRight, BookOpen, Check, RotateCcw, Undo2 } from 'lucide-react';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import TrainerLayout from '../components/TrainerLayout';
import { ChessBot } from '../engine/bot';
import { useAppearance } from '../hooks/useAppearance';
import { useSyncVersion } from '../sync';
import { markTrainingStart, recordSolvedPuzzle } from '../utils/activity';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { ENDGAME_LIST, ENDGAME_XP, HOLD_MOVES, endgameState, loadEndgames, saveEndgame, type EndgameState } from '../utils/endgameTrainer';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp } from '../utils/xp';

type Promotion = 'q' | 'r' | 'b' | 'n';
const BOT_LEVEL = 8;

export default function EndgameTrainerPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const syncVersion = useSyncVersion();
  const [version, setVersion] = useState(0);
  const done = useMemo(() => loadEndgames(), [syncVersion, version]);
  const [index, setIndex] = useState(() => {
    const saved = loadEndgames();
    return Math.max(0, ENDGAME_LIST.findIndex((e) => saved[e.id] !== 'solved'));
  });
  const endgame = ENDGAME_LIST[index];
  const [started, setStarted] = useState(false);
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
  const count = ENDGAME_LIST.filter((e) => done[e.id] === 'solved').length;

  return (
    <TrainerLayout
      username={username}
      setupFirst={!started}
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
        <section className={CARD_CLASS} aria-label="Endgame Trainer" data-testid="endgame-trainer">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white tracking-tight">Endgame Trainer</h2>
            <span className="text-sm font-semibold text-white/60 tabular-nums" data-testid="endgame-count">{`${count} / ${ENDGAME_LIST.length}`}</span>
          </div>

          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-3 rounded-xl border border-[#39ff88]/50 bg-[#39ff88]/10 px-4 py-3 text-lg font-bold leading-tight text-white" data-testid="endgame-goal">
              <SideDisc side={endgame.player} />
              <span>{goal}</span>
            </p>
            <p className="text-sm font-medium leading-snug text-white/75">{endgame.tip}</p>
            {endgame.goal === 'draw' && <p className="text-[13px] font-medium text-white/60">{`Hold out for ${HOLD_MOVES} moves and the draw is yours.`}</p>}
          </div>

          {started && (
            <p role="status" data-testid="endgame-status" className={`text-base font-bold ${state === 'done' ? 'text-[#39ff88]' : state === 'failed' ? 'text-[#ff9a9a]' : 'text-white/85'}`}>
              {error ? 'The engine could not be downloaded. Check your connection and try again.' : status}
            </p>
          )}

          {!started ? (
            <button type="button" onClick={() => open(index, true)} className={PRIMARY_BUTTON_CLASS} data-testid="endgame-start">
              Start
            </button>
          ) : state === 'done' && index < ENDGAME_LIST.length - 1 ? (
            <button type="button" onClick={() => open(index + 1, true)} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="endgame-next">
              Next endgame <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : error ? (
            <button type="button" onClick={() => void reply()} className={PRIMARY_BUTTON_CLASS}>
              Try again
            </button>
          ) : null}
          {started && (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={takeBack} disabled={thinking || moves.current === 0 || state === 'done'} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 disabled:opacity-40`}>
                <Undo2 className="w-4 h-4" aria-hidden="true" /> Take back
              </button>
              <button type="button" onClick={() => open(index, true)} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="endgame-again">
                <RotateCcw className="w-4 h-4" aria-hidden="true" /> Start again
              </button>
            </div>
          )}
          <a href={`/endgames/${endgame.lesson}`} className="inline-flex items-center gap-2 self-start text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2">
            <BookOpen className="w-4 h-4" aria-hidden="true" /> Read the lesson
          </a>

          <ul className="flex flex-col gap-1 border-t border-white/10 pt-3" data-testid="endgame-list">
            {ENDGAME_LIST.map((item, at) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => open(at, false)}
                  aria-pressed={at === index}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${at === index ? 'bg-white/10 text-white' : 'text-white/75 hover:bg-white/5 hover:text-white'}`}
                >
                  <span className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold tabular-nums ${done[item.id] === 'solved' ? 'bg-[#39ff88] text-[#0b1424]' : 'border border-white/20 text-white/60'}`}>
                    {done[item.id] === 'solved' ? <Check className="w-3.5 h-3.5" strokeWidth={3} aria-label="Done" /> : at + 1}
                  </span>
                  <span className="flex-1">{item.title}</span>
                  <span className="text-xs font-semibold text-white/50">{item.goal === 'win' ? 'Win' : 'Draw'}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      }
    />
  );
}
