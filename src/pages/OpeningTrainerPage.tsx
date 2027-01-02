// /opening-trainer: the lines of the opening lessons, played on the board from the side of the opening and reviewed with spaced
// repetition (src/utils/openingTrainer.ts). It starts with all the openings as small boards, then come the lines of the chosen one
// (components/OpeningGallery.tsx), then the big board. What is open is in the address (?opening=italian-game&line=...), so the Back
// button of the browser leads one step back. The first line of every opening needs no account; a free account opens the rest.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Key } from 'chessground/types';
import { ArrowRight, BookOpen, Repeat } from '../components/icons';
import ChessboardPanel from '../components/ChessboardPanel';
import { BackButton, GalleryPage } from '../components/gallery';
import GuestTrialEnd from '../components/GuestTrialEnd';
import { useLocks } from '../components/locks';
import { Moves, OpeningGallery, OpeningLines } from '../components/OpeningGallery';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import TrainerLayout from '../components/TrainerLayout';
import { useAuth } from '../auth';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { OPENINGS } from '../theory/openings';
import { markTrainingStart, recordRunEnd, recordSolvedOther } from '../utils/activity';
import { addXp } from '../utils/xp';
import { ACCESS, type Tier } from '../utils/access';
import { getLegalDests } from '../utils/chessHelpers';
import {
  OPENING_LEARN_XP,
  OPENING_PROGRESS_EVENT,
  OPENING_REVIEW_XP,
  afterPlaying,
  lineOpen,
  lineState,
  lineText,
  loadOpeningProgress,
  positionAfter,
  reviewText,
  saveOpeningProgress,
  type OpeningLine,
  type OpeningProgress,
} from '../utils/openingTrainer';
import { onStep, stepBack, stepTo, swapStep } from '../utils/pageSteps';
import { setPageTitle } from '../utils/pageTitle';
import { TRAINING_TEXTS } from '../utils/pageText';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { openingPlace, openingQuery, TRAINER_LINES, trainerOpening, type OpeningPlace } from '../utils/trainerOpenings';

/** Pause before the other side's move is played. */
const REPLY_MS = 450;

type Mode = 'learn' | 'review' | 'practice';
const MODE_LABEL: Record<Mode, string> = { learn: 'Learn', review: 'Review', practice: 'Practice' };

interface Run {
  line: OpeningLine;
  mode: Mode;
  /** Goes up with every start, so the same line can be played again. */
  start: number;
  /** Moves played so far. */
  ply: number;
  mistakes: number;
  /** The right move is shown after a wrong one, until it is played. */
  showMove: boolean;
  /** The right move, after a wrong one. */
  missed: string | null;
  done: boolean;
  /** The day the line comes back (set when a learn or review run ends). */
  due?: string;
}

function newRun(line: OpeningLine, start: number): Run {
  const state = lineState(loadOpeningProgress(), line.id, new Date());
  const mode: Mode = state === 'new' ? 'learn' : state === 'due' ? 'review' : 'practice';
  return { line, mode, start, ply: 0, mistakes: 0, showMove: mode === 'learn', missed: null, done: false };
}

/** What the address says is open. */
const placeNow = () => openingPlace(window.location.search);
const soundOf = (san: string) => (san.includes('+') ? 'check' : san.includes('x') ? 'capture' : 'move');

