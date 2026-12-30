import { PhoneMemorize, PhoneTask, SideDisc } from '../../components/PhoneBar';
import { useCallback, useEffect, useRef, useState } from 'react';
import GuestTrialEnd from '../../components/GuestTrialEnd';
import PremiumOffer from '../../components/PremiumOffer';
import { RunEnd, RunHead } from '../../components/RunPanels';
import { awardAnswer } from '../../utils/xp';
import { errorText } from '../../utils/errorText';
import type { Key } from 'chessground/types';
import {
  CARD_CLASS,
  SEGMENT_FRAME_CLASS,
  SETUP_CARD_CLASS,
  SETUP_TEXT_CLASS,
  SettingRow,
  START_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  StatTile,
  segmentClass,
} from '../../components/panelUi';
import TrainerLayout from '../../components/TrainerLayout';
import PageFaq from '../../components/PageFaq';
import { UnlockLinks, LOCKED_CLASS, LockMark, UnlockNotice, useLocks } from '../../components/locks';
import { authHeaders, useAuth } from '../../auth';
import { canOpenBlindfold, clampBlindfold, tierFor, unlockHint } from '../../utils/access';
import { GUEST_BLINDFOLD_ROUND, markTrialUsed, trialUsed } from '../../utils/guestTrial';
import { useAppearance } from '../../hooks/useAppearance';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import {
  BLINDFOLD_LEVELS,
  EMPTY_FEN,
  LIST_MINUTES_OPTIONS,
  MATE_IN_OPTIONS,
  MEMORIZE_OPTIONS,
  ROUND_SIZE,
  SHOW_AS_OPTIONS,
  opponentMoveSan,
  pieceList,
  checkStep,
  fetchBlindfoldRound,
  levelDescription,
  loadBlindfoldBest,
  loadBlindfoldSettings,
  memorizeMs,
  saveBlindfoldBest,
  saveBlindfoldSettings,
  solutionLine,
  stepView,
  type BlindfoldItem,
  type BlindfoldSettings,
  type ShowAs,
} from '../../utils/blindfold';

const SHOW_AS_LABEL: Record<ShowAs, string> = { board: 'Board', list: 'Piece list' };
const SHOW_AS_HINT: Record<ShowAs, string> = {
  board: 'See the position, then the pieces vanish',
  list: 'Only a list of the pieces, no board',
};

/** The pieces of a position as two lines of text (for "Piece list"). */
function PieceListView({ fen }: { fen: string }) {
  const list = pieceList(fen);
  return (
    <div className="rounded-xl border border-white/10 bg-[#0d0d0d] px-3.5 py-3 flex flex-col gap-1.5 font-mono text-[15px] leading-relaxed" data-testid="piece-list">
      <p>
        <span className="font-sans font-bold text-white/70 mr-2">White</span>
        <span className="text-white">{list.white}</span>
      </p>
      <p>
        <span className="font-sans font-bold text-white/70 mr-2">Black</span>
        <span className="text-white">{list.black}</span>
      </p>
    </div>
  );
}
import { recordActivity } from '../../utils/activity';
import { formatDuration } from '../../utils/chessHelpers';
import { playMoveSound } from '../../utils/sound';
import { focusNext, GuestStart, OrientationNote, ViewBoard, type BlindfoldModeProps } from './shared';
import { setPageTitle } from '../../utils/pageTitle';
import TapBoard from '../../components/TapBoard';
import SpeakToggle from '../../components/SpeakToggle';
import { speakMove } from '../../utils/speech';
import { currentLang } from '../../i18n';

type Phase = 'setup' | 'loading' | 'memorize' | 'answer' | 'feedback' | 'finished';

interface Feedback {
  kind: 'correct' | 'wrong' | 'gaveup';
  typedSan?: string;
  /** Solved only after looking again: no point for it. */
  looked?: boolean;
}

interface RoundResult {
  correct: number;
  total: number;
  best: number;
  isNewBest: boolean;
}

