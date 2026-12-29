import { useEffect, useMemo, useRef, useState } from 'react';
import LessonPuzzles from '../../components/LessonPuzzles';
import type { Motif } from '../../utils/motifs';
import { ArrowLeft, ArrowRight, BookOpen, Brain, Check, Clock, Repeat, Swords, Trophy } from 'lucide-react';
import AppShell from '../../components/AppShell';
import DiagramBoard from '../../components/DiagramBoard';
import PageFaq from '../../components/PageFaq';
import { Glyph, railColour } from '../../components/RailIcons';
import { START_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../../components/panelUi';
import { practiceHref } from '../../theory/endgames';
import type { Lesson, TheoryCollection } from '../../theory/types';
import { FREE_ENDGAMES } from '../../utils/access';
import { setPageTitle } from '../../utils/pageTitle';
import { appPathname } from '../../i18n/paths.ts';
import { useSyncVersion } from '../../sync';
import { loadRead, markRead, nextUnread } from '../../utils/lessonsRead';
import { isTheoryPart, THEORY_PARTS } from '../../utils/theoryParts';
import { tr } from '../../i18n';

// The theory pages as a course: the lessons of a collection are stops on a path, the read ones ticked off and the
// next one open. A lesson page says where it is on the path and leads on to the next stop.

const KIND_TEXT: Record<Lesson['kind'], string> = {
  Win: 'A winning position',
  Draw: 'A drawing position',
  Technique: 'A technique',
  Opening: 'An opening',
  Defence: 'A defence',
  Principles: 'The basics',
  Tactic: 'A tactic',
};

function setTitle(title: string) {
  setPageTitle(`${title} | Chess Tactics Guide`);
}

/** Minutes to read a lesson, at about 200 words a minute. */
export function readingMinutes(lesson: Lesson): number {
  const texts = [lesson.summary, ...lesson.intro, ...lesson.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? []), s.diagram?.caption ?? ''])];
  const words = texts.join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** The lessons in the order of the path: group by group, as the index shows them. */
function ordered(collection: TheoryCollection): Lesson[] {
  return collection.groups.flatMap((group) => collection.lessons.filter((l) => l.group === group));
}

/** The lessons read, read again when the account's results arrive or another tab reads a lesson. */
function useRead(): Set<string> {
  const syncVersion = useSyncVersion();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener('storage', bump);
    return () => window.removeEventListener('storage', bump);
  }, []);
  return useMemo(() => loadRead(), [syncVersion, version]);
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[#101010]" role="progressbar" aria-label="Lessons read" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <div className="h-full rounded-full bg-[#39ff88] transition-all duration-500" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
    </div>
  );
}

function Minutes({ lesson }: { lesson: Lesson }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/50 tabular-nums">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      {`${readingMinutes(lesson)} min read`}
    </span>
  );
}

type StopState = 'read' | 'next' | 'ahead';

