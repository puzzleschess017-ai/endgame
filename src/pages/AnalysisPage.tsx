import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Square } from 'chess.js';
import type { Key } from 'chessground/types';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  FlipVertical2,
  Pause,
  Play,
  PencilLine,
  RotateCcw,
} from 'lucide-react';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import { SEGMENT_FRAME_CLASS, segmentClass, COMPACT_CARD_CLASS, SECONDARY_BUTTON_CLASS, TRIO_BUTTON_CLASS } from '../components/panelUi';
import EnginePanel, { bestEngineMove } from '../components/EnginePanel';
import { useEngine } from '../hooks/useEngine';
import { useMoveRatings } from '../hooks/useMoveRatings';
import MoveIcon, { BoardMark, MOVE_LOOKS } from '../components/MoveIcon';
import ReviewSummary from '../components/ReviewSummary';
import { pvToSan } from '../engine/uci';
import EvalBar from '../components/EvalBar';
import { useAuth } from '../auth';
import { ACCESS, canUseEngine } from '../utils/access';
import TrainerLayout from '../components/TrainerLayout';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useAppearance } from '../hooks/useAppearance';
import {
  back,
  createAnalysis,
  currentFen,
  exportPgn,
  forward,
  goTo,
  lastMoveAt,
  moveRows,
  parsePgn,
  playMove,
  positionAt,
  statusAt,
  toEnd,
  toStart,
  type Analysis,
  type Players,
} from '../utils/analysis';
import { copyText } from '../utils/clipboard';
import { looksLikeGameLink, readGameLink } from '../utils/gameLink';
import { loadOwnGames } from '../utils/ownGames';
import { REVIEW_FROM, reviewsUsed, takeGameLink, takeReview } from '../utils/gameReviews';
import GuestTrialEnd from '../components/GuestTrialEnd';
import PremiumOffer from '../components/PremiumOffer';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { buildFen, parseFen, validateFen } from '../utils/editor';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { setPageTitle } from '../utils/pageTitle';

/** Autoplay steps through the game one move a second. */
const AUTOPLAY_MS = 1000;
const AUTOPLAY_KEY = 'analysis-autoplay-on-import';

function readAutoplayOnImport(): boolean {
  try {
    return window.localStorage.getItem(AUTOPLAY_KEY) !== 'off';
  } catch {
    return true;
  }
}

const CHESSCOM_NAME_KEY = 'analysis-chesscom-name';

/** The player on Chess.com whose games are opened here: the one typed last, else the one of "Your Games". */
function readChesscomName(): string {
  try {
    return window.localStorage.getItem(CHESSCOM_NAME_KEY) ?? loadOwnGames()?.players.chesscom?.user ?? '';
  } catch {
    return '';
  }
}

/** The players of a game opened by its address (?pgn=). */
function initialPlayers(): Players | undefined {
  const pgn = new URLSearchParams(window.location.search).get('pgn');
  const parsed = pgn ? parsePgn(pgn) : null;
  return parsed?.ok ? parsed.players : undefined;
}

/** Who plays this side: over the board the one at the top, under it the one at the bottom. */
function PlayerName({ players, side }: { players: Players; side: 'white' | 'black' }) {
  const { name, rating } = players[side];
  return (
    <p className="flex min-w-0 items-center gap-2 text-sm font-bold leading-5 text-white" data-testid={`player-${side}`}>
      <span className={`h-3 w-3 shrink-0 rounded-full border border-white/60 ${side === 'white' ? 'bg-white' : 'bg-black'}`} role="img" aria-label={side === 'white' ? 'White' : 'Black'} />
      <span className="truncate" translate="no">{name || '?'}</span>
      {rating && <span className="font-semibold text-white/60 tabular-nums" translate="no">{rating}</span>}
    </p>
  );
}

const NAV_BUTTON_CLASS =
  'py-1.5 rounded-xl bg-[#0d0d0d] border border-white/20 hover:border-[#39ff88] hover:text-[#39ff88] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-white/20 disabled:hover:text-white text-white flex items-center justify-center cursor-pointer min-h-[36px] focus-visible:outline-2 focus-visible:outline-[#39ff88]';

