// "Mate in 2": the composed problems of the Instagram reels, one after another. White's first move is usually a quiet one,
// so a wrong try is answered with the move that lets Black escape, and after the right one Black defends and the mate has
// to be found too. The rules are in src/matein2/solve.ts.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, Lightbulb, Lock, Puzzle, XCircle } from '../components/icons';
import ChessboardPanel, { type PendingPromotion } from '../components/ChessboardPanel';
import FollowInstagram, { SubscribeYouTube } from '../components/FollowInstagram';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, SETUP_CARD_CLASS } from '../components/panelUi';
import TrainerLayout from '../components/TrainerLayout';
import PageFaq from '../components/PageFaq';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { usePuzzleDay } from '../hooks/usePuzzleDay';
import { MATE_POSITIONS } from '../matein2/positions';
import GuestTrialEnd, { GuestButtons } from '../components/GuestTrialEnd';
import NextPuzzleClock from '../components/NextPuzzleClock';
import { PremiumTrialButton } from '../components/PremiumOffer';
import RemindByEmail from '../components/RemindByEmail';
import { useAuth } from '../auth';
import {
  isLocked,
  loadMateProgress,
  loadMissed,
  loadToday,
  MATE2_HINT_XP,
  MATE2_XP,
  nextIndex,
  playedOn,
  saveMateProgress,
  saveMissed,
  saveToday,
  startIndex,
  withMateResult,
  withPlayed,
  type MateResult,
} from '../matein2/progress';
import { answerFirstMove, solutionLines, startFen } from '../matein2/solve';
import { useSyncVersion } from '../sync';
import { ACCESS } from '../utils/access';
import { markTrainingStart, recordSolvedPuzzle } from '../utils/activity';
import { getLegalDests, isPromotionMove } from '../utils/chessHelpers';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp } from '../utils/xp';

const SETUPS = MATE_POSITIONS.map((position) => position.setup);
/** How many numbers the list shows at once. */
const GROUP = 40;
const PAGES = Math.ceil(MATE_POSITIONS.length / GROUP);
/** How many new puzzles a free account may play a day. */
const A_DAY = ACCESS.free.mate2.most;
const REPLY_MS = 450;
const ESCAPE_MS = 2400;
const MISS_MS = 900;
/** How long the mate stays on the board before the next puzzle comes by itself: longer than elsewhere, it took a while to find. */
const NEXT_MS = 1500;

type Promotion = 'q' | 'r' | 'b' | 'n';
/** first: White's first move is awaited; second: Black has defended, the mate is awaited; wait: a move is being answered. */
type Phase = 'first' | 'second' | 'wait' | 'solved';
type Note = { kind: 'escape'; first: string; reply: string } | { kind: 'stalemate'; first: string } | { kind: 'right'; reply: string } | { kind: 'not-mate' } | null;

interface BoardState {
  fen: string;
  lastMove?: [Key, Key];
}