/** One stop on the path: ticked off, the next one (open, with its board), or still ahead. */
function Stop({ lesson, number, state, collection }: { lesson: Lesson; number: number; state: StopState; collection: TheoryCollection }) {
  const href = collection.pathFor(lesson.slug);
  const preview = lesson.sections.find((s) => s.diagram)?.diagram;
  const dot =
    state === 'read' ? (
      <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#39ff88] text-[#0a0a0a] shadow-[0_0_0_5px_#0d0d0d]">
        <Check className="h-5 w-5" strokeWidth={3} aria-label="Read" />
      </span>
    ) : (
      <span
        className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-extrabold tabular-nums shadow-[0_0_0_5px_#0d0d0d] ${
          state === 'next' ? 'border-2 border-[#39ff88] bg-[#171717] text-[#39ff88] station-pulse' : 'border-2 border-white/15 bg-[#171717] text-white/60'
        }`}
      >
        {number}
      </span>
    );

  if (state === 'next') {
    return (
      <li className="relative flex items-start gap-4" data-testid="lesson-card" data-state="next">
        {dot}
        <a
          href={href}
          className="group flex min-w-0 flex-1 flex-col gap-4 rounded-2xl border border-[#39ff88]/50 bg-[#171717] p-4 no-underline shadow-[0_0_0_1px_rgba(57,255,136,0.15),0_16px_40px_rgba(0,0,0,0.5)] hover:border-[#39ff88] sm:flex-row"
        >
          {preview && (
            <span className="shrink-0 self-center sm:self-start" aria-hidden="true">
              <DiagramBoard fen={preview.fen} label="" className="w-[140px]" />
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#39ff88]">Next lesson</span>
            <span className="text-lg font-bold leading-snug text-white">{lesson.title}</span>
            <span className="text-sm font-medium leading-snug text-white/65">{lesson.summary}</span>
            <span className="mt-2 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-xl bg-[#39ff88] px-4 py-2 text-sm font-bold text-[#0a0a0a] group-hover:bg-[#5cff9d]">
                Start lesson <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
              <Minutes lesson={lesson} />
            </span>
          </span>
        </a>
      </li>
    );
  }

  return (
    <li className="relative flex items-center gap-4" data-testid="lesson-card" data-state={state}>
      {dot}
      <a href={href} className="group flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl px-3 py-2.5 no-underline hover:bg-white/5">
        <span className="min-w-0">
          <span className={`block text-[15px] font-bold leading-snug group-hover:text-white ${state === 'read' ? 'text-white/80' : 'text-white/60'}`}>{lesson.title}</span>
          <span className="block text-xs font-semibold text-white/60 tabular-nums">{state === 'read' ? 'Read' : `${readingMinutes(lesson)} min read`}</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-white/25 group-hover:text-[#39ff88]" aria-hidden="true" />
      </a>
    </li>
  );
}

/** The last button was pressed with the keyboard: the focus then goes on from the same place on the new page. */
let byKeyboard = false;

/**
 * Openings, tactics and endgames as three big buttons over the lessons. They are links, so every part keeps its address and
 * the Back button works; from one to the other only what stands under them changes (src/main.tsx).
 */
function Parts({ base, read }: { base: string; read: Set<string> }) {
  const here = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => {
    if (byKeyboard) here.current?.focus({ preventScroll: true });
    byKeyboard = false;
  }, []);
  return (
    <nav aria-label="Theory" className="grid grid-cols-3 gap-2 sm:gap-3" data-testid="theory-parts">
      {THEORY_PARTS.map((part) => {
        const active = part.base === base;
        const done = [...read].filter((path) => path.startsWith(`${part.base}/`)).length;
        return (
          <a
            key={part.base}
            ref={active ? here : undefined}
            href={part.base}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => (byKeyboard = event.detail === 0)}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-3 text-center no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88] sm:flex-row sm:gap-3 sm:px-4 sm:text-left ${
              active ? 'border-[#39ff88] bg-[#222222] text-white' : 'border-white/12 bg-[#171717] text-white/75 hover:border-white/40 hover:text-white'
            }`}
          >
            <Glyph name={part.icon} colour={railColour('learn')} size={34} />
            <span className="min-w-0">
              <span className="block text-[15px] font-bold leading-tight sm:text-lg">{tr(part.label)}</span>
              <span className="block text-xs font-semibold text-white/60 tabular-nums">{`${Math.min(done, part.lessons)} / ${part.lessons} read`}</span>
            </span>
          </a>
        );
      })}
    </nav>
  );
}