const TICK_MS = 100;
/** What a player does once the pieces are gone. */
const ANSWER_HOW = 'Tap the two squares on the board, or type the move.';
/** How long "Look again" shows the position. */
const PEEK_MS = 2000;

/** Focusing the answer box opens the keyboard over the board on a phone, where moves can be tapped instead. */
const hasKeyboard = () => window.matchMedia('(pointer: fine)').matches;

export default function Mate({ username }: BlindfoldModeProps) {
  const { tier } = useAuth();
  const locks = useLocks(tier);
  const [settings, setSettings] = useState<BlindfoldSettings>(() => ({
    ...loadBlindfoldSettings(),
    ...clampBlindfold(tier, loadBlindfoldSettings()),
    // A guest has no settings to change it with: the trial round shows the board.
    ...(tier === 'guest' ? { show: 'board' as const } : {}),
  }));
  const [appearance, setAppearance] = useAppearance();
  /** The panel is beside the board (TrainerLayout), and not under it as on a phone. */
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  const [items, setItems] = useState<BlindfoldItem[]>([]);
  const [index, setIndex] = useState(0);
  // Longer mates: which of the player's moves is asked now (0 is the first), and the moves played so far.
  const [step, setStep] = useState(0);
  const [played, setPlayed] = useState<string[]>([]);
  const [correct, setCorrect] = useState(0);
  const [msLeft, setMsLeft] = useState(0);
  const [text, setText] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  // "Look again": once a puzzle, the position shows for two seconds.
  const [peeking, setPeeking] = useState(false);
  const [looked, setLooked] = useState(false);
  const peekTimerRef = useRef(0);
  const lookedSolvedRef = useRef(0);
  const [syncToken, setSyncToken] = useState(0);

  const phaseRef = useRef<Phase>('setup');
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const runIdRef = useRef(0);
  const itemsRef = useRef<BlindfoldItem[]>([]);
  const correctRef = useRef(0);
  const endAtRef = useRef(0);
  const roundStartedAtRef = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);

  const go = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
    setSyncToken((t) => t + 1);
  };

  useEffect(() => {
    setPageTitle('Blindfold Chess Tactics: Find the Mate | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'Blindfold chess tactics: memorize the position, the pieces vanish, then find the mate in 1, 2 or 3 in your head. Try a free round without an account.',
      );
  }, []);

  // Settings saved earlier (or left open by signing out) may not be allowed now.
  useEffect(() => {
    const allowed = clampBlindfold(tier, settings);
    if (
      allowed.level !== settings.level ||
      allowed.memorize !== settings.memorize ||
      allowed.listMinutes !== settings.listMinutes ||
      allowed.mateIn !== settings.mateIn
    ) {
      setSettings({ ...settings, ...allowed });
    }
  }, [tier, settings]);

  useEffect(() => {
    saveBlindfoldSettings(settings);
  }, [settings]);

  const hidePieces = useCallback(() => {
    if (phaseRef.current !== 'memorize') return;
    setText('');
    setHint(null);
    go('answer');
  }, []);

  const beginMemorize = useCallback((nextIndex: number) => {
    setIndex(nextIndex);
    setStep(0);
    setPlayed([]);
    setText('');
    setHint(null);
    setFeedback(null);
    window.clearTimeout(peekTimerRef.current);
    setPeeking(false);
    setLooked(false);
    // The opponent's move, said aloud when reading aloud is on.
    const item = itemsRef.current[nextIndex];
    if (item) speakMove(opponentMoveSan(item.puzzle), currentLang);
    const ms = memorizeMs(settingsRef.current);
    endAtRef.current = performance.now() + ms;
    setMsLeft(ms);
    go('memorize');
  }, []);

  // Countdown while the position is visible.
  useEffect(() => {
    if (phase !== 'memorize') return;
    const id = window.setInterval(() => {
      const left = endAtRef.current - performance.now();
      if (left <= 0) hidePieces();
      else setMsLeft(left);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [phase, hidePieces]);

  // The answer box is ready as soon as the pieces disappear.
  useEffect(() => {
    if (phase === 'answer' && hasKeyboard()) inputRef.current?.focus();
  }, [phase]);

  // A guest plays one short trial round; after it, a free account opens Blindfold.
  const isGuest = tier === 'guest';
  const [trialDone, setTrialDone] = useState(() => trialUsed('blindfold'));
  const closed = !canOpenBlindfold(tier) || (isGuest && trialDone);
  const isGuestRef = useRef(isGuest);
  isGuestRef.current = isGuest;

  const startRound = useCallback(async () => {
    if (phaseRef.current === 'loading' || closed) return;
    runIdRef.current += 1;
    const runId = runIdRef.current;
    setError(null);
    setResult(null);
    setCorrect(0);
    correctRef.current = 0;
    lookedSolvedRef.current = 0;
    go('loading');
    try {
      const round = await fetchBlindfoldRound(
        settingsRef.current.level,
        isGuestRef.current ? GUEST_BLINDFOLD_ROUND : ROUND_SIZE,
        fetch,
        authHeaders(),
        settingsRef.current.mateIn,
      );
      if (runId !== runIdRef.current) return;
      itemsRef.current = round;
      roundStartedAtRef.current = Date.now();
      setItems(round);
      beginMemorize(0);
    } catch (err) {
      if (runId !== runIdRef.current) return;
      setError(errorText(err, 'Could not load puzzles. Check your connection.'));
      go('setup');
    }
  }, [beginMemorize, closed]);

  // /blindfold/tactics?start=1 ("Try blindfold" on Home) starts a guest's trial round at once. Someone with an account has
  // settings of their own, so they get the setup.
  // Until the first position is there, the page does not show the setup: it would only flash by.
  const [autoStarting, setAutoStarting] = useState(
    () => tier === 'guest' && !trialUsed('blindfold') && new URLSearchParams(window.location.search).get('start') === '1',
  );
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current) return;
    autoStarted.current = true;
    if (new URLSearchParams(window.location.search).get('start') !== '1') return;
    window.history.replaceState(null, '', window.location.pathname);
    if (isGuest) void startRound().finally(() => setAutoStarting(false));
  }, [isGuest, startRound]);

  const finishRound = useCallback(() => {
    const total = itemsRef.current.length;
    // A guest's trial round is shorter than a real one, so it sets no record.
    const guest = isGuestRef.current;
    const { best, isNewBest } = guest
      ? { best: 0, isNewBest: false }
      : saveBlindfoldBest(settingsRef.current.level, correctRef.current, settingsRef.current.mateIn);
    if (guest) {
      markTrialUsed('blindfold');
      setTrialDone(true);
    }
    recordActivity({
      mode: 'blindfold',
      ms: Date.now() - roundStartedAtRef.current,
      correct: correctRef.current + lookedSolvedRef.current,
      wrong: Math.max(0, total - correctRef.current - lookedSolvedRef.current),
      puzzles: correctRef.current + lookedSolvedRef.current,
    });
    setResult({ correct: correctRef.current, total, best, isNewBest });
    go('finished');
    playMoveSound('success');
  }, []);

  const current = items[index];

  const settle = (kind: Feedback['kind'], typedSan?: string) => {
    window.clearTimeout(peekTimerRef.current);
    setPeeking(false);
    if (kind === 'correct') {
      if (looked) {
        lookedSolvedRef.current += 1;
      } else {
        correctRef.current += 1;
        setCorrect(correctRef.current);
        awardAnswer('blindfold');
      }
      playMoveSound('success');
    } else {
      playMoveSound('error');
    }
    setFeedback({ kind, typedSan, looked });
    go('feedback');
  };

  const submit = (value: string = text) => {
    if (phaseRef.current !== 'answer' || !current) return;
    const view = stepView(current.position, step);
    const answer = checkStep(view.fen, value, view.expectedUci);
    if (answer.kind === 'empty') return;
    if (answer.kind === 'illegal') {
      setHint('That is not a legal move here. Check the notation (for example Qh7# or Rxe8) and try again.');
      return;
    }
    setHint(null);
    if (answer.kind === 'mate') {
      settle('correct', answer.san);
    } else if (answer.kind === 'wrong') {
      settle('wrong', answer.san);
    } else {
      // The right move, but the game goes on: the opponent answers (shown as text) and the next move is asked.
      const reply = current.position.solution[step * 2 + 1];
      speakMove(reply.san, currentLang);
      setPlayed((list) => [...list, answer.san, reply.san]);
      setStep(step + 1);
      setText('');
      playMoveSound('move');
    }
  };

  const lookAgain = () => {
    if (phaseRef.current !== 'answer' || looked) return;
    setLooked(true);
    setPeeking(true);
    peekTimerRef.current = window.setTimeout(() => setPeeking(false), PEEK_MS);
  };

  useEffect(() => () => window.clearTimeout(peekTimerRef.current), []);

  const giveUp = () => {
    if (phaseRef.current !== 'answer') return;
    settle('gaveup');
  };

  const next = () => {
    if (phaseRef.current !== 'feedback') return;
    if (index + 1 >= items.length) finishRound();
    else beginMemorize(index + 1);
  };

  const backToSetup = useCallback(() => {
    runIdRef.current += 1;
    setItems([]);
    itemsRef.current = [];
    setResult(null);
    setError(null);
    setFeedback(null);
    setStep(0);
    setPlayed([]);
    go('setup');
  }, []);

  const best = loadBlindfoldBest(settings.level, settings.mateIn);
  const longMate = settings.mateIn > 1;
  const sideName = current ? (current.position.playerColor === 'white' ? 'White' : 'Black') : '';
  // A guest may come here straight from Home: the first position says what is about to happen.
  const memorizeText = isGuest && index === 0 ? 'Memorize it: the pieces will vanish' : 'Memorize the position';
  const task = current ? `Find the mate in ${current.position.mateIn} for ${sideName}` : '';
  const settingUp = (phase === 'setup' || phase === 'loading') && !autoStarting;
  const running = phase === 'memorize' || phase === 'answer' || phase === 'feedback';

  // Before a round the board is empty, as in Coordinate Training: in blindfold chess you do not see the pieces.
  let boardFen = EMPTY_FEN;
  let orientation: 'white' | 'black' = 'white';
  let lastMove: [Key, Key] | undefined;
  let arrow: [Key, Key] | null = null;
  const show: ShowAs = settings.show ?? 'board';
  const clock = show === 'list' ? formatDuration(Math.ceil(msLeft / 1000) * 1000) : Math.ceil(msLeft / 1000);
  // The times to choose from: seconds with the board, minutes with the list of the pieces.
  const times =
    show === 'list'
      ? LIST_MINUTES_OPTIONS.map((minutes) => ({
          id: `list-minutes-${minutes}`,
          label: `${minutes} min`,
          name: minutes === 1 ? '1 minute to memorize' : `${minutes} minutes to memorize`,
          needs: tierFor((a) => a.blindfold.listMinutes, minutes),
          chosen: settings.listMinutes === minutes,
          apply: () => setSettings({ ...settings, listMinutes: minutes }),
        }))
      : MEMORIZE_OPTIONS.map((seconds) => ({
          id: `memorize-${seconds}`,
          label: `${seconds} s`,
          name: `${seconds} seconds to memorize`,
          needs: tierFor((a) => a.blindfold.memorize, seconds),
          chosen: settings.memorize === seconds,
          apply: () => setSettings({ ...settings, memorize: seconds }),
        }));
  if (current && running) {
    orientation = current.position.playerColor;
    if ((phase === 'answer' && !(peeking && show === 'board')) || (phase === 'memorize' && show === 'list')) {
      boardFen = EMPTY_FEN;
    } else {
      // While memorizing (step 0) and at the end: the position the player faced, with the wanted move.
      const view = stepView(current.position, step);
      boardFen = view.fen;
      lastMove = view.lastMove;
      if (phase === 'feedback') {
        arrow = [view.expectedUci.slice(0, 2) as Key, view.expectedUci.slice(2, 4) as Key];
      }
    }
  }

  // The answer: in the panel on a big screen. On a phone the panel is off the screen, under the empty board, and with it went the box and
  // the word of what to do: there the box stands right under the board, and the bar over the board says what to do (PhoneTask).
  const answerField = (
    <input
      id="blindfold-answer"
      ref={inputRef}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        setHint(null);
      }}
      type="text"
      inputMode="text"
      autoCapitalize="off"
      autoCorrect="off"
      autoComplete="off"
      spellCheck={false}
      placeholder={current && longMate && step < current.position.mateIn - 1 ? 'Your move, e.g. Qh7+' : 'Your move, e.g. Qh7#'}
      className="w-full min-w-0 px-4 py-3 rounded-xl bg-[#0d0d0d] border border-white/20 focus:border-[#39ff88] outline-none text-white text-lg font-semibold tracking-tight placeholder:text-white/40 placeholder:text-base placeholder:font-medium min-h-[48px]"
    />
  );
  const answerNote = hint && (
    <p role="alert" className="text-sm font-medium text-[#ffd2cc]" data-testid="hint">
      {hint}
    </p>
  );
  const answerBox = phase === 'answer' && current && (
    <form
      className="flex flex-col gap-3"
      data-testid="answer-box"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {/* On a phone the bar says it, unless there is more than one move to find: then this line says which one is asked now. */}
      <p className={wide || longMate ? 'text-sm font-semibold text-white/80' : 'sr-only'} data-testid="status">
        {longMate
          ? `${sideName} to move. Move ${step + 1} of ${current.position.mateIn}: type your move.`
          : `${sideName} to move. Type the checkmate.`}
      </p>
      {played.length > 0 && (
        <p className="text-sm font-medium text-white/75" data-testid="played">
          Moves so far: <span className="font-bold text-white">{played.join(' ')}</span>. The opponent
          replied <span className="font-bold text-white">{played[played.length - 1]}</span>.
        </p>
      )}
      {peeking && show === 'list' && <PieceListView fen={stepView(current.position, step).fen} />}
      <p className={wide ? 'text-xs font-semibold text-white/65' : 'sr-only'}>{ANSWER_HOW}</p>
      <label className="sr-only" htmlFor="blindfold-answer">
        Your move
      </label>
      {wide ? (
        <>
          {answerField}
          {answerNote}
          <button type="submit" disabled={!text.trim()} className={`${PRIMARY_BUTTON_CLASS} btn-still`}>
            Check answer
          </button>
        </>
      ) : (
        <>
          {/* Over the box: under it is the keyboard. */}
          {answerNote}
          <div className="flex gap-2">
            {answerField}
            <button type="submit" disabled={!text.trim()} className={`${PRIMARY_BUTTON_CLASS} btn-still !w-auto shrink-0`}>
              OK
            </button>
          </div>
        </>
      )}
      <div className="flex gap-2.5">
        <button type="button" onClick={lookAgain} disabled={looked} data-testid="look-again" className={`${SECONDARY_BUTTON_CLASS} !px-2 !text-[13px] leading-tight disabled:opacity-50`}>
          {looked ? 'No point for this puzzle' : 'Look for 2 seconds (no point)'}
        </button>
        <button type="button" onClick={giveUp} className={`${SECONDARY_BUTTON_CLASS} !px-2 !text-[13px] leading-tight`}>
          Give up and show the answer
        </button>
      </div>
    </form>
  );
  const feedbackBox = phase === 'feedback' && feedback && (
    <div className="flex flex-col gap-3">
      <p
        className={`text-lg font-bold ${feedback.kind === 'correct' ? 'text-[#39ff88]' : 'text-[#ff7a7a]'}`}
        data-testid="status"
      >
        {feedback.kind === 'correct'
          ? `Correct! ${feedback.typedSan}`
          : feedback.kind === 'wrong'
            ? longMate
              ? `Not the right move (${feedback.typedSan}).`
              : `Not mate (${feedback.typedSan}).`
            : 'The answer was:'}
      </p>
      {feedback.kind === 'correct' && feedback.looked && (
        <p className="text-sm font-medium text-white/75">No point: you looked again.</p>
      )}
      {feedback.kind !== 'correct' && (
        <p className="text-sm font-semibold text-white/85">
          {longMate ? 'The solution was ' : 'The mate was '}
          <span className="font-bold text-white" data-testid="mate-move">
            {longMate ? solutionLine(current.position) : current.position.mateSan}
          </span>
        </p>
      )}
      {longMate && feedback.kind === 'wrong' && (
        <p className="text-xs font-medium text-white/60">
          Another winning line may exist, but this trainer follows the puzzle’s own solution (any
          checkmate is always accepted).
        </p>
      )}
      <button type="button" onClick={next} ref={focusNext} data-way-on className={`${PRIMARY_BUTTON_CLASS} btn-still`}>
        {index + 1 >= items.length ? 'See result' : 'Next puzzle'}
      </button>
    </div>
  );

  return (
    <TrainerLayout
      setupFirst={phase === 'setup' && !autoStarting}
      playing={phase === 'feedback' ? 0 : phase === 'memorize' || phase === 'answer'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={settingUp ? <PageFaq path="/blindfold/tactics" collapsible /> : undefined}
      phoneBar={
        phase === 'memorize' && current ? (
          <PhoneMemorize seconds={clock} onReady={hidePieces} task={task} side={current.position.playerColor} text={memorizeText}>
            {/* On a phone the panel is under the empty board: the list has to be here to be seen. */}
            {show === 'list' && <PieceListView fen={current.position.fen} />}
          </PhoneMemorize>
        ) : (phase === 'answer' || phase === 'feedback') && current ? (
          <PhoneTask side={current.position.playerColor} text={task} right={`${index + 1}/${items.length}`} note={phase === 'answer' ? ANSWER_HOW : undefined} tall />
        ) : autoStarting && !running ? (
          <PhoneTask text="Loading puzzles…" tall />
        ) : undefined
      }
      board={
        <ViewBoard
          fen={boardFen}
          orientation={orientation}
          lastMove={lastMove}
          arrow={arrow}
          syncToken={syncToken}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
          overlay={
            phase === 'answer' && current ? (
              <TapBoard fen={stepView(current.position, step).fen} orientation={orientation} onMove={submit} />
            ) : undefined
          }
        />
      }
      belowBoard={(!wide && (answerBox || feedbackBox)) || undefined}
      panel={
        <>
          {autoStarting && !running && (
            <div className={CARD_CLASS} role="status" data-testid="auto-start">
              <p className="py-10 text-center text-sm font-semibold text-white/75">Loading puzzles…</p>
            </div>
          )}
          {settingUp && (
            <div className={SETUP_CARD_CLASS}>
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">{`Blindfold Tactics: mate in ${settings.mateIn}`}</h2>
                <p className={SETUP_TEXT_CLASS}>
                  {longMate ? (
                    <>
                      Memorize the position. Then the pieces vanish and you type your moves one at a time, for
                      example <span className="font-bold text-white">Qh7+</span>. After each right move the
                      reply is shown as text, and you keep the position in your head until the checkmate.
                    </>
                  ) : (
                    <>
                      Memorize the position. Then the pieces vanish and you type the checkmating move, for
                      example <span className="font-bold text-white">Qh7#</span>.
                    </>
                  )}
                </p>
              </div>

              {/* A guest has one trial round, so there is nothing to set up. */}
              {!isGuest && (
              <>
              <SettingRow label="Position">
                <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`}>
                  {SHOW_AS_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      data-testid={`show-${option}`}
                      aria-pressed={show === option}
                      title={SHOW_AS_HINT[option]}
                      disabled={phase === 'loading'}
                      onClick={() => {
                        // A note about a locked time belongs to the times that were there before.
                        locks.clear();
                        setSettings({ ...settings, show: option });
                      }}
                      // Longer words (more so in other languages) wrap instead of spilling out.
                      className={`${segmentClass(show === option, true, true)} !whitespace-normal !text-[13px] leading-tight text-center [hyphens:auto] [overflow-wrap:anywhere]`}
                    >
                      {SHOW_AS_LABEL[option]}
                    </button>
                  ))}
                </div>
              </SettingRow>
              <p className="-mt-2 text-xs font-semibold text-white/65">{SHOW_AS_HINT[show]}</p>

              <SpeakToggle />

              <SettingRow label="Mate in">
                <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`}>
                  {MATE_IN_OPTIONS.map((moves) => {
                    const needs = tierFor((a) => a.blindfold.mateIn, moves);
                    const locked = locks.isLocked(needs);
                    return (
                      <button
                        key={moves}
                        type="button"
                        data-testid={`mate-in-${moves}`}
                        aria-pressed={settings.mateIn === moves}
                        aria-disabled={locked || undefined}
                        title={locked ? unlockHint(tier, needs) : undefined}
                        disabled={phase === 'loading'}
                        onClick={locks.choose(`Mate in ${moves}`, needs, () => setSettings({ ...settings, mateIn: moves }))}
                        className={`${segmentClass(settings.mateIn === moves, true, true)} ${locked ? LOCKED_CLASS : ''}`}
                      >
                        {moves}
                        {locked && <LockMark small />}
                      </button>
                    );
                  })}
                </div>
              </SettingRow>

              <SettingRow label="Pieces">
                <div className={`grid grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.35fr)] ${SEGMENT_FRAME_CLASS}`}>
                  {BLINDFOLD_LEVELS.map((level) => {
                    const needs = tierFor((a) => a.blindfold.levels, level);
                    const locked = locks.isLocked(needs);
                    return (
                      <button
                        key={level}
                        type="button"
                        data-testid={`level-${level}`}
                        aria-pressed={settings.level === level}
                        aria-disabled={locked || undefined}
                        title={locked ? unlockHint(tier, needs) : undefined}
                        disabled={phase === 'loading'}
                        onClick={locks.choose(levelDescription(level), needs, () => setSettings({ ...settings, level }))}
                        className={`${segmentClass(settings.level === level, true, true)} ${locked ? LOCKED_CLASS : ''}`}
                        aria-label={levelDescription(level)}
                      >
                        {level === 32 ? 'Any' : <span className="whitespace-nowrap">{`≤ ${level}`}</span>}
                        {locked && <LockMark small />}
                      </button>
                    );
                  })}
                </div>
              </SettingRow>

              <SettingRow label="Memorize">
                <div className={`grid grid-cols-3 ${SEGMENT_FRAME_CLASS}`}>
                  {times.map((time) => {
                    const locked = locks.isLocked(time.needs);
                    return (
                      <button
                        key={time.id}
                        type="button"
                        data-testid={time.id}
                        aria-pressed={time.chosen}
                        aria-disabled={locked || undefined}
                        title={locked ? unlockHint(tier, time.needs) : undefined}
                        disabled={phase === 'loading'}
                        onClick={locks.choose(time.name, time.needs, time.apply)}
                        className={`${segmentClass(time.chosen, true, true)} ${locked ? LOCKED_CLASS : ''}`}
                      >
                        {time.label}
                        {locked && <LockMark small />}
                      </button>
                    );
                  })}
                </div>
              </SettingRow>
              </>
              )}

              <UnlockNotice notice={locks.notice} />
              {!closed && <UnlockLinks tier={tier} accountLink={isGuest} />}

              {error && (
                <div
                  role="alert"
                  className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5"
                >
                  {error}
                </div>
              )}

              {!(isGuest && trialDone) && (
              <p className="text-[13px] font-semibold text-white/75 tabular-nums leading-snug">
                {isGuest
                  ? `Try one round of ${GUEST_BLINDFOLD_ROUND} puzzles, no account needed.`
                  : best > 0
                    ? `Your best (${longMate ? `mate in ${settings.mateIn}, ` : ''}${levelDescription(settings.level)}): ${best}/${ROUND_SIZE}`
                    : `A round is ${ROUND_SIZE} puzzles. No record yet for this level.`}
              </p>
              )}

              {closed ? (
                isGuest && trialDone ? (
                  <GuestTrialEnd path="/blindfold/tactics" text="You played your free trial round. A free account keeps your results and opens more rounds." />
                ) : (
                  <GuestStart />
                )
              ) : (
                <button
                  type="button"
                  onClick={() => void startRound()}
                  disabled={phase === 'loading'}
                  className={START_BUTTON_CLASS}
                >
                  {phase === 'loading' ? 'Loading puzzles…' : 'Start'}
                </button>
              )}
            </div>
          )}

          {running && current && (
            <div className={CARD_CLASS}>
              <RunHead xpKey={`blindfold-${roundStartedAtRef.current}`} onEnd={backToSetup} endLabel="End round (not saved)" />
              {/* The task comes first and large: what to find has to be clear before the pieces vanish. */}
              {(phase === 'memorize' || phase === 'answer') && (
                <p className="flex items-center gap-3 rounded-xl border border-[#39ff88]/50 bg-[#39ff88]/10 px-4 py-3 text-xl font-bold leading-tight text-white" data-testid="task">
                  <SideDisc side={current.position.playerColor} />
                  <span>{task}</span>
                </p>
              )}
              <div className="grid grid-cols-3 gap-2.5">
                <StatTile label="Puzzle" value={`${index + 1}/${items.length}`} />
                <StatTile label="Correct" value={String(correct)} tone="good" />
                <StatTile label="Pieces" value={String(current.position.pieceCount)} />
              </div>
              <OrientationNote color={current.position.playerColor} />

              {phase === 'memorize' && (
                <div className="flex flex-col gap-4">
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-white">{memorizeText}</span>
                      <span className="text-2xl font-bold tabular-nums text-white" data-testid="memorize-clock">
                        {clock}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0d0d0d] overflow-hidden" aria-hidden="true">
                      <div
                        className="h-full bg-[#39ff88]"
                        style={{ width: `${Math.max(0, Math.min(100, (msLeft / memorizeMs(settings)) * 100))}%` }}
                      />
                    </div>
                  </div>
                  {show === 'list' && (
                    <>
                      <PieceListView fen={current.position.fen} />
                      <p className="text-sm font-medium text-white/75">
                        {`The opponent just played ${opponentMoveSan(current.puzzle)}.`}
                      </p>
                    </>
                  )}
                  <button type="button" onClick={hidePieces} className={SECONDARY_BUTTON_CLASS}>
                    {show === 'list' ? 'I’m ready, hide the list' : 'I’m ready, hide the pieces'}
                  </button>
                </div>
              )}

              {wide && (answerBox || feedbackBox)}
            </div>
          )}

          {phase === 'finished' && result && (
            <RunEnd
              title="Round complete"
              score={`${result.correct}/${result.total}`}
              scoreTestId="final-score"
              label={
                <>
                  {longMate ? `mates in ${settings.mateIn} found` : 'checkmates found'} ({levelDescription(settings.level)})
                </>
              }
              isNewBest={result.isNewBest}
              toBeat={isGuest ? undefined : { mine: result.correct, best: result.best }}
              xpKey={`blindfold-${roundStartedAtRef.current}`}
              path="/blindfold/tactics"
              guestCta="Create a free account"
              guestText="Create a free account to save your result and keep training: more rounds and up to 7 pieces."
              onAgain={isGuest ? undefined : () => void startRound()}
              back={isGuest ? undefined : { label: 'Change settings', onClick: backToSetup }}
              offer={<PremiumOffer from="blindfold" text="Premium goes on to mates in 2 and 3, full boards of 32 pieces and all 10 drills." />}
            >
              {!isGuest && !result.isNewBest && (
                <p className="text-sm font-semibold text-white/75 tabular-nums">
                  {`Your best (${longMate ? `mate in ${settings.mateIn}, ` : ''}${levelDescription(settings.level)}): ${result.best}/${ROUND_SIZE}`}
                </p>
              )}
            </RunEnd>
          )}
        </>
      }
    />
  );
}
