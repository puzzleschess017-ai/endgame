// The Endgame Trainer before an endgame is chosen: the chapters side by side and, under them, every endgame of the open one as a
// small board, so the position itself says what it is about.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';
import DiagramBoard from './DiagramBoard';
import { UnlockNotice, type Locks } from './locks';
import { SideDisc } from './PhoneBar';
import { useAuth } from '../auth';
import { FREE_ENDGAMES, unlockHint, type Tier } from '../utils/access';
import { ENDGAME_GROUPS, ENDGAME_LIST, type Endgame, type EndgameGroup } from '../utils/endgameTrainer';

const FOCUS = 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]';
const showNotice = (box: HTMLLIElement | null) => box?.scrollIntoView({ block: 'nearest' });

function Bar({ part, className }: { part: number; className: string }) {
  return (
    // Not on a phone: there the boards come first, and the numbers say the same.
    <span className={`block overflow-hidden rounded-full bg-white/10 max-sm:hidden ${className}`} aria-hidden="true">
      <span className="block h-full rounded-full bg-[#39ff88]" style={{ width: `${part * 100}%` }} />
    </span>
  );
}

interface EndgameGalleryProps {
  title: string;
  chapter: EndgameGroup;
  onChapter: (id: EndgameGroup) => void;
  isDone: (id: string) => boolean;
  /** The lowest plan that may play it. */
  needs: (item: Endgame) => Tier;
  locks: Locks;
  onPick: (item: Endgame) => void;
  /** The endgame the player comes back from, or was sent to: its board comes into view. */
  current?: Endgame;
  /** What Premium adds, for everybody without it. */
  offer: ReactNode;
}

export default function EndgameGallery({ title, chapter, onChapter, isDone, needs, locks, onPick, current, offer }: EndgameGalleryProps) {
  const { tier } = useAuth();
  const premium = tier === 'premium';
  const count = ENDGAME_LIST.filter((e) => isDone(e.id)).length;
  const isFree = (item: Endgame) => FREE_ENDGAMES.includes(item.id);
  const items = ENDGAME_LIST.filter((e) => e.group === chapter);
  // Without Premium the free one of the chapter stands first.
  if (!premium) items.sort((a, b) => Number(isFree(b)) - Number(isFree(a)));
  const next = premium ? items.find((e) => !isDone(e.id)) : undefined;

  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (current) list.current?.querySelector(`[data-testid="endgame-${current.id}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  return (
    <section className="mx-auto flex w-full max-w-[1320px] flex-col gap-4 sm:gap-5" aria-label={title} data-testid="endgame-trainer">
      <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 sm:items-end">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
        <div className="flex flex-col gap-1.5 sm:row-span-2 sm:w-60">
          <span className="text-sm font-semibold text-white/75 tabular-nums" data-testid="endgame-count">{`${count} of ${ENDGAME_LIST.length} solved`}</span>
          <Bar part={count / ENDGAME_LIST.length} className="h-1.5" />
        </div>
        <p className="max-sm:col-span-2 text-[15px] font-medium leading-snug text-white/70">Pick an endgame and play it against Stockfish.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5" role="group" aria-label={title} data-testid="endgame-chapters">
        {ENDGAME_GROUPS.map(({ id, label }) => {
          const all = ENDGAME_LIST.filter((e) => e.group === id);
          const solved = all.filter((e) => isDone(e.id)).length;
          const active = id === chapter;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onChapter(id)}
              data-testid={`endgame-chapter-${id}`}
              className={`flex min-h-[44px] flex-col justify-center gap-2 rounded-xl border px-3 py-2 text-left rtl:text-right max-sm:last:col-span-2 sm:min-h-[60px] sm:justify-between sm:px-4 sm:py-3 ${FOCUS} ${
                active ? 'border-[#39ff88] bg-[#222222] text-white' : 'border-white/12 bg-[#171717] text-white/75 hover:border-white/40 hover:text-white'
              }`}
            >
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className="min-w-0 break-words text-[13px] font-bold leading-tight hyphens-auto sm:text-[15px]">{label}</span>
                <span className="shrink-0 text-xs font-semibold text-white/60 tabular-nums">{`${solved}/${all.length}`}</span>
              </span>
              <Bar part={solved / all.length} className="h-1 w-full" />
            </button>
          );
        })}
      </div>

      {offer && <div className="max-sm:hidden">{offer}</div>}

      {/* Dense: the message under a tapped board takes a whole row, and the boards after it still fill the row above. */}
      <ul ref={list} className="grid grid-flow-row-dense grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6" data-testid="endgame-list">
        {items.map((item, at) => {
          const shut = locks.isLocked(needs(item));
          return [
            <li key={item.id}>
              <button
                type="button"
                aria-disabled={shut || undefined}
                title={shut ? unlockHint(tier, needs(item)) : undefined}
                onClick={locks.choose(item.title, needs(item), () => onPick(item))}
                data-testid={`endgame-${item.id}`}
                className={`flex h-full w-full scroll-my-6 flex-col overflow-hidden rounded-2xl border bg-[#171717] text-left rtl:text-right ${FOCUS} ${
                  item === next ? 'border-[#39ff88]' : 'border-white/12 hover:border-[#39ff88]/70'
                }`}
              >
                <DiagramBoard bare fen={item.fen} orientation={item.player} className={`block w-full ${shut ? 'opacity-50' : ''}`} />
                <span className="flex w-full flex-1 flex-col justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3">
                  <span className={`break-words text-balance text-[14px] font-bold leading-snug sm:text-[15px] ${shut ? 'text-white/70' : 'text-white'}`}>{item.title}</span>
                  {/* Under the board, not over it: in a corner a mark would cover a piece. */}
                  <span className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] font-semibold text-white/65">
                    <span className="flex shrink-0 items-center gap-2">
                      <SideDisc side={item.player} />
                      {item.goal === 'win' ? 'Win' : 'Draw'}
                    </span>
                    {shut ? (
                      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : isDone(item.id) ? (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#39ff88] text-[#0a0a0a]">
                        <Check className="h-3.5 w-3.5" strokeWidth={3.5} aria-label="Done" />
                      </span>
                    ) : !premium && isFree(item) ? (
                      <span className="rounded-md bg-[#39ff88] px-2 py-0.5 text-xs font-bold text-[#0a0a0a]">Free</span>
                    ) : (
                      item === next && <span className="rounded-md bg-[#39ff88]/15 px-2 py-0.5 text-xs font-bold text-[#39ff88]">Next</span>
                    )}
                  </span>
                </span>
              </button>
            </li>,
            shut && locks.notice?.what === item.title && (
              <li key={`${item.id}-notice`} ref={showNotice} className="col-span-full scroll-my-6">
                <UnlockNotice notice={locks.notice} />
              </li>
            ),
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