function Index({ collection }: { collection: TheoryCollection }) {
  useEffect(() => setTitle(collection.index.title), [collection.index.title]);
  const read = useRead();
  const lessons = ordered(collection);
  const paths = lessons.map((l) => collection.pathFor(l.slug));
  const next = nextUnread(paths, read);
  const done = paths.filter((p) => read.has(p)).length;
  const nextLesson = next ? lessons[paths.indexOf(next)] : null;
  let number = 0;

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 sm:gap-8">
      {isTheoryPart(collection.base) && <Parts base={collection.base} read={read} />}
    <article className="page-part flex flex-col gap-8" data-testid="theory-index">
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">{collection.index.heading}</h1>
          {/* Under the three buttons a phone shows only its first lines, so the lessons are not pushed off the screen. */}
          <p className={`mt-2 text-[15px] font-medium leading-relaxed text-white/70 ${isTheoryPart(collection.base) ? 'max-sm:line-clamp-3' : ''}`}>{collection.index.intro}</p>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#171717] p-4">
          <div className="flex items-center justify-between gap-3 text-sm font-bold">
            <span className="text-white">{done === lessons.length ? 'Path complete' : 'Your path'}</span>
            <span className="text-white/60 tabular-nums" data-testid="path-count">{`${done} / ${lessons.length} read`}</span>
          </div>
          <ProgressBar done={done} total={lessons.length} />
          {nextLesson && next && done > 0 && (
            <a href={next} className="mt-1 inline-flex items-center gap-1.5 self-start text-sm font-bold text-[#39ff88] no-underline hover:underline">
              {`Continue: ${nextLesson.title}`} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      {collection.groups.map((group) => {
        const inGroup = lessons.filter((l) => l.group === group);
        if (inGroup.length === 0) return null;
        return (
          <section key={group} aria-label={group} className="flex flex-col gap-3" data-testid="lesson-group">
            <h2 className="pl-1 text-xs font-bold uppercase tracking-[0.12em] text-white/60">{group}</h2>
            <ol className="relative flex flex-col gap-2" data-testid="lesson-list">
              {/* The line of the path, behind the stops. */}
              <span className="absolute bottom-5 left-[20px] top-5 w-[3px] rounded-full bg-[#262626]" aria-hidden="true" />
              {inGroup.map((lesson) => {
                number += 1;
                const path = collection.pathFor(lesson.slug);
                const state: StopState = read.has(path) ? 'read' : path === next ? 'next' : 'ahead';
                return <Stop key={lesson.slug} lesson={lesson} number={number} state={state} collection={collection} />;
              })}
            </ol>
          </section>
        );
      })}

      {done === lessons.length && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 text-sm font-semibold text-amber-200">
          <Trophy className="h-5 w-5 shrink-0" aria-hidden="true" />
          You have read every lesson here. Keep the patterns sharp with puzzles.
        </div>
      )}
    </article>
    </div>
  );
}

function PremiumBadge() {
  return (
    <span
      data-testid="premium-badge"
      className="pointer-events-none absolute -top-2 right-2 rounded-[4px] bg-red-600 px-1.5 py-px text-[10px] font-extrabold uppercase leading-none tracking-wide text-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
    >
      Premium
    </span>
  );
}

function PractiseButtons({ lesson, collection }: { lesson: Lesson; collection: TheoryCollection }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      {!collection.trainingOnly && (
        <a href={practiceHref(lesson)} className={`${START_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`} data-testid="practise-analysis">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          {lesson.practice.label}
        </a>
      )}
      {(lesson.training?.links ?? collection.training)?.map((link) => (
        <a key={link.href} href={link.href} className={`${collection.trainingOnly ? START_BUTTON_CLASS : SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`} data-testid="practise-training">
          <Repeat className="h-4 w-4" aria-hidden="true" />
          {link.label}
        </a>
      ))}
      {collection.base === '/openings' && (
        <a
          href={`/opening-trainer?opening=${lesson.slug}`}
          className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
          data-testid="practise-opening-trainer"
        >
          <Brain className="h-4 w-4" aria-hidden="true" />
          Learn the moves
        </a>
      )}
      {lesson.trainer && (
        <a href={`/endgame-trainer?endgame=${lesson.trainer}`} className={`${SECONDARY_BUTTON_CLASS} relative flex items-center justify-center gap-2 no-underline`} data-testid="practise-endgame-trainer">
          <Swords className="h-4 w-4" aria-hidden="true" />
          Play it against Stockfish
          {!FREE_ENDGAMES.includes(lesson.trainer) && <PremiumBadge />}
        </a>
      )}
      {collection.woodpecker && (
        <a href="/woodpecker" className={`${SECONDARY_BUTTON_CLASS} relative flex items-center justify-center gap-2 no-underline`} data-testid="practise-woodpecker">
          <Repeat className="h-4 w-4" aria-hidden="true" />
          Woodpecker endgames
          <PremiumBadge />
        </a>
      )}
    </div>
  );
}

