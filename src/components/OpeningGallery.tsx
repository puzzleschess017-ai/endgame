// The Opening Trainer before a line is on the board: the openings of a group as small boards (OpeningGallery) and, after a click on
// one, its lines as small boards (OpeningLines).
import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react';
import { BookOpen, Lock } from 'lucide-react';
import DiagramBoard from './DiagramBoard';
import { BackButton, cardClass, DoneMark, FOCUS, GalleryHead, GalleryTabs, GRID_CLASS, Mark, showNotice } from './gallery';
import { UnlockNotice, type Locks } from './locks';
import { SideDisc } from './PhoneBar';
import { useAuth } from '../auth';
import { OPENINGS } from '../theory/openings';
import { unlockHint, type Tier } from '../utils/access';
import { lineState, reviewText, type LineMove, type LineState, type OpeningLine, type OpeningProgress } from '../utils/openingTrainer';
import { TRAINER_LINES, TRAINER_OPENINGS, type TrainerOpening } from '../utils/trainerOpenings';

const SECTION_CLASS = 'mx-auto flex w-full max-w-[1320px] flex-col gap-4 sm:gap-5';

/** "1.e4 e5 2.Nf3": at the end of a line no move is cut in two, "O-O" neither. */
export function Moves({ text }: { text: string }) {
  return text.split(' ').map((move, at) => (
    <Fragment key={at}>
      {at > 0 && ' '}
      <span className="whitespace-nowrap">{move}</span>
    </Fragment>
  ));
}

/** The position after these moves, with the last one marked, from the side that is trained. */
function SmallBoard({ moves, fen, side, className }: { moves: LineMove[]; fen: string; side: 'white' | 'black'; className: string }) {
  const last = moves[moves.length - 1];
  return <DiagramBoard bare fen={fen} highlight={[last.from, last.to]} orientation={side} className={`block ${className}`} />;
}

/** The board of `id` comes into view: the player comes back from it. */
function useInView(id: string | undefined) {
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (id) list.current?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [id]);
  return list;
}

interface OpeningGalleryProps {
  title: string;
  group: string;
  onGroup: (group: string) => void;
  progress: OpeningProgress;
  /** The open lines that come back today. */
  due: OpeningLine[];
  onReview: () => void;
  onPick: (opening: TrainerOpening) => void;
  /** The opening the player comes back from. */
  current?: TrainerOpening;
  /** What an account adds, for a guest. */
  offer: ReactNode;
}

export function OpeningGallery({ title, group, onGroup, progress, due, onReview, onPick, current, offer }: OpeningGalleryProps) {
  const played = (lines: OpeningLine[]) => lines.filter((line) => progress[line.id]).length;
  const count = played(TRAINER_LINES);
  const list = useInView(current?.slug);
  return (
    <section className={SECTION_CLASS} aria-label="Opening Trainer" data-testid="opening-trainer">
      <GalleryHead title={title} count={`${count} of ${TRAINER_LINES.length} lines played`} short={`${count}/${TRAINER_LINES.length}`} part={count / TRAINER_LINES.length} countId="opening-count">
        {/* The button in the line of the text: in a row of its own it pushed the boards down. */}
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span>Learn every opening by playing it. Each line comes back just before you would forget it.</span>
          {due.length > 0 && (
            <button type="button" onClick={onReview} className={`min-h-[36px] rounded-lg bg-[#39ff88] px-3.5 text-sm font-bold text-[#0d0d0d] hover:bg-[#5cff9d] sm:-my-1.5 sm:min-h-[32px] ${FOCUS}`} data-testid="review-due">
              {due.length === 1 ? 'Review 1 line due today' : `Review ${due.length} lines due today`}
            </button>
          )}
        </span>
      </GalleryHead>

      <GalleryTabs
        label={title}
        active={group}
        onPick={onGroup}
        testId={(id) => (id ? `opening-group-${OPENINGS.groups.indexOf(id)}` : 'opening-groups')}
        tabs={OPENINGS.groups.map((id) => {
          const lines = TRAINER_LINES.filter((line) => TRAINER_OPENINGS.find((o) => o.slug === line.slug)!.group === id);
          return { id, label: id, done: played(lines), of: lines.length };
        })}
      />

      {offer && <div className="max-sm:hidden">{offer}</div>}

      <ul ref={list} className={GRID_CLASS} data-testid="opening-list">
        {TRAINER_OPENINGS.filter((opening) => opening.group === group).map((opening, at) => {
          const { slug, name, side, lines, start, startFen } = opening;
          const done = played(lines);
          return [
            <li key={slug}>
              <button type="button" onClick={() => onPick(opening)} data-id={slug} data-testid={`opening-${slug}`} className={cardClass(false)}>
                <SmallBoard moves={start} fen={startFen} side={side} className="w-full" />
                <span className="flex w-full flex-1 flex-col justify-between gap-1.5 px-3 py-2.5 sm:gap-1 sm:px-2.5 sm:py-2">
                  <span className="break-words text-balance text-[14px] font-bold leading-snug text-white">{name}</span>
                  <span className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] font-semibold text-white/65 sm:text-[12px]">
                    <span className="flex shrink-0 items-center gap-2">
                      <SideDisc side={side} />
                      {side === 'white' ? 'White' : 'Black'}
                    </span>
                    {due.some((line) => line.slug === slug) ? <Mark tone="due">Review today</Mark> : done === lines.length ? <DoneMark /> : <span className="tabular-nums">{`${done}/${lines.length}`}</span>}
                  </span>
                </span>
              </button>
            </li>,
            // On a phone the first boards come before the offer.
            offer && at === 1 && (
              <li key="offer" className="col-span-full sm:hidden">
                {offer}
              </li>
            ),
          ];
        })}
      </ul>
    </section>
  );
}