export default function OpeningTrainerPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const all = ACCESS[tier].openingLines === 'all';
  const needs = (line: OpeningLine): Tier => (lineOpen(trainerOpening(line.slug)!.lines, line.id, false) ? 'guest' : 'free');
  const locks = useLocks(tier);
  const syncVersion = useSyncVersion();
  const [progress, setProgress] = useState<OpeningProgress>(() => loadOpeningProgress());
  const [place, setPlace] = useState<OpeningPlace>(placeNow);
  const { opening } = place;
  const [group, setGroup] = useState(opening?.group ?? OPENINGS.groups[0]);
  /** What the player has opened last: its small board is in view again on the way back. */
  const [seen, setSeen] = useState<OpeningPlace>({});
  const [asked, setRun] = useState<Run | null>(() => (place.line ? newRun(place.line, 1) : null));
  // A line that is not open to this visitor (a link to it, or after signing out) does not start: its small board says why.
  const run = asked && !locks.isLocked(needs(asked.line)) ? asked : null;
  const [syncToken, setSyncToken] = useState(0);

  useEffect(() => {
    setPageTitle('Free Chess Opening Trainer: Spaced Repetition | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'Learn chess openings move by move: play the lines of the Italian, Sicilian, French, London and more on the board. Spaced repetition brings each line back just before you forget it.',
      );
  }, []);

  // Progress from another tab or from the account.
  useEffect(() => {
    const reload = () => setProgress(loadOpeningProgress());
    reload();
    window.addEventListener(OPENING_PROGRESS_EVENT, reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener(OPENING_PROGRESS_EVENT, reload);
      window.removeEventListener('storage', reload);
    };
  }, [syncVersion]);

  const started = run?.start;
  useEffect(() => {
    if (started) markTrainingStart();
  }, [started]);

  const shutOut = asked && !run ? asked.line : null;
  const sayLocked = useRef(() => {});
  sayLocked.current = shutOut ? locks.choose(shutOut.title, needs(shutOut), () => {}) : () => {};
  useEffect(() => sayLocked.current(), [shutOut]);

  /** Shows what the address says: a line starts from its first move. */
  const show = () => {
    const next = placeNow();
    locks.clear();
    setPlace(next);
    if (next.opening) {
      setGroup(next.opening.group);
      setSeen((last) => ({ opening: next.opening, line: next.line ?? last.line }));
    }
    setRun((last) => (next.line ? newRun(next.line, (last?.start ?? 0) + 1) : null));
    setSyncToken((t) => t + 1);
  };
  const showNow = useRef(show);
  showNow.current = show;
  useEffect(() => onStep(() => showNow.current()), []);

  /** One step further: an opening, or a line. From one line to the next it stays the same step. */
  const go = (to: OpeningPlace) => {
    if (run) {
      swapStep(openingQuery(to));
      return show();
    }
    stepTo(openingQuery(to), openingQuery(place));
    show();
    // From far down among the small boards the next page would open above the screen.
    window.scrollTo(0, 0);
  };
  const play = (line: OpeningLine) => go({ opening: trainerOpening(line.slug), line });
  const back = (to: OpeningPlace) => {
    if (!stepBack(openingQuery(to))) show();
  };

  /** Every line that can be reviewed today, over all openings (only the open ones). */
  const dueLines = useMemo(() => {
    const now = new Date();
    return TRAINER_LINES.filter((line) => lineOpen(trainerOpening(line.slug)!.lines, line.id, all) && lineState(progress, line.id, now) === 'due');
  }, [progress, all]);

  const chess = useMemo(() => positionAfter(run ? run.line.moves.slice(0, run.ply) : []), [run]);
  const turn = chess.turn() === 'w' ? 'white' : 'black';
  const userTurn = !!run && !run.done && turn === run.line.side;

  /** The run after its next move. At the end of the line it is saved (a practice run before it is due changes nothing). */
  const moved = (r: Run): Run => {
    playMoveSound(soundOf(r.line.moves[r.ply].san));
    const next = { ...r, ply: r.ply + 1 };
    if (next.ply < r.line.moves.length) return next;
    if (r.mode === 'practice') return { ...next, done: true };
    const good = r.mode === 'learn' || r.mistakes === 0;
    const saved = afterPlaying(loadOpeningProgress(), r.line.id, good, new Date());
    saveOpeningProgress(saved);
    // A line learned or reviewed on its day counts towards the daily goal; one with a mistake gives only its time.
    if (good) {
      recordSolvedOther();
      addXp(r.mode === 'learn' ? OPENING_LEARN_XP : OPENING_REVIEW_XP);
    }
    recordRunEnd('openings', 0);
    setProgress(saved);
    playMoveSound('success');
    return { ...next, done: true, due: saved[r.line.id].due };
  };
  const movedNow = useRef(moved);
  movedNow.current = moved;

  // The other side's moves are played for you.
  useEffect(() => {
    if (!run || run.done || userTurn) return;
    const timer = window.setTimeout(() => {
      setRun(movedNow.current(run));
      setSyncToken((t) => t + 1);
    }, REPLY_MS);
    return () => window.clearTimeout(timer);
  }, [run, userTurn]);

  const expected = run && userTurn ? run.line.moves[run.ply] : null;
  const onUserMove = (from: Key, to: Key) => {
    if (!run || !expected) return;
    if (from === expected.from && to === expected.to) {
      setRun(moved({ ...run, showMove: run.mode === 'learn', missed: null }));
    } else {
      playMoveSound('error');
      setRun({ ...run, mistakes: run.mistakes + 1, showMove: true, missed: expected.san });
    }
    setSyncToken((t) => t + 1);
  };

  /** The next line to play after this one: one due today, else the next new one of the same opening. */
  const nextLine = (after: OpeningLine): OpeningLine | undefined => {
    const today = new Date();
    const lines = trainerOpening(after.slug)!.lines;
    return dueLines.find((l) => l.id !== after.id) ?? lines.find((l) => l.id !== after.id && lineOpen(lines, l.id, all) && lineState(progress, l.id, today) === 'new');
  };

  const wide = useMediaQuery('(min-width: 1024px)');
  const last = run && run.ply > 0 ? run.line.moves[run.ply - 1] : null;
  const total = run?.line.moves.length ?? 0;
  /** The first time every move is shown, so a slip does not count. */
  const clean = !!run && (run.mode === 'learn' || run.mistakes === 0);
  const status = !run
    ? ''
    : run.done
      ? run.mode === 'learn'
        ? 'Line learned!'
        : clean
          ? 'No mistakes!'
          : 'Line played'
      : run.missed
        ? `Not this one. The move here is ${run.missed}: play it to go on.`
        : run.mode === 'learn'
          ? 'Play the move of the arrow.'
          : 'Your move: play the move of the line.';

  const next = run?.done ? nextLine(run.line) : undefined;
  const allOpenings = (
    <button type="button" onClick={() => back({})} className={next || !all ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS} data-testid="opening-all">
      All openings
    </button>
  );
  // The way on after a line: in the panel on a big screen, right under the board on a phone.
  const wayOn = run?.done && (
    <div className="flex flex-col gap-2 lg:gap-3" data-way-on data-testid="opening-done">
      <p className="text-[15px] font-semibold leading-snug text-white/85" data-testid="next-review">
        {run.mode === 'practice'
          ? 'Practice only: the review date stays the same.'
          : clean
            ? run.due && reviewText(run.due, new Date())
            : run.mistakes === 1
              ? '1 mistake: the line comes back tomorrow.'
              : `${run.mistakes} mistakes: the line comes back tomorrow.`}
      </p>
      {next ? (
        <button type="button" onClick={() => play(next)} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="next-line">
          Next line <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      ) : all ? (
        allOpenings
      ) : (
        <GuestTrialEnd path="/opening-trainer" text={`A free account opens all ${TRAINER_LINES.length} lines and remembers when to repeat each one, on every device.`} />
      )}
      <div className={`grid gap-2 ${next || !all ? 'grid-cols-2' : ''}`}>
        <button type="button" onClick={() => play(run.line)} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`} data-testid="opening-again">
          <Repeat className="h-4 w-4 shrink-0" aria-hidden="true" /> Play it again
        </button>
        {(next || !all) && allOpenings}
      </div>
    </div>
  );

  const title = TRAINING_TEXTS['/opening-trainer'].h1;
  const offer = all ? null : <GuestTrialEnd wide path="/opening-trainer" text={`A free account opens all ${TRAINER_LINES.length} lines and remembers when to repeat each one, on every device.`} />;

  return (
    <TrainerLayout
      username={username}
      setupFirst={!run}
      // The number of the start: the next line comes without the small boards in between.
      playing={!!run && !run.done && run.start}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={!run ? <PageFaq path="/opening-trainer" collapsible /> : undefined}
      phoneBar={run ? <PhoneTask side={run.line.side} text={status} right={`${run.ply}/${total}`} /> : undefined}
      board={
        <ChessboardPanel
          fen={chess.fen()}
          orientation={run?.line.side ?? 'white'}
          turnColor={turn}
          dests={userTurn ? getLegalDests(chess) : new Map()}
          lastMove={last ? [last.from as Key, last.to as Key] : undefined}
          check={chess.inCheck() ? turn : false}
          hintArrow={expected && run?.showMove ? [expected.from as Key, expected.to as Key] : null}
          viewOnly={!userTurn}
          syncToken={syncToken}
          pendingPromotion={null}
          onUserMove={onUserMove}
          onSelectPromotion={() => {}}
          onCancelPromotion={() => {}}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
        />
      }
      belowBoard={wide ? undefined : wayOn}
      instead={
        run ? undefined : opening ? (
          <OpeningLines opening={opening} progress={progress} needs={needs} locks={locks} onPick={play} onBack={() => back({})} current={shutOut ?? seen.line} offer={offer} />
        ) : (
          <GalleryPage path="/opening-trainer">
            <OpeningGallery
              title={title}
              group={group}
              onGroup={setGroup}
              progress={progress}
              due={dueLines}
              onReview={() => play(dueLines[0])}
              onPick={(picked) => go({ opening: picked })}
              current={seen.opening}
              offer={offer}
            />
          </GalleryPage>
        )
      }
      panel={
        run && (
          <section className={`${CARD_CLASS} lg:!gap-5 lg:!p-6`} aria-label="Opening Trainer" data-testid="opening-run">
            <div>
              <div className="mb-4 flex items-center justify-between gap-3">
                <BackButton onClick={() => back({ opening })} testId="opening-back">Back to the lines</BackButton>
                <span className="text-sm font-semibold text-white/60">{MODE_LABEL[run.mode]}</span>
              </div>
              <h2 className="break-words text-balance text-2xl font-bold leading-tight tracking-tight text-white">{run.line.title}</h2>
              <p className="mt-1 text-base font-medium text-white/65">{opening?.name}</p>
            </div>

            <p className="flex items-center gap-3 rounded-xl border border-[#39ff88]/50 bg-[#39ff88]/10 px-4 py-3 text-lg font-bold leading-tight text-white">
              <SideDisc side={run.line.side} />
              <span>{run.line.side === 'white' ? 'You play White.' : 'You play Black.'}</span>
            </p>

            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Moves played" aria-valuemin={0} aria-valuemax={total} aria-valuenow={run.ply}>
                  <div className="h-full rounded-full bg-[#39ff88] transition-[width] duration-200" style={{ width: `${(run.ply / total) * 100}%` }} />
                </div>
                <span className="text-sm font-semibold text-white/65 tabular-nums" aria-hidden="true">{`${run.ply}/${total}`}</span>
              </div>
              <p className="min-h-[3.25em] text-base font-medium leading-relaxed text-white/85 rtl:text-right" translate="no" dir="ltr" data-testid="run-moves">
                <Moves text={lineText(run.line.moves.slice(0, run.ply)) || '…'} />
              </p>
            </div>

            <p role="status" data-testid="run-status" className={`text-base font-bold leading-snug ${run.missed && !run.done ? 'text-[#ff9a9a]' : run.done && clean ? 'text-[#39ff88]' : 'text-white/85'}`}>
              {status}
            </p>
            {wide && wayOn}
            {opening?.lessonPath && (
              <a href={opening.lessonPath} className="inline-flex items-center gap-2 self-start text-[15px] font-bold text-[#39ff88] no-underline hover:underline underline-offset-2">
                <BookOpen className="h-4 w-4" aria-hidden="true" /> Read the lesson
              </a>
            )}
          </section>
        )
      }
    />
  );
}
