import { useEffect } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock, Crown, GraduationCap, ListOrdered, Repeat, Swords } from 'lucide-react';
import AppShell from '../../components/AppShell';
import DiagramBoard from '../../components/DiagramBoard';
import PageFaq from '../../components/PageFaq';
import { START_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../../components/panelUi';
import { practiceHref } from '../../theory/endgames';
import type { Lesson, TheoryCollection } from '../../theory/types';
import { setPageTitle } from '../../utils/pageTitle';
import { appPathname } from '../../i18n/paths.ts';

const CARD = 'bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)]';

const KIND_TEXT: Record<Lesson['kind'], string> = {
  Win: 'A winning position',
  Draw: 'A drawing position',
  Technique: 'A technique',
  Opening: 'An opening',
  Defence: 'A defence',
  Principles: 'The basics',
  Tactic: 'A tactic',
};

/** The colour of each kind of lesson, for its small label. */
const KIND_COLOR: Record<Lesson['kind'], string> = {
  Win: '#39ff88',
  Draw: '#38bdf8',
  Technique: '#fbbf24',
  Opening: '#38bdf8',
  Defence: '#a78bfa',
  Principles: '#a78bfa',
  Tactic: '#fb7185',
};

/** Each collection has its own icon and colour, like the eBooks page. */
const COLLECTION_LOOK: Record<string, { icon: LucideIcon; color: string }> = {
  '/endgames': { icon: Crown, color: '#fbbf24' },
  '/openings': { icon: BookOpen, color: '#38bdf8' },
  '/tactics': { icon: Swords, color: '#fb7185' },
  '/guides': { icon: GraduationCap, color: '#a78bfa' },
};

function lookOf(collection: TheoryCollection) {
  return COLLECTION_LOOK[collection.base] ?? { icon: BookOpen, color: '#39ff88' };
}

function setTitle(title: string) {
  setPageTitle(`${title} | Chess Tactics Guide`);
}

/** Minutes to read a lesson, at about 200 words a minute. */
export function readingMinutes(lesson: Lesson): number {
  const texts = [lesson.summary, ...lesson.intro, ...lesson.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? []), s.diagram?.caption ?? ''])];
  const words = texts.join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** An id for a section heading, for the links of "In this lesson". */
function anchorOf(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function KindPill({ kind }: { kind: Lesson['kind'] }) {
  const color = KIND_COLOR[kind];
  return (
    <span className="self-start rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ color, background: `${color}1f`, boxShadow: `inset 0 0 0 1px ${color}55` }}>
      {KIND_TEXT[kind]}
    </span>
  );
}

function Minutes({ lesson }: { lesson: Lesson }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/55 tabular-nums">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      {`${readingMinutes(lesson)} min read`}
    </span>
  );
}