/** The puzzle motif that matches a tactics lesson, for "Try it yourself" at its end. */
const LESSON_MOTIF: Record<string, Motif> = {
  fork: 'fork',
  pin: 'pin',
  skewer: 'skewer',
  'discovered-attack': 'discoveredAttack',
  deflection: 'deflection',
  attraction: 'attraction',
  zugzwang: 'zugzwang',
  'back-rank-mate': 'backRankMate',
};

function LessonView({ lesson, collection }: { lesson: Lesson; collection: TheoryCollection }) {
  useEffect(() => setTitle(lesson.title), [lesson.title]);
  const path = collection.pathFor(lesson.slug);
  // Opening a lesson ticks it off on the path.
  useEffect(() => markRead(path), [path]);
  const read = useRead();
  const lessons = ordered(collection);
  const index = lessons.findIndex((l) => l.slug === lesson.slug);
  const after = lessons[index + 1] ?? null;
  const done = lessons.filter((l) => l.slug === lesson.slug || read.has(collection.pathFor(l.slug))).length;
  const related = lesson.related.map((slug) => collection.bySlug(slug)).filter((l): l is Lesson => !!l);
  // The first diagram goes up beside the title (under it on a phone), so the position is seen at once.
  const lead = lesson.sections.find((section) => section.diagram)?.diagram ?? null;
  const motif = collection.base === '/tactics' ? LESSON_MOTIF[lesson.slug] : undefined;

  return (
    <article className={`mx-auto flex w-full ${lead ? 'max-w-[1080px]' : 'max-w-[720px]'} flex-col gap-7`} data-testid="lesson">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 text-sm font-semibold">
          <nav aria-label="Breadcrumb">
            <a href={collection.base} className="inline-flex items-center gap-1.5 text-white/60 no-underline hover:text-[#39ff88]">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {collection.name}
            </a>
          </nav>
          <span className="text-white/50 tabular-nums" data-testid="lesson-position">{`Lesson ${index + 1} of ${lessons.length}`}</span>
        </div>
        <ProgressBar done={done} total={lessons.length} />
      </div>

      <div className={lead ? 'grid gap-7 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start' : 'contents'}>
      <div className="flex flex-col gap-7 min-w-0">
      <header className="flex flex-col gap-3">
        <span className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#39ff88]">
          {KIND_TEXT[lesson.kind]}
          <span className="text-white/25" aria-hidden="true">·</span>
          <Minutes lesson={lesson} />
        </span>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-[40px]">{lesson.title}</h1>
        <p className="text-lg font-medium leading-relaxed text-white/75">{lesson.summary}</p>
      </header>

      <div className="flex flex-col gap-4 text-[16px] font-medium leading-[1.75] text-white/80">
        {lesson.intro.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
      </div>
      {lead && (
        <figure className="flex flex-col items-center gap-3 lg:sticky lg:top-[100px]" data-testid="lead-figure">
          <DiagramBoard fen={lead.fen} arrows={lead.arrows} className="w-full max-w-[380px]" />
          <figcaption className="max-w-[380px] text-center text-sm font-semibold leading-relaxed text-white/60">{lead.caption}</figcaption>
        </figure>
      )}
      </div>

      {lesson.sections.map((section) => (
        <section key={section.heading} className={`flex flex-col gap-4 ${lead ? 'w-full max-w-[720px]' : ''}`} data-testid="lesson-section">
          <h2 className="text-2xl font-bold tracking-tight text-white">{section.heading}</h2>
          {section.paragraphs?.map((text) => (
            <p key={text} className="text-[16px] font-medium leading-[1.75] text-white/80">
              {text}
            </p>
          ))}
          {section.bullets && (
            <ul className="flex flex-col gap-2.5">
              {section.bullets.map((text) => (
                <li key={text} className="flex gap-3 text-[16px] font-medium leading-relaxed text-white/80">
                  <span className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-[#39ff88]" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          )}
          {section.diagram && section.diagram !== lead && (
            <figure className="my-2 flex flex-col items-center gap-3" data-testid="figure">
              <DiagramBoard fen={section.diagram.fen} arrows={section.diagram.arrows} className="w-full max-w-[420px]" />
              <figcaption className="max-w-[420px] text-center text-sm font-semibold leading-relaxed text-white/60">{section.diagram.caption}</figcaption>
            </figure>
          )}
        </section>
      ))}

      {motif && <div className={lead ? 'w-full max-w-[720px]' : ''}><LessonPuzzles motif={motif} /></div>}

      <section className={`flex flex-col gap-3 border-t border-white/10 pt-6 ${lead ? 'w-full max-w-[720px]' : ''}`} aria-label="Practise this" data-testid="practise">
        <h2 className="text-lg font-bold text-white">Practise this</h2>
        <p className="text-sm font-medium leading-relaxed text-white/70">{lesson.training?.text ?? collection.practiceText}</p>
        <PractiseButtons lesson={lesson} collection={collection} />
        {!collection.trainingOnly && <p className="text-xs font-medium text-white/60">
          Board Analysis is made for larger screens.{' '}
          {collection.woodpecker ? 'The engine is free for everybody; Woodpecker endgame puzzles are part of Premium.' : 'The engine is free for everybody.'}
        </p>}
      </section>

      {/* The next stop of the path, then the related lessons as plain links. */}
      <section aria-label="Read next" className={`flex flex-col gap-4 ${lead ? 'w-full max-w-[720px]' : ''}`} data-testid="related">
        {after ? (
          <a
            href={collection.pathFor(after.slug)}
            className="group flex items-center gap-4 rounded-2xl border border-[#39ff88]/50 bg-[#171717] p-4 no-underline hover:border-[#39ff88]"
            data-testid="next-lesson"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#39ff88] text-base font-extrabold text-[#39ff88] tabular-nums">{index + 2}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold uppercase tracking-wider text-[#39ff88]">Next lesson</span>
              <span className="block text-lg font-bold leading-snug text-white">{after.title}</span>
              <span className="block text-sm font-medium text-white/60">{after.summary}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#39ff88] transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </a>
        ) : (
          <a href={collection.base} className="flex items-center gap-4 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 no-underline" data-testid="next-lesson">
            <Trophy className="h-6 w-6 shrink-0 text-amber-300" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold text-white">End of the path</span>
              <span className="block text-sm font-medium text-white/60">{collection.allLabel}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
          </a>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-semibold">
          <span className="text-white/60">Also read:</span>
          {related.map((l) => (
            <a key={l.slug} href={collection.pathFor(l.slug)} className="text-white/65 underline underline-offset-2 hover:text-[#39ff88]">
              {l.title}
            </a>
          ))}
          <a href={collection.base} className="text-white/65 underline underline-offset-2 hover:text-[#39ff88]">
            {collection.allLabel}
          </a>
        </div>
      </section>
    </article>
  );
}

/** The index of a collection (/endgames, /openings) and each of its lessons (/endgames/<name>). */
export default function TheoryPage({ collection }: { collection: TheoryCollection }) {
  const lesson = collection.forPath(appPathname());
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1080px]">
        {lesson ? (
          <>
            <LessonView lesson={lesson} collection={collection} />
            <div className="mx-auto max-w-[720px]">
              <PageFaq path={collection.pathFor(lesson.slug)} />
            </div>
          </>
        ) : (
          <Index collection={collection} />
        )}
      </div>
    </AppShell>
  );
}