/** Reads a FEN typed or pasted by the person. Missing fields are filled in; illegal positions are refused with a reason. */
function readFen(text: string): { ok: true; fen: string } | { ok: false; error: string } {
  const parsed = parseFen(text);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const fen = buildFen(parsed.position);
  const validation = validateFen(fen);
  return validation.ok ? { ok: true, fen } : { ok: false, error: validation.reason };
}

/**
 * What the page opens with: a line of moves from the address (?pgn=, used by the opening lessons) or a position
 * (?fen=) when they are legal, else the starting position.
 */
function initialAnalysis(): Analysis {
  const params = new URLSearchParams(window.location.search);
  const pgn = params.get('pgn');
  if (pgn) {
    const parsed = parsePgn(pgn);
    if (parsed.ok) return { startFen: parsed.startFen, moves: parsed.moves, index: parsed.moves.length };
  }
  const fen = params.get('fen');
  if (fen) {
    const read = readFen(fen);
    if (read.ok) return createAnalysis(read.fen);
  }
  return createAnalysis();
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export default function AnalysisPage() {
  const [appearance, setAppearance] = useAppearance();
  const { tier, status: authStatus } = useAuth();
  // ?review=1: the example of Home, whose moves are rated at once. It does not count as one of the visitor's games.
  const [asked] = useState(() => new URLSearchParams(window.location.search).get('review') === '1');
  const [engineOn, setEngineOn] = useState(asked);
  const [username] = useState(() => readSavedUsername());

  const [analysis, setAnalysis] = useState<Analysis>(initialAnalysis);
  const [players, setPlayers] = useState(initialPlayers);
  const [orientation, setOrientation] = useState<'white' | 'black'>(() => (new URLSearchParams(window.location.search).get('side') === 'black' ? 'black' : 'white'));
  const [pending, setPending] = useState<PendingPromotion | null>(null);
  const [syncToken, setSyncToken] = useState(0);
  const [hoverUci, setHoverUci] = useState<string | null>(null);
  const [fenDraft, setFenDraft] = useState<string | null>(null);
  const narrow = useMediaQuery('(max-width: 1023px)');
  /** Beside the board there is room for one card: the moves and the engine, or loading a position. A phone shows both. */
  const [loading, setLoading] = useState(() => !/[?&](pgn|fen)=/.test(window.location.search));
  /** The game on the board came in when the visitor had none left: it opens, and its moves get no marks. */
  const [closed, setClosed] = useState(false);
  /** A game has just come in and its moves are not all rated yet: until then it is being loaded, and the board waits. */
  const [fresh, setFresh] = useState(asked && analysis.moves.length > 0);
  const [fenError, setFenError] = useState<string | null>(null);
  const [pgnDraft, setPgnDraft] = useState('');
  const [pgnError, setPgnError] = useState<{ error: string; near?: string } | null>(null);
  const [linkDraft, setLinkDraft] = useState(takeGameLink);
  const [linkName, setLinkName] = useState(readChesscomName);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const link = readGameLink(linkDraft);
  const [copied, setCopied] = useState<'fen' | 'pgn' | null>(null);
  const [playing, setPlaying] = useState(false);
  const [autoplayOnImport, setAutoplayOnImport] = useState(readAutoplayOnImport);

  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPageTitle('Board Analysis | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'Board analysis: load a game or any chess position and see every move rated with Stockfish, from brilliant to blunder. Free.',
      );
  }, []);

  const fen = currentFen(analysis);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const dests = useMemo(() => getLegalDests(chess), [chess]);
  const turn = chess.turn();
  const turnColor = turn === 'w' ? 'white' : 'black';
  const lastMove = lastMoveAt(analysis);
  const status = statusAt(analysis);
  const rows = useMemo(() => moveRows(analysis), [analysis]);

  // The engine is limited by ENGINE_TIER (free for everybody now): a switch left on while a tier is not allowed does nothing.
  const engineAllowed = canUseEngine(tier);
  const reviewing = engineOn && engineAllowed;
  const ratings = useMoveRatings(reviewing && !closed, analysis);
  const loadingGame = fresh && reviewing && !closed && !ratings.failed && ratings.done < analysis.moves.length;
  const waitingRef = useRef(false);
  waitingRef.current = loadingGame;
  // While a game is loading all the strength goes to its moves.
  const engine = useEngine(reviewing && !loadingGame, fen);
  const rated = analysis.index > 0 ? ratings.moves[analysis.index - 1] : null;
  const better = rated?.better ? pvToSan(positionAt(analysis, analysis.index - 1), [rated.better], 1)[0] : undefined;

  const atStart = analysis.index === 0;
  const atEnd = analysis.index === analysis.moves.length;

  // A line pointed at in the engine list is only meant for the position it was shown for.
  useEffect(() => {
    setHoverUci(null);
  }, [fen]);

  const sync = () => setSyncToken((t) => t + 1);

  const soundFor = (move: { capture: boolean; check: boolean }) =>
    playMoveSound(move.check ? 'check' : move.capture ? 'capture' : 'move');

  const makeMove = (from: Key, to: Key, promotion?: 'q' | 'r' | 'b' | 'n') => {
    setPlaying(false);
    const result = playMove(analysis, from, to, promotion);
    setPending(null);
    if (!result) {
      sync();
      return;
    }
    setAnalysis(result.analysis);
    setLoading(false);
    soundFor(result.move);
  };

  const handleUserMove = (from: Key, to: Key) => {
    if (isPromotionMove(chess, from as Square, to as Square)) {
      setPending({ from, to, color: turnColor });
      return;
    }
    makeMove(from, to);
  };

  /** Plays a move of the engine list ("e7e8q"). */
  const playUci = (uci: string) => {
    const promotion = uci.length > 4 ? (uci[4] as 'q' | 'r' | 'b' | 'n') : undefined;
    makeMove(uci.slice(0, 2) as Key, uci.slice(2, 4) as Key, promotion);
  };

  const navigate = useCallback((next: (a: Analysis) => Analysis) => {
    if (waitingRef.current) return;
    setPlaying(false);
    setPending(null);
    setAnalysis((a) => next(a));
    setSyncToken((t) => t + 1);
  }, []);

  const analysisRef = useRef(analysis);
  analysisRef.current = analysis;

  const stepForward = useCallback(() => {
    const next = forward(analysisRef.current);
    if (waitingRef.current || next === analysisRef.current) return;
    setPending(null);
    setAnalysis(next);
    setSyncToken((t) => t + 1);
    const move = next.moves[next.index - 1];
    playMoveSound(move.check ? 'check' : move.capture ? 'capture' : 'move');
  }, []);

  // Autoplay: one move a second until the end of the game, then it stops by itself.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (forward(analysisRef.current) === analysisRef.current) setPlaying(false);
      else stepForward();
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [playing, stepForward]);

  /** Play from where the board is; at the last move, start again from the first position. */
  const togglePlay = useCallback(() => {
    if (waitingRef.current) return;
    if (playing) {
      setPlaying(false);
      return;
    }
    if (forward(analysisRef.current) === analysisRef.current) {
      setPending(null);
      setAnalysis((a) => toStart(a));
      setSyncToken((t) => t + 1);
    }
    setPlaying(true);
  }, [playing]);

  // The game is loaded (or will not be): the board is free and the game plays by itself, if that is wanted.
  useEffect(() => {
    if (!fresh || loadingGame) return;
    setFresh(false);
    setPlaying(autoplayOnImport && analysisRef.current.moves.length > 0);
  }, [fresh, loadingGame, autoplayOnImport]);

  // Arrow keys step through the game, Home and End jump to the ends.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'ArrowLeft') navigate(back);
      else if (event.key === 'ArrowRight') {
        setPlaying(false);
        stepForward();
      } else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement)) togglePlay();
      else if (event.key === 'Home') navigate(toStart);
      else if (event.key === 'End') navigate(toEnd);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, stepForward, togglePlay]);

  // Keep the move that is shown inside the visible part of the move list (without moving the page).
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[data-current="true"]');
    if (!list || !active) {
      if (list) list.scrollTop = 0;
      return;
    }
    // The list is the positioned parent of the move buttons, so offsetTop is already measured inside it.
    const top = active.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top - 8;
    else if (top + active.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + active.offsetHeight - list.clientHeight + 8;
    }
  }, [analysis.index, analysis.moves.length, analysis.startFen]);

  const flash = (what: 'fen' | 'pgn') => {
    setCopied(what);
    window.setTimeout(() => setCopied((c) => (c === what ? null : c)), 1600);
  };

  const startFrom = (newFen: string) => {
    setPlaying(false);
    setPending(null);
    setAnalysis(createAnalysis(newFen));
    setClosed(false);
    setFresh(false);
    setPlayers(undefined);
    setFenDraft(null);
    setFenError(null);
    sync();
  };

  const loadFen = () => {
    const read = readFen(fenDraft ?? fen);
    if (!read.ok) {
      setFenError(read.error);
      return;
    }
    startFrom(read.fen);
    setLoading(false);
  };

  const openGame = (result: { startFen: string; moves: Analysis['moves']; players?: Players }) => {
    setPending(null);
    setClosed(!takeReview(tier, result));
    setPlayers(result.players);
    setAnalysis({ startFen: result.startFen, moves: result.moves, index: 0 });
    setPlaying(false);
    setFresh(true);
    // Somebody who brings a game wants to know how it was played.
    if (engineAllowed) setEngineOn(true);
    setPgnError(null);
    setLoading(false);
    setPgnDraft('');
    setLinkDraft('');
    setLinkError(null);
    setFenDraft(null);
    setFenError(null);
    sync();
    // On a phone the boxes are under the moves: back up to the board, where the game now plays.
    if (narrow) window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const importPgn = () => {
    const result = parsePgn(pgnDraft);
    if (result.ok) openGame(result);
    else setPgnError(result);
  };

  const changeLink = (text: string) => {
    setLinkDraft(text);
    setLinkError(null);
    const named = readGameLink(text)?.player;
    if (named) setLinkName(named);
  };

  const importLink = async () => {
    if (linkBusy) return;
    if (!link) {
      setLinkError('That is not a link to a game on Chess.com or Lichess.');
      return;
    }
    const user = link.site === 'chesscom' ? linkName.trim() : '';
    if (link.site === 'chesscom' && !user) {
      setLinkError('Type the username of one of the two players.');
      return;
    }
    setLinkBusy(true);
    setLinkError(null);
    try {
      const res = await fetch(`/api/game-link?${new URLSearchParams({ link: linkDraft.trim(), ...(user ? { user } : {}) })}`);
      const body = (await res.json()) as { pgn?: string; white?: string; black?: string; error?: string };
      if (!res.ok || !body.pgn) {
        setLinkError(body.error ?? 'The game could not be loaded in time. Try again.');
        return;
      }
      const result = parsePgn(body.pgn);
      if (!result.ok) {
        setLinkError(result.error);
        return;
      }
      if (user) {
        try {
          window.localStorage.setItem(CHESSCOM_NAME_KEY, user);
        } catch {
          // Private mode: the name is typed again next time.
        }
      }
      // The board stands on the side of the player whose game it is.
      const mine = user || (loadOwnGames()?.players.lichess?.user ?? '');
      setOrientation(link.side ?? (mine !== '' && body.black?.toLowerCase() === mine.toLowerCase() ? 'black' : 'white'));
      openGame(result);
    } catch {
      setLinkError('The game could not be loaded in time. Try again.');
    } finally {
      setLinkBusy(false);
    }
  };

  // A link typed on Home opens by itself, once it is known who is here; a game on Chess.com only when the name is known too.
  const fromHome = useRef(linkDraft !== '');
  useEffect(() => {
    if (!fromHome.current || authStatus !== 'ready') return;
    fromHome.current = false;
    if (link && (link.site === 'lichess' || linkName.trim())) void importLink();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authStatus]);

  const reviews = reviewsUsed(tier);

  const moveButton = (san: string, index: number) => {
    const current = analysis.index === index;
    const mark = ratings.moves[index - 1]?.rating;
    return (
      <button
        type="button"
        data-testid={`move-${index}`}
        data-current={current}
        aria-current={current ? 'step' : undefined}
        onClick={() => navigate((a) => goTo(a, index))}
        className={`flex-1 min-w-0 flex items-center justify-between gap-1.5 text-left px-2.5 py-1.5 rounded-lg text-sm font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
          current ? 'bg-[#39ff88] text-[#0d0d0d]' : 'text-white hover:bg-white/10'
        }`}
      >
        <span translate="no" dir="ltr">{san}</span>
        {mark && <MoveIcon rating={mark} className="w-[18px] h-[18px]" />}
      </button>
    );
  };

  const arrowUci = hoverUci ?? (engineOn && engineAllowed ? bestEngineMove(engine) : null);
  const hintArrow: [Key, Key] | null = arrowUci ? [arrowUci.slice(0, 2) as Key, arrowUci.slice(2, 4) as Key] : null;
  const editorHref = `/editor?fen=${encodeURIComponent(fen)}`;

  /** On a phone the field for a link stands right under the board until there is a game, then below the moves. */
  const linkFirst = narrow && analysis.moves.length === 0;
  const linkForm = (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void importLink();
      }}
    >
      <label htmlFor="tb-link" className="text-sm font-bold text-white">
        Link to a game on Chess.com or Lichess
      </label>
      <div className="flex gap-2">
        <input
          id="tb-link"
          data-testid="link-input"
          value={linkDraft}
          onChange={(e) => changeLink(e.target.value)}
          placeholder="https://www.chess.com/game/live/..."
          inputMode="url"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="none"
          className="min-w-0 flex-1 bg-[#0d0d0d] border border-white/20 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-white/60 min-h-[42px] focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        />
        {link?.site !== 'chesscom' && (
          <button type="submit" data-testid="link-import" disabled={!linkDraft.trim() || linkBusy} className={`${SECONDARY_BUTTON_CLASS} !w-auto`}>
            {linkBusy ? 'Loading...' : 'Open'}
          </button>
        )}
      </div>
      {link?.site === 'chesscom' && (
        <>
          <label htmlFor="tb-link-name" className="text-xs font-semibold text-white/80">
            Username of one of the two players
          </label>
          <div className="flex gap-2">
            <input
              id="tb-link-name"
              data-testid="link-name"
              value={linkName}
              onChange={(e) => {
                setLinkName(e.target.value);
                setLinkError(null);
              }}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              maxLength={40}
              className="min-w-0 flex-1 bg-[#0d0d0d] border border-white/20 rounded-lg px-3 py-2 text-sm font-semibold text-white min-h-[42px] focus-visible:outline-2 focus-visible:outline-[#39ff88]"
            />
            <button type="submit" data-testid="link-import" disabled={linkBusy} className={`${SECONDARY_BUTTON_CLASS} !w-auto`}>
              {linkBusy ? 'Loading...' : 'Open'}
            </button>
          </div>
        </>
      )}
      {linkError && (
        <p role="alert" data-testid="link-error" className="text-sm font-semibold text-[#ff7a7a]">
          {linkError}
        </p>
      )}
      {reviews.most !== Infinity && !linkError && (
        <p className="text-xs font-semibold text-white/65 tabular-nums" data-testid="reviews-left">
          {tier === 'free' ? `Games analyzed today: ${reviews.used} of ${reviews.most}` : reviews.used === 0 ? 'Your first game is free, no account needed.' : `A free account analyzes ${ACCESS.free.reviews.most} games a day.`}
        </p>
      )}
    </form>
  );

  const sharePanel = (
    <div className={COMPACT_CARD_CLASS} data-testid="share-panel">
      {!linkFirst && linkForm}
      <div className="flex flex-col gap-2">
        <label htmlFor="tb-pgn" className="text-sm font-bold text-white">
          Game (PGN)
        </label>
        <textarea
          id="tb-pgn"
          data-testid="pgn-input"
          value={pgnDraft}
          onChange={(e) => {
            setPgnError(null);
            // A link pasted in the wrong box is still understood.
            if (looksLikeGameLink(e.target.value)) {
              setPgnDraft('');
              changeLink(e.target.value.trim());
              return;
            }
            setPgnDraft(e.target.value);
          }}
          rows={3}
          placeholder="Paste a game here, for example 1. e4 e5 2. Nf3 Nc6"
          spellCheck={false}
          className="bg-[#0d0d0d] border border-white/20 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-white/60 resize-y focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        />
        <label className="flex items-center gap-2 text-xs font-semibold text-white/80 cursor-pointer select-none">
          <input
            type="checkbox"
            data-testid="pgn-autoplay"
            checked={autoplayOnImport}
            onChange={(e) => {
              setAutoplayOnImport(e.target.checked);
              try {
                window.localStorage.setItem(AUTOPLAY_KEY, e.target.checked ? 'on' : 'off');
              } catch {
                // Private mode: the choice lasts until the page is closed.
              }
            }}
            className="w-4 h-4 accent-[#39ff88] cursor-pointer"
          />
          Autoplay after import (1 move per second)
        </label>
        {pgnError && (
          <p role="alert" data-testid="pgn-error" className="text-sm font-semibold text-[#ff7a7a]">
            {pgnError.error}
            {pgnError.near && (
              <code className="ml-1.5 rounded bg-[#0d0d0d] px-1.5 py-0.5 font-mono text-[13px] text-white" translate="no">
                {pgnError.near}
              </code>
            )}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" data-testid="pgn-import" onClick={importPgn} disabled={!pgnDraft.trim()} className={SECONDARY_BUTTON_CLASS}>
            Import PGN
          </button>
          <button
            type="button"
            data-testid="pgn-copy"
            disabled={analysis.moves.length === 0}
            onClick={async () => {
              if (await copyText(exportPgn(analysis, 'Analysis', players))) flash('pgn');
            }}
            className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}
          >
            {copied === 'pgn' ? <Check className="w-4 h-4 text-[#39ff88]" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
            {copied === 'pgn' ? 'Copied' : 'Copy PGN'}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="tb-fen" className="text-sm font-bold text-white">
          Position (FEN)
        </label>
        <div className="flex gap-2">
          <input
            id="tb-fen"
            data-testid="fen-input"
            value={fenDraft ?? fen}
            onChange={(e) => {
              setFenDraft(e.target.value);
              setFenError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') loadFen();
            }}
            spellCheck={false}
            autoComplete="off"
            className="min-w-0 flex-1 bg-[#0d0d0d] border border-white/20 rounded-lg px-3 py-2 text-xs font-mono text-white min-h-[42px] focus-visible:outline-2 focus-visible:outline-[#39ff88]"
          />
          <button type="button" data-testid="fen-load" onClick={loadFen} className={`${SECONDARY_BUTTON_CLASS} !w-auto`}>
            Load
          </button>
          <button
            type="button"
            data-testid="fen-copy"
            aria-label="Copy FEN"
            title="Copy FEN"
            onClick={async () => {
              if (await copyText(fen)) flash('fen');
            }}
            className={`${SECONDARY_BUTTON_CLASS} !w-auto !px-3`}
          >
            {copied === 'fen' ? <Check className="w-4 h-4 text-[#39ff88]" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
        {fenError && (
          <p role="alert" data-testid="fen-error" className="text-sm font-semibold text-[#ff7a7a]">
            {fenError}
          </p>
        )}
      </div>
      <a
        href="/games"
        data-testid="analysis-games"
        className="flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-[#0d0d0d] px-3 py-2.5 text-sm font-bold text-white no-underline hover:border-[#39ff88] hover:text-[#39ff88] focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      >
        What do you miss in your own games?
        <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
      </a>
    </div>
  );

  return (
    <TrainerLayout
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      board={
        <div className="flex flex-col gap-1.5">
        {players && <PlayerName players={players} side={orientation === 'white' ? 'black' : 'white'} />}
        <div className="relative flex items-stretch gap-1.5 sm:gap-2">
          {/* The evaluation bar while the engine is on. */}
          {engineOn && engineAllowed && <EvalBar line={engine.lines[0] ?? null} orientation={orientation} won={chess.isCheckmate() ? (turn === 'w' ? 'black' : 'white') : undefined} />}
          <div className="flex-1 min-w-0">
        <ChessboardPanel
          fen={fen}
          orientation={orientation}
          turnColor={turnColor}
          dests={dests}
          lastMove={lastMove ? [lastMove.from as Key, lastMove.to as Key] : undefined}
          check={chess.inCheck() ? turnColor : false}
          hintArrow={hintArrow}
          viewOnly={loadingGame}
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
          overlay={rated && lastMove ? <BoardMark key={`${analysis.index} ${fen}`} rating={rated.rating} square={lastMove.to} orientation={orientation} /> : undefined}
        />
          </div>
          {loadingGame && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 rounded-xl bg-[#0d0d0d]/85 px-6 text-center" role="status" data-testid="game-loading">
              <p className="text-xl sm:text-2xl font-bold text-white tracking-tight">Loading the game</p>
              <div className="h-2.5 w-full max-w-[300px] overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                <div className="h-full rounded-full bg-[#39ff88] transition-[width] duration-300" style={{ width: `${(ratings.done / analysis.moves.length) * 100}%` }} />
              </div>
              <p className="text-sm font-semibold text-white/75 tabular-nums">{`Rating the moves: ${ratings.done} of ${analysis.moves.length}`}</p>
              <button
                type="button"
                data-testid="game-loading-skip"
                onClick={() => {
                  setFresh(false);
                  setPlaying(autoplayOnImport);
                }}
                className="min-h-[44px] px-3 text-sm font-semibold text-white/75 hover:text-white underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]"
              >
                Show the game now
              </button>
            </div>
          )}
        </div>
        {players && <PlayerName players={players} side={orientation} />}
        </div>
      }
      panel={
        <div className="flex flex-col gap-4 lg:gap-2.5">
        {!narrow && (
          <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`} role="group" aria-label="Board Analysis">
            <button type="button" aria-pressed={!loading} onClick={() => setLoading(false)} className={segmentClass(!loading, true)} data-testid="tab-analysis">
              Analysis
            </button>
            <button type="button" aria-pressed={loading} onClick={() => setLoading(true)} className={segmentClass(loading, true)} data-testid="tab-load">
              Import a game
            </button>
          </div>
        )}
        {linkFirst && <div className={COMPACT_CARD_CLASS}>{linkForm}</div>}
        {(narrow || !loading) && (
        <div className={COMPACT_CARD_CLASS} data-testid="analysis-panel">
          {/* Beside the board the two tabs above stand for the heading. */}
          <div className="lg:sr-only">
            <h2 className="text-xl font-bold text-white tracking-tight">Board Analysis</h2>
          </div>

          <div className="flex min-h-[20px] items-center gap-x-2" aria-live="polite">
            {rated && lastMove && !status.over ? (
              <p data-testid="move-verdict" className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm font-semibold text-white leading-tight">
                <MoveIcon rating={rated.rating} title={false} className="w-5 h-5" />
                <strong translate="no" dir="ltr">{lastMove.san}</strong>
                <span>{MOVE_LOOKS[rated.rating].label}</span>
                {better && <span className="text-white/70">{`Best was ${better}`}</span>}
              </p>
            ) : (
              <p data-testid="analysis-status" className="text-xs font-semibold text-white/70">
                {status.text}
              </p>
            )}
          </div>

          <EnginePanel
            tier={tier}
            fen={fen}
            on={engineOn}
            onToggle={setEngineOn}
            state={engine}
            onHover={setHoverUci}
            onPlay={playUci}
          />

          <div className="grid grid-cols-5 gap-2" role="group" aria-label="Move navigation">
            <button type="button" data-testid="nav-start" onClick={() => navigate(toStart)} disabled={atStart || loadingGame} className={NAV_BUTTON_CLASS} aria-label="First position" title="First position (Home)">
              <ChevronsLeft className="w-5 h-5" />
            </button>
            <button type="button" data-testid="nav-back" onClick={() => navigate(back)} disabled={atStart || loadingGame} className={NAV_BUTTON_CLASS} aria-label="Previous move" title="Previous move (Left arrow)">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              data-testid="nav-autoplay"
              onClick={togglePlay}
              disabled={analysis.moves.length === 0 || loadingGame}
              aria-pressed={playing}
              className={`${NAV_BUTTON_CLASS} ${playing ? '!border-[#39ff88] !text-[#39ff88]' : ''}`}
              aria-label={playing ? 'Pause autoplay' : 'Autoplay, one move per second'}
              title={playing ? 'Pause (Space)' : 'Autoplay, one move per second (Space)'}
            >
              {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button type="button" data-testid="nav-forward" onClick={() => { setPlaying(false); stepForward(); }} disabled={atEnd || loadingGame} className={NAV_BUTTON_CLASS} aria-label="Next move" title="Next move (Right arrow)">
              <ChevronRight className="w-5 h-5" />
            </button>
            <button type="button" data-testid="nav-end" onClick={() => navigate(toEnd)} disabled={atEnd || loadingGame} className={NAV_BUTTON_CLASS} aria-label="Last position" title="Last position (End)">
              <ChevronsRight className="w-5 h-5" />
            </button>
          </div>

          <div
            ref={listRef}
            data-testid="move-list"
            className="relative max-h-[84px] lg:max-h-[clamp(84px,calc(100dvh-620px),320px)] min-h-[44px] overflow-y-auto rounded-xl bg-[#0d0d0d] border border-white/10 p-1.5"
          >
            {rows.length === 0 ? (
              <p className="px-2 py-1 text-sm font-medium text-white/60">Moves you play appear here.</p>
            ) : (
              <ol className="flex flex-col gap-0.5">
                {rows.map((row) => (
                  <li key={row.number} className="flex items-center gap-1">
                    <span className="w-9 shrink-0 text-right pr-1.5 text-xs font-semibold text-white/60 tabular-nums">{row.number}.</span>
                    {row.white ? moveButton(row.white.san, row.white.index) : <span className="flex-1 px-2.5 text-sm font-bold text-white/60">…</span>}
                    {row.black ? moveButton(row.black.san, row.black.index) : <span className="flex-1" />}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {closed &&
            (tier === 'guest' ? (
              <GuestTrialEnd tight path="/analysis" text={`You have used your free game. With a free account the moves of ${ACCESS.free.reviews.most} games a day get their marks.`} />
            ) : (
              <PremiumOffer tight from="analysis" text={`You have analyzed ${ACCESS.free.reviews.most} games today, and ${ACCESS.free.reviews.most} more are free tomorrow. Premium analyzes as many as you like.`} />
            ))}
          {reviewing && !closed && !loadingGame && analysis.moves.length >= REVIEW_FROM && <ReviewSummary ratings={ratings} blackFirst={analysis.startFen.split(' ')[1] === 'b'} players={players} />}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              data-testid="btn-flip"
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              className={`${TRIO_BUTTON_CLASS} !min-h-[36px] !py-1.5`}
            >
              <FlipVertical2 className="w-4 h-4" aria-hidden="true" /> Flip
            </button>
            <button type="button" data-testid="btn-reset" onClick={() => startFrom(analysis.startFen)} className={`${TRIO_BUTTON_CLASS} !min-h-[36px] !py-1.5`}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Reset
            </button>
            <a
              href={editorHref}
              data-testid="btn-edit"
              className={`${TRIO_BUTTON_CLASS} !min-h-[36px] !py-1.5 no-underline`}
            >
              <PencilLine className="w-4 h-4" aria-hidden="true" /> Edit
            </a>
          </div>
        </div>
        )}
        {/* On a phone the moves and the engine come right under the board, and loading a position after them. */}
        {(narrow || loading) && sharePanel}
        </div>
      }
    />
  );
}