function LessonCard({ lesson, collection }: { lesson: Lesson; collection: TheoryCollection }) {
  const preview = lesson.sections.find((section) => section.diagram)?.diagram;
  return (
    <a
      href={collection.pathFor(lesson.slug)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#16233b] no-underline shadow-[0_12px_32px_rgba(4,9,20,0.4)] transition-all duration-200 hover:-translate-y-1 hover:border-[#39ff88]/60 hover:shadow-[0_18px_44px_rgba(4,9,20,0.55)] focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      data-testid="lesson-card"
    >
      {preview && (
        <div className="pointer-events-none flex justify-center bg-[#0f1a2c] px-6 pt-5 pb-4" aria-hidden="true">
          <DiagramBoard fen={preview.fen} label="" className="w-full max-w-[220px]" />
        </div>
      )}
      <span className="flex flex-1 flex-col gap-2 p-4">
        <KindPill kind={lesson.kind} />
        <span className="text-base font-bold leading-snug text-white group-hover:text-[#39ff88] transition-colors">{lesson.title}</span>
        <span className="line-clamp-3 text-sm font-medium leading-snug text-white/65">{lesson.summary}</span>
        <span className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Minutes lesson={lesson} />
          <span className="inline-flex items-center gap-1 text-sm font-bold text-white/60 group-hover:text-[#39ff88]">
            Read
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </span>
      </span>
    </a>
  );
}

function Index({ collection }: { collection: TheoryCollection }) {
  useEffect(() => setTitle(collection.index.title), [collection.index.title]);
  const { icon: Icon, color } = lookOf(collection);
  const minutes = collection.lessons.reduce((sum, l) => sum + readingMinutes(l), 0);
  return (
    <article className="flex flex-col gap-8" data-testid="theory-index">
      <header className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${color}26` }}>
          <Icon className="h-7 w-7" style={{ color }} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight text-white">{collection.index.heading}</h1>
          <p className="max-w-[720px] text-[15px] font-medium leading-relaxed text-white/75">{collection.index.intro}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-white/70 tabular-nums">{`${collection.lessons.length} lessons`}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-white/70 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {`${minutes} min of reading`}
            </span>
          </div>
        </div>
      </header>
      {collection.groups.map((group) => {
        const lessons = collection.lessons.filter((lesson) => lesson.group === group);
        if (lessons.length === 0) return null;
        return (
          <section key={group} aria-label={group} className="flex flex-col gap-4" data-testid="lesson-group">
            <div className="flex items-center gap-3">
              <span className="h-6 w-1 rounded-full" style={{ background: color }} aria-hidden="true" />
              <h2 className="text-xl font-bold tracking-tight text-white">{group}</h2>
              <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs font-bold text-white/55 tabular-nums">{lessons.length}</span>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4" data-testid="lesson-list">
              {lessons.map((lesson) => (
                <li key={lesson.slug}>
                  <LessonCard lesson={lesson} collection={collection} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </article>
  );
}

function PractiseButtons({ lesson, collection }: { lesson: Lesson; collection: TheoryCollection }) {
  return (
    <>
      <a href={practiceHref(lesson)} className={`${START_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`} data-testid="practise-analysis">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        {lesson.practice.label}
      </a>
      {collection.training?.map((link) => (
        <a key={link.href} href={link.href} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`} data-testid="practise-training">
          <Repeat className="h-4 w-4" aria-hidden="true" />
          {link.label}
        </a>
      ))}
      {collection.woodpecker && (
        <a href="/woodpecker" className={`${SECONDARY_BUTTON_CLASS} relative flex items-center justify-center gap-2 no-underline`} data-testid="practise-woodpecker">
          <Repeat className="h-4 w-4" aria-hidden="true" />
          Woodpecker endgames
          <span
            data-testid="premium-badge"
            className="pointer-events-none absolute -top-2 right-2 rounded-[4px] bg-red-600 px-1.5 py-px text-[10px] font-extrabold uppercase leading-none tracking-wide text-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
          >
            Premium
          </span>
        </a>
      )}
    </>
  );
}

