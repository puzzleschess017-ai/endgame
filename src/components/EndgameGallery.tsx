// The Endgame Trainer before an endgame is chosen: the chapters side by side and, under them, every endgame of the open one as a
// small board, so the position itself says what it is about.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import DiagramBoard from './DiagramBoard';
import { cardClass, DoneMark, GalleryHead, GalleryTabs, GRID_CLASS, Mark, showNotice } from './gallery';
import { UnlockNotice, type Locks } from './locks';
import { SideDisc } from './PhoneBar';
import { useAuth } from '../auth';
import { FREE_ENDGAMES, unlockHint, type Tier } from '../utils/access';
import { ENDGAME_GROUPS, ENDGAME_LIST, type Endgame, type EndgameGroup } from '../utils/endgameTrainer';

/** The name, with a number behind it from the second position of the same name on. */
export function EndgameName({ item }: { item: Endgame }) {
  return (
    <>
      <span>{item.title}</span>
      {item.option && <span className="ms-1.5 text-[#39ff88]">{item.option}</span>}
    </>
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
  // Without Premium the free ones of the chapter stand first.
  if (!premium) items.sort((a, b) => Number(isFree(b)) - Number(isFree(a)));
  const next = premium ? items.find((e) => !isDone(e.id)) : undefined;

  // Two positions can have the same name: the notice about the lock stands under the one that was asked for.
  const [asked, setAsked] = useState(current?.id);
  const sameName = items.filter((e) => e.title === locks.notice?.what);
  const noticeAt = (sameName.find((e) => e.id === asked) ?? sameName[0])?.id;

  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (current) list.current?.querySelector(`[data-testid="endgame-${current.id}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  return (
    <section className="mx-auto flex w-full max-w-[1320px] flex-col gap-4 sm:gap-5" aria-label={title} data-testid="endgame-trainer">
      <GalleryHead title={title} count={`${count} of ${ENDGAME_LIST.length} solved`} part={count / ENDGAME_LIST.length} countId="endgame-count">
        Pick an endgame and play it against Stockfish.
      </GalleryHead>

      <GalleryTabs
        label={title}
        active={chapter}
        onPick={onChapter}
        testId={(id) => (id ? `endgame-chapter-${id}` : 'endgame-chapters')}
        className="lg:grid-cols-5"
        tabs={ENDGAME_GROUPS.map(({ id, label }) => {
          const all = ENDGAME_LIST.filter((e) => e.group === id);
          return { id, label, done: all.filter((e) => isDone(e.id)).length, of: all.length };
        })}
      />

      {offer && <div className="max-sm:hidden">{offer}</div>}

      <ul ref={list} className={GRID_CLASS} data-testid="endgame-list">
        {items.map((item, at) => {
          const shut = locks.isLocked(needs(item));
          return [
            <li key={item.id}>
              <button
                type="button"
                aria-disabled={shut || undefined}
                title={shut ? unlockHint(tier, needs(item)) : undefined}
                onClick={() => {
                  setAsked(item.id);
                  locks.choose(item.title, needs(item), () => onPick(item))();
                }}
                data-testid={`endgame-${item.id}`}
                className={cardClass(item === next)}
              >
                <DiagramBoard bare fen={item.fen} orientation={item.player} className={`block w-full ${shut ? 'opacity-50' : ''}`} />
                <span className="flex w-full flex-1 flex-col justify-between gap-1.5 px-3 py-2.5 sm:gap-1 sm:px-2.5 sm:py-2">
                  <span className={`break-words text-balance text-[14px] font-bold leading-snug ${shut ? 'text-white/70' : 'text-white'}`}><EndgameName item={item} /></span>
                  <span className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] font-semibold text-white/65 sm:text-[12px]">
                    <span className="flex shrink-0 items-center gap-2">
                      <SideDisc side={item.player} />
                      {item.goal === 'win' ? 'Win' : 'Draw'}
                    </span>
                    {shut ? (
                      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : isDone(item.id) ? (
                      <DoneMark />
                    ) : !premium && isFree(item) ? (
                      <Mark tone="free">Free</Mark>
                    ) : (
                      item === next && <Mark tone="next">Next</Mark>
                    )}
                  </span>
                </span>
              </button>
            </li>,
            shut && noticeAt === item.id && (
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