/** How a line stands. One that comes back later has no word: the day it comes back and a check say it. */
const STATES: Record<LineState, ReactNode> = {
  new: <Mark tone="plain">New</Mark>,
  due: <Mark tone="due">Review today</Mark>,
  later: null,
  learned: <Mark tone="next">Learned</Mark>,
};

interface OpeningLinesProps {
  opening: TrainerOpening;
  progress: OpeningProgress;
  /** The lowest plan that may play it. */
  needs: (line: OpeningLine) => Tier;
  locks: Locks;
  onPick: (line: OpeningLine) => void;
  onBack: () => void;
  /** The line the player comes back from. */
  current?: OpeningLine;
  offer: ReactNode;
}

export function OpeningLines({ opening, progress, needs, locks, onPick, onBack, current, offer }: OpeningLinesProps) {
  const { tier } = useAuth();
  const { name, side, lines, lessonPath } = opening;
  const now = new Date();
  const stateOf = (line: OpeningLine) => lineState(progress, line.id, now);
  const count = lines.filter((line) => progress[line.id]).length;
  const open = lines.filter((line) => !locks.isLocked(needs(line)));
  const next = open.find((line) => stateOf(line) === 'due') ?? open.find((line) => stateOf(line) === 'new');
  const list = useInView(current?.id);
  return (
    <section className={SECTION_CLASS} aria-label={name} data-testid="opening-lines">
      <div className="flex flex-col items-start gap-4 *:last:w-full">
        <BackButton onClick={onBack} testId="opening-back">All openings</BackButton>
        <GalleryHead title={name} count={`${count} of ${lines.length} lines played`} part={count / lines.length} countId="opening-count">
          <span className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="flex items-center gap-2">
              <SideDisc side={side} />
              {side === 'white' ? 'You play White.' : 'You play Black.'}
            </span>
            {lessonPath && (
              <a href={lessonPath} className="inline-flex items-center gap-2 font-bold text-[#39ff88] no-underline hover:underline underline-offset-2">
                <BookOpen className="h-4 w-4" aria-hidden="true" /> Read the lesson
              </a>
            )}
          </span>
        </GalleryHead>
      </div>

      {/* A line has its moves under the name: on a phone the board stands beside them. */}
      <ul ref={list} className="grid grid-flow-row-dense gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {lines.map((line) => {
          const shut = locks.isLocked(needs(line));
          const state = stateOf(line);
          const back = progress[line.id];
          return [
            <li key={line.id}>
              <button
                type="button"
                aria-disabled={shut || undefined}
                title={shut ? unlockHint(tier, needs(line)) : undefined}
                onClick={locks.choose(line.title, needs(line), () => onPick(line))}
                data-id={line.id}
                data-testid="opening-line"
                className={`${cardClass(line === next)} max-lg:flex-row`}
              >
                <SmallBoard moves={line.moves} fen={line.fen} side={side} className={`w-[38%] shrink-0 self-start lg:w-full ${shut ? 'opacity-50' : ''}`} />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 lg:w-full">
                  <span className={`break-words text-[15px] font-bold leading-snug ${shut ? 'text-white/70' : 'text-white'}`}>{line.title}</span>
                  <span className="text-[13px] font-medium leading-snug text-white/65 rtl:text-right" translate="no" dir="ltr">
                    <Moves text={line.text} />
                  </span>
                  <span className="mt-auto flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] font-semibold text-white/65">
                    {shut ? (
                      <Lock className="ml-auto h-4 w-4 shrink-0 rtl:ml-0 rtl:mr-auto" aria-hidden="true" />
                    ) : line === next && state === 'new' ? (
                      tier === 'guest' ? <Mark tone="free">Free</Mark> : <Mark tone="next">Next line</Mark>
                    ) : (
                      STATES[state]
                    )}
                    {!shut && back && state !== 'due' && <span>{reviewText(back.due, now)}</span>}
                    {!shut && state === 'later' && <DoneMark />}
                  </span>
                </span>
              </button>
            </li>,
            shut && locks.notice?.what === line.title && (
              <li key={`${line.id}-notice`} ref={showNotice} className="col-span-full scroll-my-6">
                <UnlockNotice notice={locks.notice} />
              </li>
            ),
          ];
        })}
      </ul>

      {offer}
    </section>
  );
}