function LessonView({ lesson, collection }: { lesson: Lesson; collection: TheoryCollection }) {
  useEffect(() => setTitle(lesson.title), [lesson.title]);
  const { color } = lookOf(collection);
  const related = lesson.related.map((slug) => collection.bySlug(slug)).filter((l): l is Lesson => !!l);
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_270px]">
      <article className="flex min-w-0 flex-col gap-8" data-testid="lesson">
        <header className={`${CARD} flex flex-col gap-4 p-6 sm:p-8`} style={{ backgroundImage: `radial-gradient(circle at 100% 0%, ${color}1a, transparent 55%)` }}>
          <nav aria-label="Breadcrumb">
            <a href={collection.base} className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 no-underline hover:text-[#39ff88]">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {collection.name}
            </a>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <KindPill kind={lesson.kind} />
            <Minutes lesson={lesson} />
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">{lesson.title}</h1>
          <p className="text-lg font-medium leading-relaxed text-white/80">{lesson.summary}</p>
        </header>

        <div className="flex flex-col gap-4 px-1 text-[16px] font-medium leading-[1.75] text-white/80">
          {lesson.intro.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>

        {lesson.sections.map((section, i) => (
          <section key={section.heading} id={anchorOf(section.heading)} className="flex scroll-mt-6 flex-col gap-4 px-1" data-testid="lesson-section">
            <h2 className="flex items-center gap-3 text-2xl font-bold tracking-tight text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold tabular-nums" style={{ color, background: `${color}1f` }} aria-hidden="true">
                {i + 1}
              </span>
              {section.heading}
            </h2>
            {section.paragraphs?.map((text) => (
              <p key={text} className="text-[16px] font-medium leading-[1.75] text-white/80">
                {text}
              </p>
            ))}
            {section.bullets && (
              <ul className="flex flex-col gap-2.5">
                {section.bullets.map((text) => (
                  <li key={text} className="flex gap-3 text-[16px] font-medium leading-relaxed text-white/80">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#39ff88]/15">
                      <Check className="h-3 w-3 text-[#39ff88]" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            )}
            {section.diagram && (
              <figure className="my-2 flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-[#0f1a2c] p-4 sm:p-6" data-testid="figure">
                <DiagramBoard fen={section.diagram.fen} arrows={section.diagram.arrows} className="w-full max-w-[440px]" />
                <figcaption className="max-w-[440px] text-center text-sm font-semibold leading-relaxed text-white/70">{section.diagram.caption}</figcaption>
              </figure>
            )}
          </section>
        ))}

        <section
          className={`${CARD} flex flex-col gap-5 p-6 sm:flex-row sm:items-center`}
          style={{ backgroundImage: 'radial-gradient(circle at 0% 100%, rgba(57,255,136,0.14), transparent 60%)', borderColor: 'rgba(57,255,136,0.3)' }}
          aria-label="Practise this"
          data-testid="practise"
        >
          <div className="shrink-0 self-center" aria-hidden="true">
            <DiagramBoard fen={lesson.practice.fen} label="" className="w-[150px]" />
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <h2 className="text-xl font-bold text-white">Practise this</h2>
            <p className="text-sm font-medium leading-relaxed text-white/75">{collection.practiceText}</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <PractiseButtons lesson={lesson} collection={collection} />
            </div>
            <p className="text-xs font-medium text-white/50">
              Board Analysis is made for larger screens.{' '}
              {collection.woodpecker ? 'The engine is free for everybody; Woodpecker endgame puzzles are part of Premium.' : 'The engine is free for everybody.'}
            </p>
          </div>
        </section>

        <section aria-label="Read next" className="flex flex-col gap-4" data-testid="related">
          <h2 className="text-xl font-bold text-white">Read next</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
            {related.map((l) => (
              <li key={l.slug}>
                <LessonCard lesson={l} collection={collection} />
              </li>
            ))}
          </ul>
          <a href={collection.base} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-white/70 no-underline hover:text-[#39ff88]">
            {collection.allLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </section>
      </article>

      {/* Beside the lesson on a big screen: its parts, to jump to, and the practice buttons, always in reach. */}
      <aside className="hidden lg:block" aria-label="In this lesson">
        <div className="sticky top-6 flex flex-col gap-4">
          <nav className={`${CARD} flex flex-col gap-2 p-5`}>
            <h2 className="mb-1 flex items-center gap-2 text-sm font-bold text-white">
              <ListOrdered className="h-4 w-4 text-white/60" aria-hidden="true" />
              In this lesson
            </h2>
            {lesson.sections.map((section, i) => (
              <a
                key={section.heading}
                href={`#${anchorOf(section.heading)}`}
                className="flex gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold leading-snug text-white/65 no-underline hover:bg-white/5 hover:text-white"
              >
                <span className="tabular-nums text-white/35">{i + 1}</span>
                <span>{section.heading}</span>
              </a>
            ))}
          </nav>
          <div className={`${CARD} flex flex-col gap-2 p-5`}>
            <h2 className="mb-1 text-sm font-bold text-white">Practise this</h2>
            <PractiseButtons lesson={lesson} collection={collection} />
          </div>
        </div>
      </aside>
    </div>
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
            <div className="max-w-[780px]">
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