function soundOf(san: string): 'move' | 'capture' | 'check' {
  return /[+#]/.test(san) ? 'check' : san.includes('x') ? 'capture' : 'move';
}

/** The state of the puzzle in a few words, on a chip: above the board on a phone, in the panel on a big screen. */
function StateChip({ phase, note, marked }: { phase: Phase; note: Note; /** The hint: a frame stands around the piece to move. */ marked: boolean }) {
  const base = 'inline-flex items-center gap-1.5 h-[30px] rounded-full px-3 text-sm font-bold border whitespace-nowrap';
  if (phase === 'solved') {
    return (
      <span className={`${base} bg-[#39ff88]/15 border-[#39ff88]/45 text-[#39ff88]`} data-testid="mate2-chip">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> Checkmate!
      </span>
    );
  }
  if (note && note.kind !== 'right') {
    return (
      <span className={`${base} bg-rose-500/15 border-rose-400/45 text-rose-200`} role="status" data-testid="mate2-chip">
        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        {note.kind === 'escape' ? <span>{`Black escapes: ${note.reply}`}</span> : note.kind === 'stalemate' ? <span>Stalemate</span> : <span>Not mate, try again</span>}
      </span>
    );
  }
  if (marked) {
    return (
      <span className={`${base} bg-amber-300/10 border-amber-300/45 text-amber-200`} role="status" data-testid="mate2-chip">
        <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Move this piece</span>
      </span>
    );
  }
  if (note?.kind === 'right') {
    return (
      <span className={`${base} bg-[#39ff88]/15 border-[#39ff88]/45 text-[#39ff88]`} role="status" data-testid="mate2-chip">
        <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Right! Now mate</span>
      </span>
    );
  }
  return (
    <span className={`${base} bg-white/[0.08] border-white/15 text-white/90`} data-testid="mate2-chip">
      <span className="w-3 h-3 rounded-full shrink-0 bg-white" aria-hidden="true" /> White to play
    </span>
  );
}

export default function MateInTwoPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const [progress, setProgress] = useState(loadMateProgress);
  const [index, setIndex] = useState(() => startIndex(window.location.search, SETUPS, progress));
  // The marks are kept on the account too: when a sync brings marks from another device, they are read again.
  const syncVersion = useSyncVersion();
  // The new puzzles a free account has played today; at midnight UTC, with the new daily puzzle, it may play as many again.
  const day = usePuzzleDay();
  const [today, setToday] = useState(loadToday);
  useEffect(() => {
    if (syncVersion === 0) return;
    setProgress(loadMateProgress());
    setToday(loadToday());
  }, [syncVersion]);
  const position = MATE_POSITIONS[index];
  // The time on a puzzle counts from when it is shown (src/utils/activity.ts).
  useEffect(() => markTrainingStart(), [index]);
  const { tier } = useAuth();
  const guest = tier === 'guest';
  // A guest may play one puzzle, a free account a few new ones a day: solved, missed or shown, each counts. Then the others ask
  // for an account, or for Premium.
  const [missed, setMissed] = useState(loadMissed);
  const played = useMemo(() => ({ ever: new Set([...Object.keys(progress), ...(guest ? missed : [])]), today: playedOn(day, today) }), [progress, guest, missed, day, today]);
  const isShut = (at: number) => isLocked(tier, MATE_POSITIONS[at], played);
  // A guest's puzzle counts from the first wrong move, but it stays open until another one is opened: it can be tried again
  // and solved, and its solution can be read.
  const [begun, setBegun] = useState(() => !isShut(index));
  // The position is shown, but it can not be played or solved without an account (or, for more in a day, without Premium).
  const locked = isShut(index) && !(guest && begun);
  const start = useMemo(() => startFen(position), [position]);
  /** The open puzzle became one of the day's while it was open. */
  const [counted, setCounted] = useState(false);
  // Which of the day's free puzzles this one is: the same number from its first move to its solution, and one more on the next new puzzle.
  // 0: it takes nothing from them, because it was played before or is open to everybody.
  const free = position.short || (!counted && (progress[position.setup] || played.today.has(position.setup))) ? 0 : played.today.size + (counted ? 0 : 1);

  const [board, setBoard] = useState<BoardState>({ fen: start });
  const [phase, setPhase] = useState<Phase>('first');
  const [note, setNote] = useState<Note>(null);
  const [solutionOpen, setSolutionOpen] = useState(false);
  // The hint puts a frame around the piece to move: at the first move and, asked for again, at the mate. With either one the
  // puzzle still counts as solved, for half the XP.
  const [hints, setHints] = useState({ first: false, second: false });
  const [pending, setPending] = useState<PendingPromotion | null>(null);
  const [syncToken, setSyncToken] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const later = (ms: number, run: () => void) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    setPageTitle('Mate in 2 Chess Puzzles with Solutions | Chess Tactics Guide');
  }, []);

  /** Puts a position on the board; the token makes the board drop a move that was taken back. */
  const show = (next: BoardState) => {
    setBoard(next);
    setPending(null);
    setSyncToken((t) => t + 1);
  };

  const open = (next: number) => {
    const to = (next + MATE_POSITIONS.length) % MATE_POSITIONS.length;
    window.clearTimeout(timer.current);
    setIndex(to);
    setBegun(!isShut(to));
    show({ fen: startFen(MATE_POSITIONS[to]) });
    setPhase('first');
    setNote(null);
    setSolutionOpen(false);
    setHints({ first: false, second: false });
    setCounted(false);
    // The address names the puzzle, so it can be shared and opened again.
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?p=${to + 1}`);
  };

  const remember = (result: MateResult) => {
    // Read again: another tab may have saved something meanwhile.
    const saved = loadMateProgress();
    const next = withMateResult({ ...progress, ...saved }, position.setup, result);
    saveMateProgress(next);
    setProgress(next);
  };

  /** One of the new puzzles of the day, for a free account. One it has played before, or of a YouTube Short, takes nothing from them. */
  const countToday = () => {
    if (tier !== 'free' || position.short || progress[position.setup] || played.today.has(position.setup)) return;
    const next = withPlayed(loadToday(), day, position.setup);
    saveToday(next);
    setToday(next);
    setCounted(true);
  };

  /**
   * Counts the puzzle from its first move, right or wrong: whoever found the first move and went on with the arrow had played it too.
   * It stays open, also when it was the last one: it can be tried again and solved.
   */
  const countPlayed = () => {
    countToday();
    if (!guest) return;
    const next = [...new Set([...loadMissed(), ...missed, position.setup])];
    saveMissed(next);
    setMissed(next);
  };

  const hinted = hints.first || hints.second;
  /** This solve was the first one. A puzzle that had its mark already was opened to be looked at. */
  const [fresh, setFresh] = useState(false);
  const solved = () => {
    setPhase('solved');
    setFresh(!progress[position.setup]);
    if (!progress[position.setup]) {
      recordSolvedPuzzle();
      addXp(hinted ? MATE2_HINT_XP : MATE2_XP);
    }
    countToday();
    remember('solved');
  };

  const play = (from: Key, to: Key, promotion?: Promotion) => {
    const chess = new Chess(board.fen);
    const move = chess.move({ from: from as Square, to: to as Square, promotion });
    playMoveSound(soundOf(move.san));
    setPending(null);
    setBoard({ fen: chess.fen(), lastMove: [from, to] });

    if (phase === 'second') {
      if (chess.isCheckmate()) return solved();
      const before = board;
      countPlayed();
      setPhase('wait');
      setNote({ kind: 'not-mate' });
      later(MISS_MS, () => {
        show(before);
        setPhase('second');
      });
      return;
    }

    setPhase('wait');
    setNote(null);
    later(REPLY_MS, () => {
      const answer = answerFirstMove(chess.fen());
      if (answer.kind !== 'stalemate') {
        playMoveSound(soundOf(answer.reply.san));
        setBoard({ fen: answer.reply.after, lastMove: [answer.reply.from as Key, answer.reply.to as Key] });
      }
      if (answer.kind === 'right') {
        countPlayed();
        setNote({ kind: 'right', reply: answer.reply.san });
        setPhase('second');
        return;
      }
      countPlayed();
      setNote(answer.kind === 'stalemate' ? { kind: 'stalemate', first: move.san } : { kind: 'escape', first: move.san, reply: answer.reply.san });
      later(ESCAPE_MS, () => {
        show({ fen: start });
        setPhase('first');
      });
    });
  };

  const chess = useMemo(() => new Chess(board.fen), [board.fen]);
  const turn = chess.turn() === 'w' ? 'white' : 'black';
  const playable = !locked && (phase === 'first' || phase === 'second');
  const dests = useMemo(() => (playable ? getLegalDests(chess) : new Map<Key, Key[]>()), [chess, playable]);
  const keyMove = useMemo(() => {
    const move = new Chess(start).move(position.key);
    return [move.from as Key, move.to as Key] as [Key, Key];
  }, [start, position]);
  const lines = useMemo(() => (solutionOpen || phase === 'solved' ? solutionLines(position) : []), [solutionOpen, phase, position]);
  const marked = useMemo<Key | null>(() => {
    if (solutionOpen) return null;
    if (phase === 'first' && hints.first) return keyMove[0];
    if (phase === 'second' && hints.second) return (chess.moves({ verbose: true }).find((move) => move.san.endsWith('#'))?.from as Key) ?? null;
    return null;
  }, [solutionOpen, phase, hints, keyMove, chess]);

  const onUserMove = (from: Key, to: Key) => {
    if (!playable) return setSyncToken((t) => t + 1);
    if (isPromotionMove(chess, from as Square, to as Square)) return setPending({ from, to, color: 'white' });
    play(from, to);
  };

  const showSolution = () => {
    window.clearTimeout(timer.current);
    show({ fen: start });
    setPhase('first');
    setNote(null);
    setSolutionOpen(true);
    countToday();
    remember('shown');
  };

  const done = phase === 'solved';
  /** The next one to play, and whether it is closed: the last one of the trial, or of the day, has been played, and the way on is an account, or Premium. */
  const upNext = nextIndex(index, SETUPS, progress);
  const lastOne = isShut(upNext);
  // A solved puzzle goes on to the next one by itself, after a moment to see the mate. Any button stops it: "Show solution" to
  // read the lines, a number or an arrow to go elsewhere.
  // After the last one of the day a free account goes on too: to the next mate, which waits behind a lock.
  const goesOn = done && fresh && (!lastOne || tier === 'free');
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    if (!goesOn) return;
    const wait = window.setTimeout(() => openRef.current(upNext), NEXT_MS);
    return () => window.clearTimeout(wait);
  }, [goesOn, upNext]);
  const finished = (done && !goesOn) || solutionOpen;
  // On a big screen the way on from a locked puzzle stands in the panel, in the place of the text and the buttons of an open one, so
  // the panel keeps its height. On a phone the panel is under the board, out of sight: there it is a box, under the board after a
  // puzzle and on the board itself when the puzzle is locked.
  const wide = useMediaQuery('(min-width: 1024px)');
  // A guest is only asked for a free account; what each plan opens is on the Pricing page.
  const guestText = `To keep solving, create a free account: ${A_DAY} new puzzles every day, and your progress is saved on every device.`;
  const lockedText: ReactNode = guest ? (
    guestText
  ) : (
    <>
      <span className="block text-[17px] font-bold text-white leading-snug">
        <span>{`${A_DAY} new puzzles in`}</span> <NextPuzzleClock className="whitespace-nowrap text-[#39ff88]" testId="mate2-clock" />
      </span>
      <span className="block mt-0.5 text-[13px] font-medium text-white/80 leading-snug">{`You have played your ${A_DAY} free puzzles for today. Premium opens all ${MATE_POSITIONS.length} now.`}</span>
    </>
  );
  // For a free account the way on is to come back: first the reminder, then Premium. In one row they are as high as the row of buttons
  // they take the place of.
  const lockedButtons = guest ? (
    <GuestButtons path="/mate-in-2" />
  ) : (
    <div data-testid="mate2-way-on">
      <PremiumTrialButton from="mate2" beside={<RemindByEmail half />} className="min-w-0 !min-h-[42px] !gap-1.5 !px-2 !py-1 !text-sm !leading-[1.15]" />
    </div>
  );
  const lockedBox = guest ? (
    <GuestTrialEnd path="/mate-in-2" text={guestText} />
  ) : (
    <div className="flex flex-col gap-2 rounded-xl border border-[#39ff88]/40 bg-[#39ff88]/10 p-3" data-testid="mate2-way-on">
      <p>{lockedText}</p>
      <RemindByEmail />
      <PremiumTrialButton from="mate2" className="!leading-tight max-[374px]:!text-sm max-[374px]:!px-2" />
    </div>
  );
  // A free account sees the whole position of the next mate, so that it is something to want; the way on stands beside it. A guest
  // on a phone has the offer of an account over the board.
  const lockedNext = locked && !guest;
  // Which of the day's free puzzles is open: always right under the buttons, while a puzzle is open, when it is solved and after its
  // solution. One that does not count says so: the number stood still and looked broken. Premium is offered only when all of them are played.
  const todayLine = tier === 'free' && !locked && !(finished && lastOne) && (
    <p className="mt-2 text-center text-[13px] font-semibold text-white/65" data-testid="mate2-today">
      {/* A key for each: a translated text is made anew. */}
      <span key={free > 0 ? 'free' : 'extra'}>
        {free > 0 ? `Free puzzle ${free} of ${A_DAY} today` : position.short ? 'Open to everybody: it does not count.' : 'You have played this one before: it does not count.'}
      </span>
    </p>
  );
  // The buttons of an open puzzle: in the panel on a big screen, right under the board on a phone.
  const actions = !finished && !locked && (
    <>
      <div className="flex gap-2" data-testid="mate2-actions">
        <button type="button" onClick={() => open(index - 1)} aria-label="Previous" title="Previous" className={`${SECONDARY_BUTTON_CLASS} !w-11 shrink-0 !px-0 flex items-center justify-center`} data-testid="mate2-prev">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setHints({ ...hints, [phase]: true })}
          disabled={!playable || marked !== null}
          title="Shows which piece to move"
          data-testid="mate2-hint"
          className={`${SECONDARY_BUTTON_CLASS} !w-auto shrink-0 !px-3 flex items-center justify-center gap-1.5 !text-amber-200`}
        >
          <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" /> Hint
        </button>
        <button type="button" onClick={showSolution} data-testid="mate2-show" className={`${SECONDARY_BUTTON_CLASS} !w-auto min-w-0 flex-1 !px-2 sm:!px-2.5 flex items-center justify-center gap-1.5 leading-tight`}>
          {/* Not on a phone: without the icon the words fit on one line in every language but one. */}
          <Eye className="w-4 h-4 shrink-0 max-sm:hidden" aria-hidden="true" /> Show solution
        </button>
        <button type="button" onClick={() => open(index + 1)} aria-label="Next" title="Next" className={`${SECONDARY_BUTTON_CLASS} !w-11 shrink-0 !px-0 flex items-center justify-center`} data-testid="mate2-skip">
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      {todayLine}
    </>
  );
  const next = lastOne ? (
    wide ? (
      <>
        <p className="text-sm font-semibold leading-snug text-white" data-testid="mate2-day-done">{lockedText}</p>
        {lockedButtons}
      </>
    ) : (
      lockedBox
    )
  ) : (
    <>
      <button type="button" onClick={() => open(upNext)} data-testid="mate2-next" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`}>
        Next puzzle <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
      {todayLine}
    </>
  );
  // On a big screen under the numbers, so these stay as high as they can be.
  const follow = finished && (
    <div className="grid grid-cols-2 gap-2">
      <FollowInstagram />
      <SubscribeYouTube />
    </div>
  );
  // What stands under the board when a puzzle is over may end below the edge of a phone: bring all of it into view.
  const underBoard = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = underBoard.current;
    if (!box || (!finished && !lockedNext)) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const show = () => box.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    show();
    // The price under the button of the free days comes a moment later: then the box is higher.
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(show);
    watch.observe(box);
    const stop = window.setTimeout(() => watch.disconnect(), 2500);
    return () => {
      window.clearTimeout(stop);
      watch.disconnect();
    };
  }, [finished, lastOne, lockedNext, index]);
  const solvedCount = SETUPS.filter((setup) => progress[setup] === 'solved').length;

  // The numbers come 40 at a time, a page each, so the list never scrolls. The page with the open puzzle is shown until
  // the arrows turn to another one.
  const [group, setGroup] = useState(Math.floor(index / GROUP));
  useEffect(() => setGroup(Math.floor(index / GROUP)), [index]);

  const counter = (
    <span className="text-sm font-semibold text-white/60 tabular-nums whitespace-nowrap" data-testid="mate2-counter">{`Puzzle ${index + 1} / ${MATE_POSITIONS.length}`}</span>
  );

  return (
    <TrainerLayout
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      board={
        <>
          <div className="lg:hidden flex items-center justify-between gap-2.5 min-h-[34px] -mb-1">
            {counter}
            <StateChip phase={phase} note={note} marked={marked !== null} />
          </div>
          <ChessboardPanel
            fen={board.fen}
            orientation="white"
            turnColor={turn}
            dests={dests}
            lastMove={board.lastMove}
            check={chess.inCheck() ? turn : false}
            hintArrow={solutionOpen && phase === 'first' ? keyMove : null}
            hintSquare={marked}
            viewOnly={!playable}
            syncToken={syncToken}
            boardTheme={appearance.boardTheme}
            pieceSet={appearance.pieceSet}
            onUserMove={onUserMove}
            pendingPromotion={pending}
            onSelectPromotion={(piece) => pending && play(pending.from, pending.to, piece)}
            onCancelPromotion={() => show(board)}
            overlay={
              lockedNext ? (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 pointer-events-none" data-testid="mate2-next-locked">
                  <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-[#101010]/95 px-4 py-2 text-[15px] font-bold text-white shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
                    <Lock className="w-4 h-4 shrink-0 text-amber-300" aria-hidden="true" /> <span>Your next mate in 2</span>
                  </span>
                </div>
              ) : locked && !wide ? (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-2.5" data-testid="mate2-wall">
                  <div className="w-full max-w-[340px] rounded-xl bg-[#101010] shadow-[0_12px_32px_rgba(0,0,0,0.6)]">{lockedBox}</div>
                </div>
              ) : undefined
            }
          />
        </>
      }
      controlsFirst
      belowBoard={wide ? undefined : finished || lockedNext ? <div ref={underBoard} className="scroll-mb-3">{lockedNext ? lockedBox : next}</div> : actions}
      footer={<PageFaq path="/mate-in-2" collapsible />}
      panel={
        <section aria-label="Mate in 2" data-testid="mate2" className={SETUP_CARD_CLASS}>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-white tracking-tight">Mate in 2</h2>
              <span className="hidden lg:inline">{counter}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="hidden lg:inline-flex">
                <StateChip phase={phase} note={note} marked={marked !== null} />
              </span>
              {position.views && (
                <span className="text-[13px] font-semibold text-white/60" data-testid="mate2-views">{`${position.views}K views on Instagram`}</span>
              )}
            </div>
            {!finished && !done && !note && (wide || !locked) && (
              // The text of an open puzzle and that of a locked one lie in the same cell and one is hidden: whichever is longer in a
              // language, the panel is as high for both, and the numbers under it stay where they are.
              <div className="grid text-sm leading-snug">
                <div className={`[grid-area:1/1] flex flex-col gap-0.5 ${locked ? 'invisible' : ''}`}>
                  <p className="font-medium text-white/75" data-testid="mate2-slow">
                    <strong className="font-bold text-amber-300">{hinted ? `With the hint: ${MATE2_HINT_XP} XP.` : `Hard, worth ${MATE2_XP} XP.`}</strong> <span>Take your time: there is no clock. Look at every reply of Black before you move.</span>
                  </p>
                </div>
                {wide && tier !== 'premium' && (
                  <p className={`[grid-area:1/1] font-semibold text-white ${locked ? '' : 'invisible'}`} data-testid="mate2-locked">
                    {lockedText}
                  </p>
                )}
              </div>
            )}
          </div>

          {!done && note && (
            <p role="status" data-testid="mate2-note" className={`text-sm font-semibold leading-relaxed ${note.kind === 'right' ? 'text-[#39ff88]' : 'text-[#ff9a9a]'}`}>
              {note.kind === 'escape' && <span>{`After ${note.first} Black plays ${note.reply} and there is no mate.`}</span>}
              {note.kind === 'stalemate' && <span>{`After ${note.first} Black has no move: a draw by stalemate.`}</span>}
              {note.kind === 'right' && <span>{`That is the move! Black played ${note.reply}. Now give mate.`}</span>}
              {note.kind === 'not-mate' && <span>The first move was right, but this is not mate yet.</span>}
            </p>
          )}

          {done && (
            <p className="flex items-center gap-2 text-lg font-bold text-[#39ff88]" role="status" data-testid="mate2-solved">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" /> Checkmate! Well done.
            </p>
          )}

          {finished && (
            <div className="rounded-xl border border-white/10 bg-[#0d0d0d] px-3.5 py-3 lg:py-2 text-sm font-medium text-white/80" data-testid="mate2-solution">
              <p className="font-bold text-white">
                <span>Solution</span>: <span translate="no">1. {position.key}</span>
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] tabular-nums" translate="no">
                {lines.map((line) => (
                  <li key={line.mate}>
                    <span className="text-white/60">1... {line.replies.join(' / ')}</span> <strong className="text-white">2. {line.mate}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {wide && <div>{finished ? (lastOne ? <div className="flex flex-col gap-2">{next}</div> : next) : locked ? lockedButtons : actions}</div>}
          {!wide && follow}

          {/* The numbers stay when a puzzle is over, so any of them can be picked. */}
          <div className="flex flex-col gap-2 border-t border-white/10 pt-4 lg:pt-3">
            <p className="flex items-center justify-between gap-3 text-sm font-bold text-white">
              <span className="flex items-center gap-2">
                <Puzzle className="w-4 h-4 text-[#39ff88]" aria-hidden="true" /> All puzzles
              </span>
              <span className="font-semibold text-white/60 tabular-nums" data-testid="mate2-count">{`${solvedCount} of ${MATE_POSITIONS.length} solved`}</span>
            </p>
            {/* One page of 40 numbers at a time, with arrows to the page before and after. */}
            <div className="flex items-center justify-between gap-2" role="group" aria-label="Pages of puzzles" data-testid="mate2-groups">
              <button
                type="button"
                aria-label="Previous page"
                disabled={group === 0}
                onClick={() => setGroup(group - 1)}
                className="min-h-[34px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#0d0d0d] text-white/80 hover:border-white/40 cursor-pointer disabled:opacity-30 disabled:cursor-default disabled:hover:border-white/10 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="flex items-center gap-1 text-xs font-bold text-white/70 tabular-nums whitespace-nowrap" data-testid="mate2-page">
                {MATE_POSITIONS.slice(group * GROUP, (group + 1) * GROUP).some((_, at) => isShut(group * GROUP + at)) && <Lock className="w-3 h-3" aria-hidden="true" />}
                {`Page ${group + 1} of ${PAGES} · ${group * GROUP + 1}–${Math.min((group + 1) * GROUP, MATE_POSITIONS.length)}`}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={group === PAGES - 1}
                onClick={() => setGroup(group + 1)}
                className="min-h-[34px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#0d0d0d] text-white/80 hover:border-white/40 cursor-pointer disabled:opacity-30 disabled:cursor-default disabled:hover:border-white/10 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {/* Every number of the page is there, the locked ones dimmed, also while a locked puzzle is open. */}
            <div className="grid grid-cols-8 gap-1.5" data-testid="mate2-list">
              {MATE_POSITIONS.slice(group * GROUP, (group + 1) * GROUP).map((item, at) => {
                const i = group * GROUP + at;
                const result = progress[item.setup];
                const shut = isShut(i);
                return (
                  <button
                    key={item.setup}
                    type="button"
                    aria-current={i === index ? 'true' : undefined}
                    data-result={result}
                    data-locked={shut || undefined}
                    onClick={() => {
                      open(i);
                      // On a phone the numbers are under the board, and the chosen puzzle would be out of sight.
                      if (!wide) document.querySelector('.board-shell')?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
                    }}
                    className={`min-h-[34px] lg:min-h-[32px] rounded-lg border text-[13px] font-bold tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
                      i === index
                        ? 'bg-[#39ff88] border-[#39ff88] text-[#0a0a0a]'
                        : shut
                          ? // Locked: dimmed like the others also when it was solved, only the number keeps a little green.
                            `bg-[#0d0d0d] border-white/5 hover:border-white/30 ${result === 'solved' ? 'text-[#39ff88]/70' : 'text-white/55'}`
                          : result === 'solved'
                            ? 'bg-[#39ff88]/15 border-[#39ff88]/40 text-[#39ff88]'
                            : result === 'shown'
                              ? 'bg-white/[0.08] border-white/20 text-white/60'
                              : 'bg-[#0d0d0d] border-white/10 text-white/80 hover:border-white/40'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
          {wide && follow}
        </section>
      }
    />
  );
}
