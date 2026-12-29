// The opening trainer: the lines of the opening lessons, played on the board from the side of the opening and
// reviewed with spaced repetition (src/utils/openingTrainer.ts). The first line of every opening is free; the rest
// are Premium.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from 'chessground/types';
import { ArrowLeft, Check, Lock, Repeat } from 'lucide-react';
import ChessboardPanel from '../components/ChessboardPanel';
import GuestTrialEnd from '../components/GuestTrialEnd';
import PremiumOffer from '../components/PremiumOffer';
import TrainerLayout from '../components/TrainerLayout';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, COMPACT_CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { UnlockLinks } from '../components/locks';
import { useAuth } from '../auth';
import { ACCESS } from '../utils/access';
import { useSyncVersion } from '../sync';
import { useAppearance } from '../hooks/useAppearance';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { getLegalDests } from '../utils/chessHelpers';
import { setPageTitle } from '../utils/pageTitle';
import { OPENINGS } from '../theory/openings';
import { TRAINER_OPENINGS, trainerOpening } from '../utils/trainerOpenings';
import {
  OPENING_PROGRESS_EVENT,
  afterPlaying,
  lineOpen,
  lineState,
  loadOpeningProgress,
  saveOpeningProgress,
  type LineState,
  type OpeningLine,
  type OpeningProgress,
} from '../utils/openingTrainer';

/** Pause before the other side's move is played. */
const REPLY_MS = 450;
const START_FEN = new Chess().fen();
const ALL_LINES = TRAINER_OPENINGS.reduce((n, opening) => n + opening.lines.length, 0);

type Mode = 'learn' | 'review' | 'practice';

interface Run {
  line: OpeningLine;
  mode: Mode;
  /** Moves played so far. */
  ply: number;
  mistakes: number;
  /** The right move is shown after a wrong one, until it is played. */
  showMove: boolean;
  note: { text: string; bad: boolean } | null;
  done: boolean;
  /** The progress of the line after it (set when a learn or review run ends). */
  nextDue?: string;
}


function daysUntil(due: string, now: Date): number {
  const [y, m, d] = due.split('-').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / 86_400_000);
}

function whenText(days: number): string {
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

const STATE_LABEL: Record<LineState, string> = {
  new: 'New',
  due: 'Review today',
  later: 'Learning',
  learned: 'Learned',
};

const STATE_CLASS: Record<LineState, string> = {
  new: 'text-white border-white/40 bg-white/10',
  due: 'text-amber-300 border-amber-300/40 bg-amber-300/10',
  later: 'text-white/70 border-white/20 bg-white/5',
  learned: 'text-[#39ff88] border-[#39ff88]/40 bg-[#39ff88]/10',
};

/** "Italian Game" for "The Italian Game: Quick Development and Attack": the start screen lists twelve of them. */
function shortName(title: string): string {
  return title.split(':')[0].replace(/^The /, '');
}

function initialSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const slug = new URLSearchParams(window.location.search).get('opening');
  return slug && trainerOpening(slug) ? slug : null;
}

function setSlugInUrl(slug: string | null): void {
  const url = new URL(window.location.href);
  if (slug) url.searchParams.set('opening', slug);
  else url.searchParams.delete('opening');
  window.history.replaceState(window.history.state, '', url.toString());
}

/** The position after the first `ply` moves of a line. */
function positionAt(line: OpeningLine, ply: number): Chess {
  const chess = new Chess();
  for (const m of line.moves.slice(0, ply)) chess.move({ from: m.from, to: m.to, promotion: m.promotion });
  return chess;
}

