// Play vs Computer: a full game against Stockfish at one of 8 levels, as White, Black or a random colour.
// The game is kept in this browser, so a reload carries on where it was. /blindfold/play is the same game with the
// pieces hidden: the player follows the move list and types moves (with a button to peek at the board).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowRight, Bot, Cpu, Eye, EyeOff, Flag, FlipVertical2, Microscope, RotateCcw, Undo2 } from 'lucide-react';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import { COMPACT_CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import TrainerLayout from '../components/TrainerLayout';
import PageFaq from '../components/PageFaq';
import { useAppearance } from '../hooks/useAppearance';
import { BOT_LEVELS, ChessBot, botLevel } from '../engine/bot';
import { EngineMissingError } from '../engine/client';
import { createAnalysis, currentFen, exportPgn, lastMoveAt, moveRows, playMove, statusAt, type Analysis } from '../utils/analysis';
import { playTyped } from '../utils/blindfold';
import TapBoard from '../components/TapBoard';
import SpeakToggle from '../components/SpeakToggle';
import { speakMove } from '../utils/speech';
import { currentLang } from '../i18n';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { setPageTitle } from '../utils/pageTitle';

type Side = 'white' | 'black';
type ColorChoice = Side | 'random';

interface Game {
  analysis: Analysis;
  player: Side;
  level: number;
  /** Set when the player resigned. */
  resigned?: boolean;
}

interface Saved {
  sans: string[];
  player: Side;
  level: number;
  resigned?: boolean;
}

const STORAGE_KEY = 'ctg:play-vs-computer';
const SETTINGS_KEY = 'ctg:play-vs-computer:settings';

function load<T>(key: string): T | null {
  try {
    const text = localStorage.getItem(key);
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}

function store(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or full storage: the game just is not kept */
  }
}

/** The saved game, replayed from its moves (a broken save is ignored). */
function savedGame(key: string): Game | null {
  const saved = load<Saved>(key);
  if (!saved || !Array.isArray(saved.sans) || (saved.player !== 'white' && saved.player !== 'black')) return null;
  let analysis = createAnalysis();
  const chess = new Chess();
  for (const san of saved.sans) {
    let made;
    try {
      made = chess.move(san);
    } catch {
      return null;
    }
    const result = playMove(analysis, made.from, made.to, made.promotion as 'q' | 'r' | 'b' | 'n' | undefined);
    if (!result) return null;
    analysis = result.analysis;
  }
  return { analysis, player: saved.player, level: botLevel(saved.level).level, resigned: saved.resigned };
}

function sideToMove(fen: string): Side {
  return fen.split(' ')[1] === 'b' ? 'black' : 'white';
}

const LEVEL_BUTTON_CLASS =
  'flex flex-col items-center justify-center rounded-xl border py-2 cursor-pointer transition-colors min-h-[52px] focus-visible:outline-2 focus-visible:outline-[#39ff88]';
const CHOICE_BUTTON_CLASS =
  'flex-1 rounded-xl border py-2.5 text-sm font-bold cursor-pointer transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-[#39ff88]';

/** The board with every piece taken off: what a blindfold player sees. */
function hidePieces(fen: string): string {
  return `8/8/8/8/8/8/8/8${fen.slice(fen.indexOf(' '))}`;
}

const INPUT_CLASS =
  'flex-1 min-w-0 rounded-xl bg-[#101b2f] border border-white/20 px-3 py-2.5 text-base font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-[#39ff88]';

