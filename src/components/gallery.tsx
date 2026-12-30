// What a page that starts with small boards is made of (components/EndgameGallery.tsx, components/OpeningGallery.tsx): the heading
// with how much is done, the tabs, and the cards.
import type { ReactNode } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { tabsOf } from '../utils/sectionTabs';

export const FOCUS = 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]';

/** Dense: the message under a tapped board takes a whole row, and the boards after it still fill the row above. */
export const GRID_CLASS = 'grid grid-flow-row-dense grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6';

/** A board with its name under it. `next`: the one to go on with. */
export function cardClass(next: boolean): string {
  return `flex h-full w-full scroll-my-6 flex-col overflow-hidden rounded-2xl border bg-[#171717] text-left rtl:text-right ${FOCUS} ${
    next ? 'border-[#39ff88]' : 'border-white/12 hover:border-[#39ff88]/70'
  }`;
}

/** The message about a locked board stands right after it, and comes into view. */
export const showNotice = (box: HTMLElement | null) => box?.scrollIntoView({ block: 'nearest' });

function Bar({ part, className }: { part: number; className: string }) {
  return (
    // Not on a phone: there the boards come first, and the numbers say the same.
    <span className={`block overflow-hidden rounded-full bg-white/10 max-sm:hidden ${className}`} aria-hidden="true">
      <span className="block h-full rounded-full bg-[#39ff88]" style={{ width: `${part * 100}%` }} />
    </span>
  );
}

/**
 * The trainer and the theory of the same thing, side by side over the page (utils/sectionTabs.ts). Links, so the Back button works. They look
 * like the pages of a folder, not like the groups of boards under them.
 */
export function SectionTabs({ path }: { path: string }) {
  return (
    <nav aria-label="Trainer and theory" className="flex gap-6 border-b border-white/12 sm:gap-8" data-testid="section-tabs">
      {tabsOf(path).map(({ href, label }) => (
        <a
          key={href}
          href={href}
          aria-current={href === path ? 'page' : undefined}
          className={`-mb-px flex min-h-[44px] items-center border-b-[3px] text-[15px] font-bold leading-tight no-underline focus-visible:outline-2 focus-visible:outline-[#39ff88] max-sm:flex-1 max-sm:justify-center max-sm:text-center sm:text-lg ${
            href === path ? 'border-[#39ff88] text-white' : 'border-transparent text-white/60 hover:border-white/40 hover:text-white'
          }`}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

/** A page under its two tabs: from one tab to the other only what stands under them fades in (index.css, .page-part). */
export function UnderTabs({ path, children }: { path: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 sm:gap-6">
      <SectionTabs path={path} />
      <div className="page-part">{children}</div>
    </div>
  );
}

/** Back to the boards one step up. */
export function BackButton({ onClick, testId, children }: { onClick: () => void; testId: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-semibold text-white/85 hover:border-[#39ff88] hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]" data-testid={testId}>
      <ArrowLeft className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" /> {children}
    </button>
  );
}

/** The heading of the page, with how much of it is done. `short`: only the numbers, where a phone has no room for more next to the title. */
export function GalleryHead({ title, count, short, part, countId, children }: { title: string; count: string; short?: string; /** 0 to 1. */ part: number; countId: string; /** Under the title. */ children: ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 sm:items-end">
      <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
      <div className="flex flex-col gap-1.5 sm:row-span-2 sm:w-60">
        <span className="text-sm font-semibold text-white/75 tabular-nums" data-testid={countId}>
          <span className={short && 'max-sm:hidden'}>{count}</span>
          {short && <span className="sm:hidden">{short}</span>}
        </span>
        <Bar part={part} className="h-1.5" />
      </div>
      <p className="max-sm:col-span-2 text-[15px] font-medium leading-snug text-white/70">{children}</p>
    </div>
  );
}

export interface GalleryTab<T extends string> {
  id: T;
  label: string;
  done: number;
  of: number;
}

/** The groups the boards are in, side by side, each with how much of it is done. */
export function GalleryTabs<T extends string>({ label, tabs, active, onPick, testId, className = '' }: { label: string; tabs: Array<GalleryTab<T>>; active: T; onPick: (id: T) => void; testId: (id?: T) => string; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 ${className}`} role="group" aria-label={label} data-testid={testId()}>
      {tabs.map(({ id, label: name, done, of }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === active}
          onClick={() => onPick(id)}
          data-testid={testId(id)}
          className={`flex min-h-[44px] flex-col justify-center gap-2 rounded-xl border px-3 py-2 text-left rtl:text-right max-sm:last:col-span-2 sm:min-h-[60px] sm:justify-between sm:px-4 sm:py-3 ${FOCUS} ${
            id === active ? 'border-[#39ff88] bg-[#222222] text-white' : 'border-white/12 bg-[#171717] text-white/75 hover:border-white/40 hover:text-white'
          }`}
        >
          <span className="flex w-full items-baseline justify-between gap-2">
            <span className="min-w-0 break-words text-[13px] font-bold leading-tight hyphens-auto sm:text-[15px]">{name}</span>
            <span className="shrink-0 text-xs font-semibold text-white/60 tabular-nums">{`${done}/${of}`}</span>
          </span>
          <Bar part={done / of} className="h-1 w-full" />
        </button>
      ))}
    </div>
  );
}

const TONES = { free: 'bg-[#39ff88] text-[#0a0a0a]', next: 'bg-[#39ff88]/15 text-[#39ff88]', due: 'bg-amber-300/15 text-amber-300', plain: 'bg-white/10 text-white/80' };

/** A word on a card. It stands under the board, not over it: in a corner it would cover a piece. */
export function Mark({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${TONES[tone]}`}>{children}</span>;
}

export function DoneMark() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#39ff88] text-[#0a0a0a]">
      <Check className="h-3.5 w-3.5" strokeWidth={3.5} aria-label="Done" />
    </span>
  );
}