export default function OpeningTrainerPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const premium = ACCESS[tier].openingLines === 'all';
  const syncVersion = useSyncVersion();
  const [progress, setProgress] = useState<OpeningProgress>(() => loadOpeningProgress());
  const [slug, setSlug] = useState<string | null>(initialSlug);
  const [run, setRun] = useState<Run | null>(null);
  const [syncToken, setSyncToken] = useState(0);
  const [lockedNote, setLockedNote] = useState(false);
  const replyTimer = useRef<number | null>(null);
  // On a wide screen the list of openings is as tall as the board (with its buttons) and scrolls inside.
  const boardWrapRef = useRef<HTMLDivElement | null>(null);
  const [panelMax, setPanelMax] = useState<number | null>(null);
  const now = new Date();

  useEffect(() => {
    setPageTitle('Chess Opening Trainer with Spaced Repetition | Chess Tactics Guide');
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

  useEffect(() => () => {
    if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
  }, []);

  useEffect(() => {
    const column = boardWrapRef.current?.parentElement;
    if (!column || typeof ResizeObserver === 'undefined') return;
    const wide = window.matchMedia('(min-width: 1024px)');
    const update = () => setPanelMax(wide.matches ? Math.round(column.getBoundingClientRect().height) : null);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(column);
    wide.addEventListener?.('change', update);
    return () => {
      observer.disconnect();
      wide.removeEventListener?.('change', update);
    };
  }, []);

  const entry = slug ? trainerOpening(slug) ?? null : null;

  /** Every line that can be reviewed today, over all openings (only the open ones). */
  const dueLines = useMemo(() => {
    const out: OpeningLine[] = [];
    for (const { lines } of TRAINER_OPENINGS) {
      for (const line of lines) {
        if (lineOpen(lines, line.id, premium) && lineState(progress, line.id, new Date()) === 'due') out.push(line);
      }
    }
    return out;
  }, [progress, premium]);

  const chess = useMemo(() => (run ? positionAt(run.line, run.ply) : new Chess()), [run]);
  const userTurn = !!run && !run.done && chess.turn() === run.line.side[0];

  const chooseOpening = (next: string | null) => {
    setSlug(next);
    setSlugInUrl(next);
    setLockedNote(false);
  };

  const startLine = useCallback(
    (line: OpeningLine) => {
      if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
      const state = lineState(progress, line.id, new Date());
      const mode: Mode = state === 'new' ? 'learn' : state === 'due' ? 'review' : 'practice';
      if (line.slug !== slug) {
        setSlug(line.slug);
        setSlugInUrl(line.slug);
      }
      setLockedNote(false);
      setRun({ line, mode, ply: 0, mistakes: 0, showMove: mode === 'learn', note: null, done: false });
      setSyncToken((t) => t + 1);
    },
    [progress, slug],
  );

  /** The line has been played to the end: save it (a practice run before it is due changes nothing). */
  const finish = useCallback(
    (r: Run): Run => {
      if (r.mode === 'practice') return { ...r, done: true };
      const next = afterPlaying(loadOpeningProgress(), r.line.id, r.mode === 'learn' || r.mistakes === 0, new Date());
      saveOpeningProgress(next);
      setProgress(next);
      playMoveSound('success');
      return { ...r, done: true, nextDue: next[r.line.id].due };
    },
    [],
  );

  // The other side's moves are played for you.
  useEffect(() => {
    if (!run || run.done || userTurn) return;
    if (run.ply >= run.line.moves.length) return;
    replyTimer.current = window.setTimeout(() => {
      replyTimer.current = null;
      const m = run.line.moves[run.ply];
      playMoveSound(m.san.includes('+') ? 'check' : m.san.includes('x') ? 'capture' : 'move');
      const moved = { ...run, ply: run.ply + 1, note: run.note?.bad ? run.note : null };
      setRun(moved.ply >= run.line.moves.length ? finish(moved) : moved);
      setSyncToken((t) => t + 1);
    }, REPLY_MS);
    return () => {
      if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
      replyTimer.current = null;
    };
  }, [run, userTurn, finish]);

  const onUserMove = (from: Key, to: Key) => {
    if (!run || run.done || !userTurn) return;
    const expected = run.line.moves[run.ply];
    if (from === expected.from && to === expected.to) {
      playMoveSound(expected.san.includes('+') ? 'check' : expected.san.includes('x') ? 'capture' : 'move');
      const moved: Run = {
        ...run,
        ply: run.ply + 1,
        showMove: run.mode === 'learn',
        note: { text: 'Correct!', bad: false },
      };
      setRun(moved.ply >= run.line.moves.length ? finish(moved) : moved);
    } else {
      playMoveSound('error');
      setRun({
        ...run,
        mistakes: run.mistakes + 1,
        showMove: true,
        note: { text: `Not this one. The move here is ${expected.san}: play it to go on.`, bad: true },
      });
    }
    setSyncToken((t) => t + 1);
  };

  const expected = run && !run.done && userTurn ? run.line.moves[run.ply] : null;
  const lastPlayed = run && run.ply > 0 ? run.line.moves[run.ply - 1] : null;

  /** The next line to play after this one: one due today, else the next new one of the same opening. */
  const nextLine = (after: OpeningLine): OpeningLine | null => {
    const today = new Date();
    const due = dueLines.find((l) => l.id !== after.id && lineState(progress, l.id, today) === 'due');
    if (due) return due;
    const lines = trainerOpening(after.slug)?.lines ?? [];
    return lines.find((l) => l.id !== after.id && lineOpen(lines, l.id, premium) && lineState(progress, l.id, today) === 'new') ?? null;
  };

  const board = (
    <div ref={boardWrapRef}>
      <ChessboardPanel
        fen={run ? chess.fen() : START_FEN}
        orientation={run ? run.line.side : entry?.side ?? 'white'}
        turnColor={chess.turn() === 'w' ? 'white' : 'black'}
        dests={userTurn ? getLegalDests(chess) : new Map()}
        lastMove={lastPlayed ? [lastPlayed.from as Key, lastPlayed.to as Key] : undefined}
        check={chess.inCheck() ? (chess.turn() === 'w' ? 'white' : 'black') : false}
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
    </div>
  );

  return (
    <TrainerLayout
      setupFirst={!run}
      playing={!!run && !run.done}
      footer={!run ? <PageFaq path="/opening-trainer" collapsible /> : undefined}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      board={board}
      panel={
        <>
          {!run && !entry && (
            <div
              className={COMPACT_CARD_CLASS}
              style={panelMax ? { maxHeight: panelMax } : undefined}
              data-testid="opening-picker"
            >
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">Opening Trainer</h2>
                <p className="mt-1 text-sm font-medium text-white/70 leading-snug">
                  Learn every opening by playing it. Each line comes back just before you would forget it.
                </p>
              </div>

              {dueLines.length > 0 && (
                <button type="button" onClick={() => startLine(dueLines[0])} className={PRIMARY_BUTTON_CLASS} data-testid="review-due">
                  {dueLines.length === 1 ? 'Review 1 line due today' : `Review ${dueLines.length} lines due today`}
                </button>
              )}

              <div
                className="flex min-h-0 flex-col gap-3 overflow-y-auto -mr-2 pr-2 pt-1.5"
                style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.25) transparent' }}
                data-testid="opening-list"
              >
                {OPENINGS.groups.map((group) => (
                  <div key={group} className="flex flex-col gap-1.5">
                    <h3 className="text-xs font-bold tracking-wide text-white/50">{group}</h3>
                    <div className="grid grid-cols-2 gap-1.5">
                      {TRAINER_OPENINGS.filter((o) => o.group === group).map((opening) => {
                        const { lines } = opening;
                        const started = lines.filter((l) => progress[l.id]).length;
                        const due = lines.filter((l) => lineOpen(lines, l.id, premium) && lineState(progress, l.id, now) === 'due').length;
                        return (
                          <button
                            key={opening.slug}
                            type="button"
                            onClick={() => chooseOpening(opening.slug)}
                            title={opening.title}
                            className="relative flex flex-col gap-1.5 rounded-xl border border-white/10 bg-[#0d0d0d] px-2.5 py-2 text-left hover:border-[#39ff88] cursor-pointer"
                            data-testid={`opening-${opening.slug}`}
                          >
                            <span className="text-[13px] font-semibold leading-tight text-white">{shortName(opening.title)}</span>
                            <span className="flex items-center gap-1.5">
                              <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                                <span className="block h-full bg-[#39ff88]" style={{ width: `${(started / lines.length) * 100}%` }} />
                              </span>
                              <span className="text-[11px] font-semibold tabular-nums text-white/50">{`${started}/${lines.length}`}</span>
                            </span>
                            {due > 0 && (
                              <span
                                className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-300 px-1 text-[11px] font-extrabold text-[#0d0d0d]"
                                aria-label={`${due} due`}
                              >
                                {due}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* A free account opens no more lines than a guest has, so only Premium is offered here. */}
              <UnlockLinks tier={tier} accountLink={false} />
            </div>
          )}

          {!run && entry && (
            <div
              className={COMPACT_CARD_CLASS}
              style={panelMax ? { maxHeight: panelMax } : undefined}
              data-testid="opening-lines"
            >
              <div>
                <button
                  type="button"
                  onClick={() => chooseOpening(null)}
                  className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-[#39ff88] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  All openings
                </button>
                <h2 className="text-xl font-bold text-white tracking-tight">{entry.title}</h2>
                <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
                  {entry.side === 'black' ? 'You play Black.' : 'You play White.'}{' '}
                  {entry.lessonPath && (
                    <a href={entry.lessonPath} className="font-semibold text-white underline underline-offset-2">
                      Read the lesson
                    </a>
                  )}
                </p>
              </div>

              <div
                className="flex min-h-0 flex-col gap-2 overflow-y-auto -mr-2 pr-2"
                style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.25) transparent' }}
              >
                {entry.lines.map((line) => {
                  const open = lineOpen(entry.lines, line.id, premium);
                  const state = lineState(progress, line.id, now);
                  const p = progress[line.id];
                  return (
                    <button
                      key={line.id}
                      type="button"
                      onClick={() => (open ? startLine(line) : setLockedNote(true))}
                      className={`relative flex flex-col gap-1.5 rounded-xl border border-white/10 bg-[#0d0d0d] px-3.5 py-3 text-left cursor-pointer hover:border-[#39ff88] ${open ? '' : 'opacity-60'}`}
                      data-testid="opening-line"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">{line.title}</span>
                        {open ? (
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${STATE_CLASS[state]}`}>
                            {STATE_LABEL[state]}
                          </span>
                        ) : (
                          <span className="flex shrink-0 items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Premium
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-medium text-white/60 leading-relaxed" translate="no">
                        {line.text}
                      </span>
                      {open && p && state !== 'due' && (
                        <span className="text-[11px] font-semibold text-white/60">{`Next review: ${whenText(daysUntil(p.due, now))}`}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {lockedNote && (
                <div
                  role="status"
                  className="flex items-start gap-2 text-sm font-medium text-white/90 bg-[#0d0d0d] border border-amber-300/40 rounded-xl px-3.5 py-2.5"
                  data-testid="lines-locked"
                >
                  <Lock aria-hidden="true" className="h-4 w-4 mt-0.5 shrink-0 text-amber-300" />
                  <span>
                    The first line of every opening is free. The other lines are part of Premium.{' '}
                    <a href="/pricing?from=openings" className="font-bold text-amber-300 underline underline-offset-2">
                      Get Premium
                    </a>
                  </span>
                </div>
              )}
            </div>
          )}

          {run && !run.done && (
            <div className={CARD_CLASS} data-testid="opening-run">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-white/50">
                  {run.mode === 'learn' ? 'Learn' : run.mode === 'review' ? 'Review' : 'Practice'}
                </p>
                <h2 className="mt-1 text-lg font-bold text-white tracking-tight">{run.line.title}</h2>
                <p className="mt-1 text-sm font-medium text-white/60">{trainerOpening(run.line.slug)?.title}</p>
              </div>

              <div className="h-2 rounded-full bg-[#0d0d0d] border border-white/10 overflow-hidden" role="progressbar" aria-label="Moves played" aria-valuemin={0} aria-valuemax={run.line.moves.length} aria-valuenow={run.ply}>
                <div className="h-full bg-[#39ff88] transition-[width] duration-200" style={{ width: `${(run.ply / run.line.moves.length) * 100}%` }} />
              </div>

              <p className="text-xs font-medium text-white/60 leading-relaxed" translate="no" data-testid="run-moves">
                {run.line.moves
                  .slice(0, run.ply)
                  .map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${m.san}` : m.san))
                  .join(' ') || '…'}
              </p>

              <p
                className={`text-center text-sm font-semibold min-h-[40px] ${run.note?.bad ? 'text-[#ff7a7a]' : 'text-white/80'}`}
                aria-live="polite"
                data-testid="run-status"
              >
                {run.note?.bad
                  ? run.note.text
                  : userTurn
                    ? run.mode === 'learn'
                      ? 'Play the move of the arrow.'
                      : 'Your move: play the move of the line.'
                    : 'The other side is moving…'}
              </p>

              <button type="button" onClick={() => setRun(null)} className={SECONDARY_BUTTON_CLASS}>
                Stop (not saved)
              </button>
            </div>
          )}

          {run && run.done && (
            <div className={CARD_CLASS} role="status" aria-live="polite" data-testid="opening-done">
              <div className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#39ff88]/15 text-[#39ff88]">
                  <Check className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-xl font-bold text-white tracking-tight">
                  {run.mode === 'learn' ? 'Line learned!' : run.mistakes === 0 ? 'No mistakes!' : 'Line played'}
                </h2>
                <p className="mt-1.5 text-sm font-medium text-white/70">
                  {run.mistakes === 0
                    ? run.line.title
                    : run.mistakes === 1
                      ? '1 mistake: the line comes back tomorrow.'
                      : `${run.mistakes} mistakes: the line comes back tomorrow.`}
                </p>
                {run.nextDue && run.mistakes === 0 && (
                  <p className="mt-1 text-sm font-semibold text-[#39ff88]" data-testid="next-review">
                    {`Next review: ${whenText(daysUntil(run.nextDue, new Date()))}`}
                  </p>
                )}
                {run.mode === 'practice' && (
                  <p className="mt-1 text-sm font-medium text-white/60">Practice only: the review date stays the same.</p>
                )}
              </div>

              {/* The date of the next review is the reason to have an account: without one only this browser knows it. */}
              {tier === 'guest' && <GuestTrialEnd path="/opening-trainer" text="A free account remembers this line and when to repeat it, on every device." />}
              {(() => {
                const next = nextLine(run.line);
                return next ? (
                  <button type="button" onClick={() => startLine(next)} className={PRIMARY_BUTTON_CLASS} data-testid="next-line">
                    Next line
                  </button>
                ) : null;
              })()}
              <button type="button" onClick={() => startLine(run.line)} className={SECONDARY_BUTTON_CLASS}>
                <span className="inline-flex items-center gap-2">
                  <Repeat className="h-4 w-4" aria-hidden="true" />
                  Play it again
                </span>
              </button>
              <button type="button" onClick={() => setRun(null)} className={SECONDARY_BUTTON_CLASS} data-way-on>
                Back to the lines
              </button>
              {!nextLine(run.line) && <PremiumOffer from="openings" text={`That was the free line of this opening. Premium opens all ${ALL_LINES} lines of the ${TRAINER_OPENINGS.length} openings.`} />}
            </div>
          )}
        </>
      }
    />
  );
}