export default function PlayPage({ blindfold = false }: { blindfold?: boolean }) {
  const gameKey = blindfold ? `${STORAGE_KEY}:blindfold` : STORAGE_KEY;
  const settingsKey = blindfold ? `${SETTINGS_KEY}:blindfold` : SETTINGS_KEY;
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const settings = useMemo(() => load<{ level: number; color: ColorChoice }>(settingsKey), [settingsKey]);
  const [level, setLevel] = useState(() => botLevel(settings?.level ?? 3).level);
  const [color, setColor] = useState<ColorChoice>(() => settings?.color ?? 'white');
  const [game, setGame] = useState<Game | null>(() => savedGame(gameKey));
  const [orientation, setOrientation] = useState<Side>(() => game?.player ?? 'white');
  const [pending, setPending] = useState<PendingPromotion | null>(null);
  const [syncToken, setSyncToken] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  // Blindfold: the typed move, a note when it can not be played, and whether the pieces are shown for a moment.
  const [typed, setTyped] = useState('');
  const [typedHint, setTypedHint] = useState<string | null>(null);
  const [peek, setPeek] = useState(false);

  const botRef = useRef<ChessBot | null>(null);
  if (!botRef.current) botRef.current = new ChessBot();
  useEffect(() => () => botRef.current?.dispose(), []);

  useEffect(() => {
    setPageTitle(blindfold ? 'Play Blindfold Chess vs Computer | Chess Tactics Guide' : 'Play vs Computer | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        blindfold
          ? 'Play blindfold chess online against the computer: the pieces are hidden, you follow the moves and type yours. Free, 8 levels.'
          : 'Play chess against the computer (Stockfish) online for free, from beginner level to master strength.',
      );
  }, [blindfold]);

  useEffect(() => store(settingsKey, { level, color }), [settingsKey, level, color]);
  useEffect(() => {
    store(gameKey, game ? ({ sans: game.analysis.moves.map((m) => m.san), player: game.player, level: game.level, resigned: game.resigned } satisfies Saved) : null);
  }, [gameKey, game]);

  const analysis = game?.analysis ?? createAnalysis();
  const fen = currentFen(analysis);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = sideToMove(fen);
  const status = statusAt(analysis);
  const over = Boolean(game && (status.over || game.resigned));
  const playerToMove = Boolean(game && !over && turn === game.player);
  // Blindfold: the pieces stay hidden while the game runs (unless the player peeks); at the end they are shown.
  const hidden = blindfold && Boolean(game) && !over && !peek;
  const dests = useMemo(() => (playerToMove && !blindfold ? getLegalDests(chess) : new Map<Key, Key[]>()), [chess, playerToMove, blindfold]);
  const last = lastMoveAt(analysis);
  const rows = useMemo(() => moveRows(analysis), [analysis]);

  const sync = () => setSyncToken((t) => t + 1);

  // The move list follows the game: the newest move is always in view (only the list scrolls, never the page).
  const listRef = useRef<HTMLDivElement>(null);
  const moveCount = analysis.moves.length;
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [moveCount]);
  // The computer's move, when it was the last one played (it is also written above the list).
  const computerSan = game && moveCount > 0 && turn === game.player ? analysis.moves[moveCount - 1].san : null;

  // The computer's turn: ask the bot, then play its move (a short pause so the move can be seen coming).
  useEffect(() => {
    if (!game || over || turn === game.player) return;
    let cancelled = false;
    setThinking(true);
    const started = Date.now();
    botRef.current!
      .move(fen, game.level)
      .then((uci) => {
        if (cancelled || !uci) return;
        const wait = Math.max(0, 350 - (Date.now() - started));
        window.setTimeout(() => {
          if (cancelled) return;
          // Blindfold: the computer's move is also said aloud (when the player turned that on).
          if (blindfold) {
            try {
              const san = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
              speakMove(san, currentLang);
            } catch {
              // not a legal move here: nothing to say
            }
          }
          setGame((g) => {
            if (!g || currentFen(g.analysis) !== fen) return g;
            const result = playMove(g.analysis, uci.slice(0, 2), uci.slice(2, 4), uci.length > 4 ? (uci[4] as 'q' | 'r' | 'b' | 'n') : undefined);
            if (!result) return g;
            playMoveSound(result.move.check ? 'check' : result.move.capture ? 'capture' : 'move');
            return { ...g, analysis: result.analysis };
          });
          setSyncToken((t) => t + 1);
          setThinking(false);
        }, wait);
      })
      .catch((error) => {
        if (cancelled) return;
        setThinking(false);
        setEngineError(
          error instanceof EngineMissingError ? 'The computer is not available on this server right now.' : 'The computer did not answer. Try a new game.',
        );
      });
    return () => {
      cancelled = true;
      setThinking(false);
    };
  }, [game, over, turn, fen]);

  const start = () => {
    botRef.current?.cancel();
    const player: Side = color === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : color;
    setEngineError(null);
    setPending(null);
    setGame({ analysis: createAnalysis(), player, level });
    setOrientation(player);
    setTyped('');
    setTypedHint(null);
    setPeek(false);
    sync();
  };

  const newGame = () => {
    botRef.current?.cancel();
    setPending(null);
    setGame(null);
    setEngineError(null);
    sync();
  };

  const makeMove = (from: Key, to: Key, promotion?: 'q' | 'r' | 'b' | 'n') => {
    setPending(null);
    if (!game) return;
    const result = playMove(game.analysis, from, to, promotion);
    if (!result) {
      sync();
      return;
    }
    playMoveSound(result.move.check ? 'check' : result.move.capture ? 'capture' : 'move');
    setGame({ ...game, analysis: result.analysis });
  };

  const handleUserMove = (from: Key, to: Key) => {
    if (!playerToMove) {
      sync();
      return;
    }
    if (isPromotionMove(chess, from as Square, to as Square)) {
      setPending({ from, to, color: turn });
      return;
    }
    makeMove(from, to);
  };

  /** Blindfold: plays the typed move ("Nf3", "e4", "O-O"; capitals and "+" are optional). */
  const submitTyped = () => {
    if (!playerToMove || !typed.trim()) return;
    const played = playTyped(fen, typed);
    if (!played) {
      setTypedHint('That is not a legal move here. Check the notation (for example Nf3, exd5 or O-O) and try again.');
      return;
    }
    setTypedHint(null);
    setTyped('');
    const promotion = played.uci[4] as 'q' | 'r' | 'b' | 'n' | undefined;
    makeMove(played.uci.slice(0, 2) as Key, played.uci.slice(2, 4) as Key, promotion);
  };

  /** Takes back the player's last move (and the computer's answer to it). */
  const takeback = () => {
    if (!game || game.resigned) return;
    botRef.current?.cancel();
    const moves = game.analysis.moves;
    // Back to the last position where it was the player's turn, before their move.
    let keep = moves.length;
    do keep--;
    while (keep >= 0 && sideToMove(keep === 0 ? analysis.startFen : moves[keep - 1].fen) !== game.player);
    if (keep < 0) return;
    const trimmed = moves.slice(0, keep);
    setPending(null);
    setGame({ ...game, analysis: { startFen: game.analysis.startFen, moves: trimmed, index: trimmed.length } });
    sync();
  };

  // The button stands beside Takeback and Flip: the first click only asks, the second one (within four seconds) resigns.
  const [sureToResign, setSureToResign] = useState(false);
  useEffect(() => {
    if (!sureToResign) return;
    const t = window.setTimeout(() => setSureToResign(false), 4000);
    return () => window.clearTimeout(t);
  }, [sureToResign]);
  const resign = () => {
    if (!game || over) return;
    if (!sureToResign) return setSureToResign(true);
    setSureToResign(false);
    botRef.current?.cancel();
    setGame({ ...game, resigned: true });
  };

  const result = (() => {
    if (!game) return null;
    if (game.resigned) return { text: 'You resigned. The computer wins.', good: false };
    if (!status.over) return null;
    if (chess.isCheckmate()) {
      const youWon = turn !== game.player;
      return { text: youWon ? 'Checkmate! You win. 🎉' : 'Checkmate. The computer wins.', good: youWon };
    }
    return { text: status.text, good: true };
  })();

  // Celebrate a win once.
  const celebrated = useRef<string | null>(null);
  useEffect(() => {
    const key = game ? `${game.analysis.moves.length}:${result?.text}` : null;
    if (result?.good && result.text.startsWith('Checkmate') && celebrated.current !== key) {
      celebrated.current = key;
      playMoveSound('success');
    }
  }, [result, game]);

  const levelInfo = botLevel(game?.level ?? level);
  const pgnHref =
    game && game.analysis.moves.length > 0
      ? `/analysis?pgn=${encodeURIComponent(exportPgn(game.analysis, blindfold ? 'vs Computer (blindfold)' : 'vs Computer'))}`
      : null;
  const canTakeback = Boolean(game && !game.resigned && !thinking && game.analysis.moves.some((_, i) => sideToMove(i === 0 ? game.analysis.startFen : game.analysis.moves[i - 1].fen) === game.player));

  const setupPanel = (
    <div className={COMPACT_CARD_CLASS} data-testid="play-setup">
      <div className="flex items-center gap-2.5">
        <span className="h-10 w-10 rounded-xl bg-[#39ff88]/15 flex items-center justify-center shrink-0">
          <Bot className="w-5 h-5 text-[#39ff88]" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">{blindfold ? 'Blindfold Chess vs Computer' : 'Play vs Computer'}</h2>
          <p className="text-xs font-semibold text-white/65">Choose how strong the computer plays.</p>
        </div>
      </div>

      {blindfold && (
        <p className="text-sm font-medium text-white/75 leading-relaxed" data-testid="blindfold-note">
          The pieces stay hidden. Follow the moves in the list, then tap two squares or type your move, for example e4 or Nf3. If you get lost, you can peek at the board.
        </p>
      )}
      {blindfold && <SpeakToggle />}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold text-white" id="level-label">
          Level
        </p>
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-labelledby="level-label">
          {BOT_LEVELS.map((l) => {
            const on = l.level === level;
            return (
              <button
                key={l.level}
                type="button"
                role="radio"
                aria-checked={on}
                data-testid={`level-${l.level}`}
                onClick={() => setLevel(l.level)}
                className={`${LEVEL_BUTTON_CLASS} ${on ? 'bg-[#39ff88] border-[#39ff88] text-[#101b2f]' : 'bg-[#101b2f] border-white/20 text-white hover:border-white'}`}
              >
                <span className="text-lg font-extrabold leading-none">{l.level}</span>
                <span className={`text-[11px] font-semibold mt-1 ${on ? 'text-[#101b2f]/75' : 'text-white/55'}`}>~{l.rating}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold text-white" id="color-label">
          You play
        </p>
        <div className="flex gap-2" role="radiogroup" aria-labelledby="color-label">
          {(
            [
              ['white', 'White'],
              ['random', 'Random'],
              ['black', 'Black'],
            ] as const
          ).map(([value, label]) => {
            const on = color === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                data-testid={`color-${value}`}
                onClick={() => setColor(value)}
                className={`${CHOICE_BUTTON_CLASS} ${on ? 'bg-[#39ff88] border-[#39ff88] text-[#101b2f]' : 'bg-[#101b2f] border-white/20 text-white hover:border-white'}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <button type="button" data-testid="play-start" onClick={start} className={PRIMARY_BUTTON_CLASS}>
        Start game
      </button>

      <a
        href={blindfold ? '/play' : '/blindfold/play'}
        data-testid="play-other-mode"
        // A phone has no link to the game with the pieces (Sidebar leaves it out there too).
        className={`${blindfold ? 'hidden sm:inline-flex' : 'inline-flex'} items-center gap-1.5 self-start py-2.5 text-sm font-semibold text-[#39ff88] hover:underline underline-offset-2`}
      >
        {blindfold ? 'Play with the pieces on the board' : 'Play blindfold: the pieces stay hidden'}
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
    </div>
  );

  const gamePanel = game && (
    <div className={COMPACT_CARD_CLASS} data-testid="play-panel">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-10 w-10 rounded-xl bg-cyan-400/15 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5 text-cyan-300" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white tracking-tight leading-tight">Computer · Level {levelInfo.level}</h2>
            <p className="text-xs font-semibold text-white/60">{`Rating about ${levelInfo.rating} · you play ${game.player === 'white' ? 'White' : 'Black'}`}</p>
          </div>
        </div>
      </div>

      <div aria-live="polite">
        {computerSan && !engineError && (
          <p data-testid="play-computer-move" className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-cyan-300/30 bg-cyan-400/10 px-3 py-2 text-sm font-semibold text-white/80">
            <span>Computer played</span>
            <span className="text-xl font-extrabold text-cyan-200" translate="no">{computerSan}</span>
          </p>
        )}
        {engineError ? (
          <p role="alert" data-testid="play-error" className="text-sm font-semibold text-[#ff7a7a]">
            {engineError}
          </p>
        ) : result ? (
          <p data-testid="play-result" className={`rounded-xl px-3 py-2.5 text-base font-bold ${result.good ? 'bg-[#39ff88]/15 text-[#39ff88]' : 'bg-[#ff7a7a]/12 text-[#ff9a9a]'}`}>
            {result.text}
          </p>
        ) : (
          <p data-testid="play-status" className="flex items-center gap-2 text-sm font-semibold text-white/80">
            {thinking || turn !== game.player ? (
              <>
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-bounce" />
                </span>
                The computer is thinking…
              </>
            ) : (
              <>Your move{chess.inCheck() ? ' – you are in check!' : ''}</>
            )}
          </p>
        )}
      </div>

      <div ref={listRef} data-testid="move-list" className={`${blindfold ? 'max-h-[220px]' : 'max-h-[120px]'} min-h-[44px] overflow-y-auto rounded-xl bg-[#101b2f] border border-white/10 p-1.5`}>
        {rows.length === 0 ? (
          <p className="px-2 py-1 text-sm font-medium text-white/60">{game.player === 'white' ? 'You start: make your first move.' : 'The computer starts.'}</p>
        ) : (
          <ol className="flex flex-col gap-0.5">
            {rows.map((row) => (
              <li key={row.number} className="flex items-center gap-1 text-sm font-bold text-white">
                <span className="w-9 shrink-0 text-right pr-1.5 text-xs font-semibold text-white/55 tabular-nums">{row.number}.</span>
                <span className="flex-1 px-2 py-0.5">{row.white?.san ?? '…'}</span>
                <span className="flex-1 px-2 py-0.5">{row.black?.san ?? ''}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {blindfold && !over && (
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            submitTyped();
          }}
        >
          <div className="flex gap-2">
            <input
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
                setTypedHint(null);
              }}
              disabled={!playerToMove}
              autoFocus={window.matchMedia('(pointer: fine)').matches}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Your move"
              placeholder="Your move, e.g. Nf3"
              data-testid="blindfold-input"
              className={INPUT_CLASS}
            />
            <button type="submit" disabled={!playerToMove || !typed.trim()} className={`${PRIMARY_BUTTON_CLASS} !w-auto px-4`}>
              Play
            </button>
          </div>
          {typedHint && (
            <p role="alert" className="text-xs font-semibold text-[#ff9a9a]">
              {typedHint}
            </p>
          )}
        </form>
      )}

      {over ? (
        <div className="flex flex-col gap-2">
          <button type="button" data-testid="play-again" onClick={start} className={PRIMARY_BUTTON_CLASS}>
            Play again
          </button>
          <div className="grid grid-cols-2 gap-2">
            {pgnHref && (
              <a href={pgnHref} data-testid="play-analyse" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 no-underline`}>
                <Microscope className="w-4 h-4" aria-hidden="true" /> Analyse game
              </a>
            )}
            <button type="button" data-testid="play-new" onClick={newGame} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 ${pgnHref ? '' : 'col-span-2'}`}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Change level
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            data-testid="play-takeback"
            onClick={takeback}
            disabled={!canTakeback}
            className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 !px-2`}
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" /> Takeback
          </button>
          {blindfold ? (
            <button
              type="button"
              data-testid="play-peek"
              aria-pressed={peek}
              onClick={() => {
                setPeek((p) => !p);
                sync();
              }}
              className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 !px-2`}
            >
              {peek ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              {peek ? 'Hide' : 'Peek'}
            </button>
          ) : (
            <button
              type="button"
              data-testid="play-flip"
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 !px-2`}
            >
              <FlipVertical2 className="w-4 h-4" aria-hidden="true" /> Flip
            </button>
          )}
          <button
            type="button"
            data-testid="play-resign"
            onClick={resign}
            className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-1.5 !px-2 hover:!border-[#ff7a7a] hover:text-[#ff9a9a] ${sureToResign ? '!border-[#ff7a7a] !bg-[#8f3848]' : ''}`}
          >
            <Flag className="w-4 h-4" aria-hidden="true" /> {sureToResign ? 'Resign?' : 'Resign'}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <TrainerLayout
      setupFirst={!game}
      footer={!game ? <PageFaq path="/play" collapsible /> : undefined}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      board={
        <ChessboardPanel
          fen={hidden ? hidePieces(fen) : fen}
          overlay={
            blindfold && playerToMove ? (
              <TapBoard
                fen={fen}
                orientation={orientation}
                onMove={(san) => {
                  const played = playTyped(fen, san);
                  if (!played) return;
                  setTyped('');
                  setTypedHint(null);
                  makeMove(played.uci.slice(0, 2) as Key, played.uci.slice(2, 4) as Key, played.uci[4] as 'q' | 'r' | 'b' | 'n' | undefined);
                }}
              />
            ) : undefined
          }
          orientation={orientation}
          turnColor={turn}
          dests={dests}
          // Blindfold: no marked squares of the last move while the pieces are hidden (they would show where it was).
          lastMove={last && !hidden ? [last.from as Key, last.to as Key] : undefined}
          check={chess.inCheck() && !hidden ? turn : false}
          hintArrow={null}
          viewOnly={blindfold || !playerToMove}
          syncToken={syncToken}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
          onUserMove={handleUserMove}
          pendingPromotion={pending}
          onSelectPromotion={(piece) => pending && makeMove(pending.from, pending.to, piece)}
          onCancelPromotion={() => {
            setPending(null);
            sync();
          }}
        />
      }
      panel={game ? gamePanel : setupPanel}
    />
  );
}
